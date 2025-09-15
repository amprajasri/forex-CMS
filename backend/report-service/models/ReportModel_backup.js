const { database } = require('../../shared');

class ReportModel {
  // Dashboard Analytics Queries
  static async getTransactionTrends(userId, period = '30 days') {
    const query = `
      SELECT 
        DATE_TRUNC('day', t.created_at)::date as date,
        COUNT(*) as total_transactions,
        SUM(CASE WHEN type IN ('DEPOSIT', 'CREDIT', 'LOAD') THEN amount ELSE 0 END) as deposits,
        SUM(CASE WHEN type IN ('WITHDRAWAL', 'DEBIT', 'PURCHASE') THEN amount ELSE 0 END) as withdrawals,
        SUM(CASE WHEN type = 'EXCHANGE' THEN amount ELSE 0 END) as exchanges,
        SUM(CASE WHEN type = 'TRANSFER' THEN amount ELSE 0 END) as transfers
      FROM transactions t
      WHERE t.user_id = $1 
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status IN ('approved', 'COMPLETED', 'completed')
      GROUP BY DATE_TRUNC('day', t.created_at)
      ORDER BY DATE_TRUNC('day', t.created_at) ASC
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows;
  }
      WHERE c.user_id = $1 
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
      GROUP BY DATE_TRUNC('day', t.created_at)
      ORDER BY DATE_TRUNC('day', t.created_at) ASC
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows;
  }

  static async getCurrencyDistribution(userId) {
    const query = `
      SELECT 
        cur.code as currency,
        cur.name as currency_name,
        cur.symbol,
        SUM(cb.available_balance) as total_balance,
        COUNT(DISTINCT c.id) as card_count
      FROM card_balances cb
      JOIN currencies cur ON cb.currency_id = cur.id
      JOIN cards c ON cb.card_id = c.id
      WHERE c.user_id = $1 AND cb.available_balance > 0
      GROUP BY cur.id, cur.code, cur.name, cur.symbol
      ORDER BY total_balance DESC
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows;
  }

  static async getSpendingByCategory(userId, period = '30 days') {
    const query = `
      SELECT 
        COALESCE(t.merchant_name, 'Other') as category,
        COUNT(*) as transaction_count,
        SUM(t.amount) as total_amount,
        AVG(t.amount) as avg_amount
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1 
        AND t.type IN ('WITHDRAWAL', 'TRANSFER')
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
      GROUP BY COALESCE(t.merchant_name, 'Other')
      ORDER BY total_amount DESC
      LIMIT 10
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows;
  }

  static async getMonthlyComparison(userId) {
    const query = `
      SELECT 
        DATE_TRUNC('month', t.created_at) as month,
        COUNT(*) as transaction_count,
        SUM(CASE WHEN type = 'DEPOSIT' THEN amount ELSE 0 END) as deposits,
        SUM(CASE WHEN type = 'WITHDRAWAL' THEN amount ELSE 0 END) as withdrawals,
        SUM(CASE WHEN type = 'EXCHANGE' THEN amount ELSE 0 END) as exchanges
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1 
        AND t.created_at >= CURRENT_DATE - INTERVAL '12 months'
        AND t.status = 'COMPLETED'
      GROUP BY DATE_TRUNC('month', t.created_at)
      ORDER BY DATE_TRUNC('month', t.created_at) ASC
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows;
  }

  // User Profile Analytics
  static async getUserSummary(userId) {
    const query = `
      SELECT 
        u.first_name,
        u.last_name,
        u.email,
        u.created_at as member_since,
        COUNT(DISTINCT c.id) as total_cards,
        COUNT(DISTINCT cb.currency_id) as currencies_used,
        SUM(cb.available_balance) as total_balance,
        (
          SELECT COUNT(*) 
          FROM transactions t2 
          JOIN cards c2 ON t2.account_id = c2.id 
          WHERE c2.user_id = u.id AND t2.status = 'COMPLETED'
        ) as total_transactions,
        (
          SELECT MAX(t3.created_at) 
          FROM transactions t3 
          JOIN cards c3 ON t3.account_id = c3.id 
          WHERE c3.user_id = u.id
        ) as last_transaction_date
      FROM users u
      LEFT JOIN cards c ON u.id = c.user_id AND c.is_active = true
      LEFT JOIN card_balances cb ON c.id = cb.card_id
      WHERE u.id = $1
      GROUP BY u.id, u.first_name, u.last_name, u.email, u.created_at
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows[0];
  }

  static async getTransactionHistory(userId, limit = 50, offset = 0, filters = {}) {
    let whereConditions = ['c.user_id = $1', 't.status = \'COMPLETED\''];
    let params = [userId];
    let paramIndex = 2;

    if (filters.startDate) {
      whereConditions.push(`t.created_at >= $${paramIndex}`);
      params.push(filters.startDate);
      paramIndex++;
    }

    if (filters.endDate) {
      whereConditions.push(`t.created_at <= $${paramIndex}`);
      params.push(filters.endDate);
      paramIndex++;
    }

    if (filters.type) {
      whereConditions.push(`t.type = $${paramIndex}`);
      params.push(filters.type);
      paramIndex++;
    }

    if (filters.currency) {
      whereConditions.push(`cur.code = $${paramIndex}`);
      params.push(filters.currency);
      paramIndex++;
    }

    const query = `
      SELECT 
        t.id,
        t.type,
        t.amount,
        cur.code as currency,
        cur.symbol,
        t.description,
        t.merchant_name,
        t.reference_number,
        t.created_at,
        c.card_number,
        CASE 
          WHEN t.converted_amount IS NOT NULL THEN t.converted_amount
          ELSE t.amount
        END as display_amount,
        CASE 
          WHEN t.converted_currency_id IS NOT NULL THEN cur2.code
          ELSE cur.code
        END as display_currency
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      JOIN currencies cur ON t.currency_id = cur.id
      LEFT JOIN currencies cur2 ON t.converted_currency_id = cur2.id
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY t.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(limit, offset);
    
    const result = await database.query(query, params);
    return result.rows;
  }

  // Exchange Rate Analytics
  static async getExchangeRateTrends(baseCurrency = 'USD', period = '30 days') {
    const query = `
      SELECT 
        DATE_TRUNC('day', er.created_at) as date,
        tc.code as target_currency,
        AVG(er.rate) as avg_rate,
        MIN(er.rate) as min_rate,
        MAX(er.rate) as max_rate
      FROM exchange_rates er
      JOIN currencies bc ON er.base_currency_id = bc.id
      JOIN currencies tc ON er.target_currency_id = tc.id
      WHERE bc.code = $1 
        AND er.created_at >= CURRENT_DATE - INTERVAL '${period}'
      GROUP BY DATE_TRUNC('day', er.created_at), tc.code, tc.id
      ORDER BY date ASC, tc.code
    `;
    
    const result = await database.query(query, [baseCurrency]);
    return result.rows;
  }

  // System-wide Analytics (for Admin)
  static async getSystemOverview() {
    const query = `
      SELECT 
        (SELECT COUNT(*) FROM users WHERE is_active = true) as active_users,
        (SELECT COUNT(*) FROM cards WHERE is_active = true) as active_cards,
        (SELECT COUNT(*) FROM transactions WHERE status = 'COMPLETED' 
         AND created_at >= CURRENT_DATE - INTERVAL '30 days') as transactions_30d,
        (SELECT SUM(available_balance) FROM card_balances) as total_balance,
        (SELECT COUNT(DISTINCT currency_id) FROM card_balances 
         WHERE available_balance > 0) as active_currencies
    `;
    
    const result = await database.query(query);
    return result.rows[0];
  }

  static async getTopUsers(limit = 10) {
    const query = `
      SELECT 
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        COUNT(DISTINCT c.id) as card_count,
        SUM(cb.available_balance) as total_balance,
        COUNT(DISTINCT t.id) as transaction_count,
        MAX(t.created_at) as last_transaction
      FROM users u
      LEFT JOIN cards c ON u.id = c.user_id
      LEFT JOIN card_balances cb ON c.id = cb.card_id
      LEFT JOIN transactions t ON c.id = t.account_id AND t.status = 'COMPLETED'
      WHERE u.is_active = true
      GROUP BY u.id, u.first_name, u.last_name, u.email
      ORDER BY total_balance DESC, transaction_count DESC
      LIMIT $1
    `;
    
    const result = await database.query(query, [limit]);
    return result.rows;
  }

  // Report Generation Queries
  static async getWeeklyReport(userId, weekStart) {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const query = `
      SELECT 
        'transaction_summary' as report_type,
        json_build_object(
          'total_transactions', COUNT(*),
          'total_deposits', SUM(CASE WHEN type = 'DEPOSIT' THEN amount ELSE 0 END),
          'total_withdrawals', SUM(CASE WHEN type = 'WITHDRAWAL' THEN amount ELSE 0 END),
          'total_exchanges', SUM(CASE WHEN type = 'EXCHANGE' THEN amount ELSE 0 END),
          'total_transfers', SUM(CASE WHEN type = 'TRANSFER' THEN amount ELSE 0 END),
          'week_start', $2::timestamp,
          'week_end', $3::timestamp
        ) as data
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1 
        AND t.created_at >= $2::timestamp 
        AND t.created_at < $3::timestamp
        AND t.status = 'COMPLETED'
    `;
    
    const result = await database.query(query, [userId, weekStart.toISOString(), weekEnd.toISOString()]);
    return result.rows[0];
  }

  static async getMonthlyReport(userId, monthStart) {
    const monthEnd = new Date(monthStart);
    monthEnd.setMonth(monthEnd.getMonth() + 1);

    const query = `
      SELECT 
        'monthly_summary' as report_type,
        json_build_object(
          'total_transactions', COUNT(*),
          'total_deposits', SUM(CASE WHEN type = 'DEPOSIT' THEN amount ELSE 0 END),
          'total_withdrawals', SUM(CASE WHEN type = 'WITHDRAWAL' THEN amount ELSE 0 END),
          'total_exchanges', SUM(CASE WHEN type = 'EXCHANGE' THEN amount ELSE 0 END),
          'total_transfers', SUM(CASE WHEN type = 'TRANSFER' THEN amount ELSE 0 END),
          'month_start', $2::timestamp,
          'month_end', $3::timestamp,
          'currency_breakdown', (
            SELECT json_agg(
              json_build_object(
                'currency', cur.code,
                'balance', cb.available_balance
              )
            )
            FROM card_balances cb
            JOIN currencies cur ON cb.currency_id = cur.id
            JOIN cards c2 ON cb.card_id = c2.id
            WHERE c2.user_id = $1 AND cb.available_balance > 0
          )
        ) as data
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1 
        AND t.created_at >= $2::timestamp 
        AND t.created_at < $3::timestamp
        AND t.status = 'COMPLETED'
    `;
    
    const result = await database.query(query, [userId, monthStart.toISOString(), monthEnd.toISOString()]);
    return result.rows[0];
  }
}

module.exports = ReportModel;