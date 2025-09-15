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

  static async getCurrencyDistribution(userId) {
    const query = `
      SELECT 
        t.currency as currency,
        t.currency as currency_name,
        '$' as symbol,
        SUM(t.amount) as total_balance,
        COUNT(DISTINCT t.id) as transaction_count
      FROM transactions t
      WHERE t.user_id = $1 
        AND t.status IN ('approved', 'COMPLETED', 'completed')
        AND t.amount > 0
      GROUP BY t.currency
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
        AVG(t.amount) as avg_amount,
        MAX(t.amount) as max_amount
      FROM transactions t
      WHERE t.user_id = $1 
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status IN ('approved', 'COMPLETED', 'completed')
        AND t.type IN ('WITHDRAWAL', 'DEBIT', 'PURCHASE')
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
        TO_CHAR(DATE_TRUNC('month', t.created_at), 'YYYY-MM') as month,
        COUNT(*) as total_transactions,
        SUM(CASE WHEN type IN ('DEPOSIT', 'CREDIT', 'LOAD') THEN amount ELSE 0 END) as deposits,
        SUM(CASE WHEN type IN ('WITHDRAWAL', 'DEBIT', 'PURCHASE') THEN amount ELSE 0 END) as withdrawals,
        SUM(CASE WHEN type = 'EXCHANGE' THEN amount ELSE 0 END) as exchanges
      FROM transactions t
      WHERE t.user_id = $1 
        AND t.created_at >= CURRENT_DATE - INTERVAL '12 months'
        AND t.status IN ('approved', 'COMPLETED', 'completed')
      GROUP BY DATE_TRUNC('month', t.created_at)
      ORDER BY month DESC
      LIMIT 12
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows;
  }

  static async getUserSummary(userId) {
    const query = `
      SELECT 
        COUNT(*) as total_transactions,
        SUM(CASE WHEN type IN ('DEPOSIT', 'CREDIT', 'LOAD') THEN amount ELSE 0 END) as total_deposits,
        SUM(CASE WHEN type IN ('WITHDRAWAL', 'DEBIT', 'PURCHASE') THEN amount ELSE 0 END) as total_withdrawals,
        SUM(CASE WHEN type = 'EXCHANGE' THEN amount ELSE 0 END) as total_exchanges,
        AVG(amount) as avg_transaction_amount,
        MAX(amount) as largest_transaction,
        MIN(created_at) as first_transaction_date,
        MAX(created_at) as last_transaction_date
      FROM transactions t
      WHERE t.user_id = $1 
        AND t.status IN ('approved', 'COMPLETED', 'completed')
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows[0] || {};
  }

  // Transaction History with enhanced filtering
  static async getTransactionHistory(userId, limit = 50, offset = 0, filters = {}) {
    let whereConditions = ['t.user_id = $1'];
    let params = [userId];
    let paramIndex = 1;

    // Add date range filter
    if (filters.startDate) {
      paramIndex++;
      whereConditions.push(`t.created_at >= $${paramIndex}`);
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      paramIndex++;
      whereConditions.push(`t.created_at <= $${paramIndex}`);
      params.push(filters.endDate);
    }

    // Add transaction type filter
    if (filters.type && filters.type !== 'all') {
      paramIndex++;
      whereConditions.push(`t.type = $${paramIndex}`);
      params.push(filters.type.toUpperCase());
    }

    // Add status filter
    if (filters.status && filters.status !== 'all') {
      paramIndex++;
      whereConditions.push(`t.status = $${paramIndex}`);
      params.push(filters.status);
    } else {
      whereConditions.push(`t.status IN ('approved', 'COMPLETED', 'completed')`);
    }

    // Add amount range filter
    if (filters.minAmount) {
      paramIndex++;
      whereConditions.push(`t.amount >= $${paramIndex}`);
      params.push(filters.minAmount);
    }

    if (filters.maxAmount) {
      paramIndex++;
      whereConditions.push(`t.amount <= $${paramIndex}`);
      params.push(filters.maxAmount);
    }

    // Add currency filter
    if (filters.currency) {
      paramIndex++;
      whereConditions.push(`t.currency = $${paramIndex}`);
      params.push(filters.currency);
    }

    const query = `
      SELECT 
        t.id,
        t.type,
        t.amount,
        t.currency,
        t.merchant_name,
        t.status,
        t.created_at,
        COALESCE(t.merchant_name, 'N/A') as merchant_display
      FROM transactions t
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY t.created_at DESC
      LIMIT $${paramIndex + 1} OFFSET $${paramIndex + 2}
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
      GROUP BY DATE_TRUNC('day', er.created_at), tc.code
      ORDER BY date DESC, target_currency
    `;
    
    const result = await database.query(query, [baseCurrency]);
    return result.rows;
  }

  // Risk Analytics
  static async getRiskAnalytics(userId, period = '30 days') {
    const query = `
      SELECT 
        COUNT(*) as total_transactions,
        AVG(COALESCE(t.risk_score, 0)) as avg_risk_score,
        COUNT(CASE WHEN t.risk_score > 70 THEN 1 END) as high_risk_count,
        COUNT(CASE WHEN t.status = 'pending_verification' THEN 1 END) as pending_verification,
        COUNT(CASE WHEN t.status = 'blocked' THEN 1 END) as blocked_transactions
      FROM transactions t
      WHERE t.user_id = $1 
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows[0] || {};
  }

  // Performance Metrics
  static async getPerformanceMetrics(period = '30 days') {
    const query = `
      SELECT 
        COUNT(*) as total_transactions,
        COUNT(DISTINCT user_id) as active_users,
        AVG(amount) as avg_transaction_amount,
        SUM(amount) as total_volume,
        COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_transactions,
        COUNT(CASE WHEN status = 'pending_verification' THEN 1 END) as pending_transactions,
        COUNT(CASE WHEN status = 'blocked' THEN 1 END) as blocked_transactions
      FROM transactions
      WHERE created_at >= CURRENT_DATE - INTERVAL '${period}'
    `;
    
    const result = await database.query(query);
    return result.rows[0] || {};
  }

  // Monthly Report Data for PDF Generation
  static async getMonthlyReportData(userId, year, month) {
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59);
    
    const query = `
      SELECT 
        json_build_object(
          'user_id', $1,
          'period', json_build_object(
            'year', $2,
            'month', $3,
            'start_date', $4,
            'end_date', $5
          ),
          'summary', json_build_object(
            'total_transactions', COUNT(*),
            'total_deposits', SUM(CASE WHEN type IN ('DEPOSIT', 'CREDIT', 'LOAD') THEN amount ELSE 0 END),
            'total_withdrawals', SUM(CASE WHEN type IN ('WITHDRAWAL', 'DEBIT', 'PURCHASE') THEN amount ELSE 0 END),
            'total_exchanges', SUM(CASE WHEN type = 'EXCHANGE' THEN amount ELSE 0 END),
            'total_transfers', SUM(CASE WHEN type = 'TRANSFER' THEN amount ELSE 0 END),
            'avg_transaction_amount', AVG(amount),
            'largest_transaction', MAX(amount)
          ),
          'transactions', (
            SELECT json_agg(
              json_build_object(
                'id', id,
                'type', type,
                'amount', amount,
                'currency', currency,
                'merchant_name', merchant_name,
                'status', status,
                'created_at', created_at
              )
            )
            FROM transactions t2
            WHERE t2.user_id = $1 
              AND t2.created_at >= $4
              AND t2.created_at <= $5
              AND t2.status IN ('approved', 'COMPLETED', 'completed')
            ORDER BY t2.created_at DESC
          )
        ) as report_data
      FROM transactions t
      WHERE t.user_id = $1 
        AND t.created_at >= $4
        AND t.created_at <= $5
        AND t.status IN ('approved', 'COMPLETED', 'completed')
    `;
    
    const result = await database.query(query, [userId, year, month, monthStart, monthEnd]);
    return result.rows[0]?.report_data || {};
  }
}

module.exports = ReportModel;