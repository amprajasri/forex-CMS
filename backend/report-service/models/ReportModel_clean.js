const { database } = require('../../shared');

class ReportModel {
  // Dashboard Analytics Queries
  static async getTransactionTrends(userId, period = '30 days') {
    console.log('Getting transaction trends for user:', userId);
    
    const query = `
      SELECT 
        DATE_TRUNC('day', t.created_at)::date as date,
        COUNT(*) as total_transactions,
        SUM(CASE WHEN t.type IN ('DEPOSIT', 'LOAD') THEN t.amount ELSE 0 END) as deposits,
        SUM(CASE WHEN t.type = 'WITHDRAWAL' THEN t.amount ELSE 0 END) as withdrawals,
        SUM(CASE WHEN t.type = 'EXCHANGE' THEN t.amount ELSE 0 END) as exchanges,
        SUM(CASE WHEN t.type = 'TRANSFER' THEN t.amount ELSE 0 END) as transfers
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
      GROUP BY DATE_TRUNC('day', t.created_at)
      ORDER BY DATE_TRUNC('day', t.created_at) ASC
    `;
    
    const result = await database.query(query, [userId]);
    console.log('Transaction trends result:', result.rows.length, 'rows');
    return result.rows;
  }

  static async getCurrencyDistribution(userId) {
    console.log('Getting currency distribution for user:', userId);
    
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
    console.log('Currency distribution result:', result.rows.length, 'rows');
    return result.rows;
  }

  static async getSpendingByCategory(userId, period = '30 days') {
    console.log('Getting spending by category for user:', userId);
    
    const query = `
      SELECT 
        COALESCE(t.merchant_name, 'Other') as category,
        COUNT(*) as transaction_count,
        SUM(t.amount) as total_amount,
        AVG(t.amount) as avg_amount,
        MAX(t.amount) as max_amount
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
        AND t.type = 'WITHDRAWAL'
      GROUP BY COALESCE(t.merchant_name, 'Other')
      ORDER BY total_amount DESC
      LIMIT 10
    `;
    
    const result = await database.query(query, [userId]);
    console.log('Spending by category result:', result.rows.length, 'rows');
    return result.rows;
  }

  static async getMonthlyComparison(userId) {
    const query = `
      SELECT 
        TO_CHAR(DATE_TRUNC('month', t.created_at), 'YYYY-MM') as month,
        COUNT(*) as total_transactions,
        SUM(CASE WHEN t.type IN ('DEPOSIT', 'LOAD') THEN t.amount ELSE 0 END) as deposits,
        SUM(CASE WHEN t.type = 'WITHDRAWAL' THEN t.amount ELSE 0 END) as withdrawals,
        SUM(CASE WHEN t.type = 'EXCHANGE' THEN t.amount ELSE 0 END) as exchanges
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1
        AND t.created_at >= CURRENT_DATE - INTERVAL '12 months'
        AND t.status = 'COMPLETED'
      GROUP BY DATE_TRUNC('month', t.created_at)
      ORDER BY month DESC
      LIMIT 12
    `;
    
    const result = await database.query(query, [userId]);
    return result.rows;
  }

  static async getUserSummary(userId) {
    console.log('Getting user summary for user:', userId);
    
    // First, let's check if the user has any cards and transactions
    try {
      const testQuery = `
        SELECT 
          (SELECT COUNT(*) FROM cards WHERE user_id = $1) as user_cards,
          (SELECT COUNT(*) FROM transactions) as total_transactions,
          (SELECT COUNT(*) FROM transactions t JOIN cards c ON t.account_id = c.id WHERE c.user_id = $1) as user_transactions
      `;
      
      const testResult = await database.query(testQuery, [userId]);
      console.log('Data check result:', testResult.rows[0]);
      
      if (parseInt(testResult.rows[0].user_cards) === 0) {
        console.log('❌ User has no cards associated with their account');
        return {
          total_transactions: 0,
          total_deposits: 0,
          total_withdrawals: 0,
          total_exchanges: 0,
          avg_transaction_amount: 0,
          largest_transaction: 0,
          first_transaction_date: null,
          last_transaction_date: null,
          error: 'No cards found for user'
        };
      }
    } catch (error) {
      console.log('Test query failed:', error.message);
    }

    const query = `
      SELECT 
        COUNT(*) as total_transactions,
        SUM(CASE WHEN t.type IN ('DEPOSIT', 'LOAD') THEN t.amount ELSE 0 END) as total_deposits,
        SUM(CASE WHEN t.type = 'WITHDRAWAL' THEN t.amount ELSE 0 END) as total_withdrawals,
        SUM(CASE WHEN t.type = 'EXCHANGE' THEN t.amount ELSE 0 END) as total_exchanges,
        AVG(t.amount) as avg_transaction_amount,
        MAX(t.amount) as largest_transaction,
        MIN(t.created_at) as first_transaction_date,
        MAX(t.created_at) as last_transaction_date
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1
        AND t.status = 'COMPLETED'
    `;
    
    const result = await database.query(query, [userId]);
    console.log('User summary result:', result.rows[0]);
    return result.rows[0] || {
      total_transactions: 0,
      total_deposits: 0,
      total_withdrawals: 0,
      total_exchanges: 0,
      avg_transaction_amount: 0,
      largest_transaction: 0,
      first_transaction_date: null,
      last_transaction_date: null
    };
  }

  // Transaction History with enhanced filtering
  static async getTransactionHistory(userId, limit = 50, offset = 0, filters = {}) {
    let whereConditions = ['c.user_id = $1'];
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
    if (filters.type) {
      paramIndex++;
      whereConditions.push(`t.type = $${paramIndex}`);
      params.push(filters.type);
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
      whereConditions.push(`cur.code = $${paramIndex}`);
      params.push(filters.currency);
    }

    // Add status filter
    if (filters.status) {
      paramIndex++;
      whereConditions.push(`t.status = $${paramIndex}`);
      params.push(filters.status);
    }

    const query = `
      SELECT 
        t.id,
        t.type,
        t.amount,
        t.description,
        t.merchant_name,
        t.status,
        t.reference_number,
        t.created_at,
        cur.code as currency_code,
        cur.symbol as currency_symbol,
        c.card_number,
        c.card_type
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      JOIN currencies cur ON t.currency_id = cur.id
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY t.created_at DESC
      LIMIT $${paramIndex + 1} OFFSET $${paramIndex + 2}
    `;

    params.push(limit, offset);

    const result = await database.query(query, params);
    return result.rows;
  }

  // Count total transactions for pagination
  static async getTransactionCount(userId, filters = {}) {
    let whereConditions = ['c.user_id = $1'];
    let params = [userId];
    let paramIndex = 1;

    // Apply same filters as getTransactionHistory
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

    if (filters.type) {
      paramIndex++;
      whereConditions.push(`t.type = $${paramIndex}`);
      params.push(filters.type);
    }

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

    if (filters.currency) {
      paramIndex++;
      whereConditions.push(`cur.code = $${paramIndex}`);
      params.push(filters.currency);
    }

    if (filters.status) {
      paramIndex++;
      whereConditions.push(`t.status = $${paramIndex}`);
      params.push(filters.status);
    }

    const query = `
      SELECT COUNT(*) as total
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      JOIN currencies cur ON t.currency_id = cur.id
      WHERE ${whereConditions.join(' AND ')}
    `;

    const result = await database.query(query, params);
    return parseInt(result.rows[0].total);
  }

  // Exchange Rate Analytics
  static async getExchangeRateTrends(baseCurrency = 'USD', period = '30 days') {
    const query = `
      SELECT 
        DATE_TRUNC('day', er.created_at)::date as date,
        er.target_currency_code,
        AVG(er.rate) as avg_rate,
        MIN(er.rate) as min_rate,
        MAX(er.rate) as max_rate,
        COUNT(*) as rate_updates
      FROM exchange_rates er
      WHERE er.base_currency_code = $1
        AND er.created_at >= CURRENT_DATE - INTERVAL '${period}'
      GROUP BY DATE_TRUNC('day', er.created_at), er.target_currency_code
      ORDER BY date ASC, er.target_currency_code
    `;

    const result = await database.query(query, [baseCurrency]);
    return result.rows;
  }

  // Risk and Fraud Analytics
  static async getRiskAnalytics(userId, period = '30 days') {
    const query = `
      SELECT 
        COUNT(CASE WHEN t.amount > 1000 THEN 1 END) as high_value_transactions,
        COUNT(CASE WHEN t.created_at::time BETWEEN '00:00:00' AND '06:00:00' THEN 1 END) as night_transactions,
        COUNT(DISTINCT t.merchant_name) as unique_merchants,
        AVG(t.amount) as avg_transaction_amount,
        STDDEV(t.amount) as amount_stddev,
        COUNT(*) as total_transactions
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
    `;

    const result = await database.query(query, [userId]);
    return result.rows[0];
  }

  // Performance Metrics
  static async getPerformanceMetrics(period = '30 days') {
    const query = `
      SELECT 
        COUNT(*) as total_transactions,
        COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) as successful_transactions,
        COUNT(CASE WHEN status = 'FAILED' THEN 1 END) as failed_transactions,
        (COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END)::float / COUNT(*)::float * 100) as success_rate,
        AVG(EXTRACT(EPOCH FROM (updated_at - created_at))) as avg_processing_time
      FROM transactions
      WHERE created_at >= CURRENT_DATE - INTERVAL '${period}'
    `;

    const result = await database.query(query);
    return result.rows[0];
  }

  // Monthly Report Data
  static async getMonthlyReportData(userId, year, month) {
    const query = `
      SELECT 
        t.type,
        t.amount,
        t.created_at,
        t.merchant_name,
        t.description,
        cur.code as currency_code,
        cur.symbol as currency_symbol
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      JOIN currencies cur ON t.currency_id = cur.id
      WHERE c.user_id = $1
        AND EXTRACT(YEAR FROM t.created_at) = $2
        AND EXTRACT(MONTH FROM t.created_at) = $3
        AND t.status = 'COMPLETED'
      ORDER BY t.created_at ASC
    `;

    const result = await database.query(query, [userId, year, month]);
    return result.rows;
  }

  // Budget Analytics
  static async getBudgetAnalysis(userId, period = '30 days') {
    const query = `
      SELECT 
        DATE_TRUNC('week', t.created_at) as week,
        SUM(CASE WHEN t.type = 'WITHDRAWAL' THEN t.amount ELSE 0 END) as weekly_spending,
        SUM(CASE WHEN t.type IN ('DEPOSIT', 'LOAD') THEN t.amount ELSE 0 END) as weekly_income,
        COUNT(CASE WHEN t.type = 'WITHDRAWAL' THEN 1 END) as spending_transactions
      FROM transactions t
      JOIN cards c ON t.account_id = c.id
      WHERE c.user_id = $1
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
      GROUP BY DATE_TRUNC('week', t.created_at)
      ORDER BY week ASC
    `;

    const result = await database.query(query, [userId]);
    return result.rows;
  }

  // Card Usage Analytics
  static async getCardUsageStats(userId, period = '30 days') {
    const query = `
      SELECT 
        c.id as card_id,
        c.card_number,
        c.card_type,
        COUNT(t.id) as transaction_count,
        SUM(t.amount) as total_amount,
        MAX(t.created_at) as last_used,
        AVG(t.amount) as avg_transaction_amount
      FROM cards c
      LEFT JOIN transactions t ON t.account_id = c.id 
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
      WHERE c.user_id = $1
      GROUP BY c.id, c.card_number, c.card_type
      ORDER BY transaction_count DESC
    `;

    const result = await database.query(query, [userId]);
    return result.rows;
  }
}

module.exports = ReportModel;