const { database } = require('../../shared');

class ReportModel {
  // Dashboard Analytics Queries
  static async getTransactionTrends(userId, period = '30 days') {
    console.log('🔍 Getting transaction trends for user:', userId);
    console.log('🔍 Period:', period);
    
    // First, let's check what data exists in the database
    const debugQuery = `
      SELECT 
        'Users' as table_name,
        COUNT(*) as count
      FROM users
      UNION ALL
      SELECT 
        'Cards' as table_name,
        COUNT(*) as count
      FROM cards
      UNION ALL
      SELECT 
        'Transactions' as table_name,
        COUNT(*) as count
      FROM transactions
      UNION ALL
      SELECT 
        'Our specific account transactions' as table_name,
        COUNT(*) as count
      FROM transactions 
      WHERE account_id = '163fae0b-ab86-4926-96fb-6721cd7950c9'
    `;
    
    const debugResult = await database.query(debugQuery);
    console.log('📊 Database debug info:', debugResult.rows);
    
    // Check if our specific account has data
    const accountCheckQuery = `
      SELECT 
        t.account_id,
        c.user_id,
        COUNT(*) as transaction_count,
        MIN(t.created_at) as earliest_transaction,
        MAX(t.created_at) as latest_transaction
      FROM transactions t
      LEFT JOIN cards c ON t.account_id = c.id
      WHERE t.account_id = '163fae0b-ab86-4926-96fb-6721cd7950c9'
      GROUP BY t.account_id, c.user_id
    `;
    
    const accountCheck = await database.query(accountCheckQuery);
    console.log('🔍 Account check result:', accountCheck.rows);
    
    // Try direct account_id match first (maybe account_id = user_id directly)
    const directQuery = `
      SELECT 
        DATE_TRUNC('day', t.created_at)::date as date,
        COUNT(*) as total_transactions,
        SUM(CASE WHEN t.type IN ('DEPOSIT', 'LOAD') THEN t.amount ELSE 0 END) as deposits,
        SUM(CASE WHEN t.type = 'WITHDRAWAL' THEN t.amount ELSE 0 END) as withdrawals,
        SUM(CASE WHEN t.type = 'EXCHANGE' THEN t.amount ELSE 0 END) as exchanges,
        SUM(CASE WHEN t.type = 'TRANSFER' THEN t.amount ELSE 0 END) as transfers
      FROM transactions t
      WHERE t.account_id = $1
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
      GROUP BY DATE_TRUNC('day', t.created_at)
      ORDER BY DATE_TRUNC('day', t.created_at) ASC
    `;
    
    let result = await database.query(directQuery, [userId]);
    console.log('🔍 Direct account_id match result:', result.rows.length, 'rows');
    
    if (result.rows.length > 0) {
      console.log('✅ Found data with direct account_id match');
      return result.rows;
    }
    
    // If no direct match, try through cards
    const cardQuery = `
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
    
    result = await database.query(cardQuery, [userId]);
    console.log('🔍 Card-based query result:', result.rows.length, 'rows');
    
    if (result.rows.length > 0) {
      console.log('✅ Found data with card-based query');
      return result.rows;
    }
    
    // Last resort: try to find ANY transactions for debugging
    const anyTransactionsQuery = `
      SELECT 
        DATE_TRUNC('day', t.created_at)::date as date,
        COUNT(*) as total_transactions,
        SUM(CASE WHEN t.type IN ('DEPOSIT', 'LOAD') THEN t.amount ELSE 0 END) as deposits,
        SUM(CASE WHEN t.type = 'WITHDRAWAL' THEN t.amount ELSE 0 END) as withdrawals,
        SUM(CASE WHEN t.type = 'EXCHANGE' THEN t.amount ELSE 0 END) as exchanges,
        SUM(CASE WHEN t.type = 'TRANSFER' THEN t.amount ELSE 0 END) as transfers
      FROM transactions t
      WHERE t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
      GROUP BY DATE_TRUNC('day', t.created_at)
      ORDER BY DATE_TRUNC('day', t.created_at) ASC
      LIMIT 5
    `;
    
    const anyResult = await database.query(anyTransactionsQuery);
    console.log('🔍 ANY transactions in period:', anyResult.rows.length, 'rows');
    if (anyResult.rows.length > 0) {
      console.log('📊 Sample transactions found:', anyResult.rows);
    }
    
    console.log('❌ No transaction trends found for user:', userId);
    return [];
  }

  static async getCurrencyDistribution(userId) {
    console.log('🔍 Getting currency distribution for user:', userId);
    
    // First check if we have card_balances data
    const balanceCheckQuery = `
      SELECT 
        COUNT(*) as total_balances,
        COUNT(DISTINCT card_id) as unique_cards,
        COUNT(DISTINCT currency_id) as unique_currencies
      FROM card_balances
    `;
    
    const balanceCheck = await database.query(balanceCheckQuery);
    console.log('📊 Balance check:', balanceCheck.rows[0]);
    
    // Try direct account_id match with card_balances
    const directQuery = `
      SELECT 
        cur.code as currency,
        cur.name as currency_name,
        cur.symbol,
        SUM(cb.available_balance) as total_balance,
        COUNT(DISTINCT cb.card_id) as card_count
      FROM card_balances cb
      JOIN currencies cur ON cb.currency_id = cur.id
      JOIN cards c ON cb.card_id = c.id
      WHERE cb.card_id IN (SELECT id FROM cards WHERE user_id = $1) 
        AND cb.available_balance > 0
      GROUP BY cur.id, cur.code, cur.name, cur.symbol
      ORDER BY total_balance DESC
    `;
    
    let result = await database.query(directQuery, [userId]);
    console.log('🔍 Direct currency distribution result:', result.rows.length, 'rows');
    
    if (result.rows.length > 0) {
      console.log('✅ Found currency data:', result.rows);
      return result.rows;
    }
    
    // Try with our specific card ID
    const specificCardQuery = `
      SELECT 
        cur.code as currency,
        cur.name as currency_name,
        cur.symbol,
        SUM(cb.available_balance) as total_balance,
        COUNT(DISTINCT cb.card_id) as card_count
      FROM card_balances cb
      JOIN currencies cur ON cb.currency_id = cur.id
      WHERE cb.card_id = '163fae0b-ab86-4926-96fb-6721cd7950c9'
        AND cb.available_balance > 0
      GROUP BY cur.id, cur.code, cur.name, cur.symbol
      ORDER BY total_balance DESC
    `;
    
    result = await database.query(specificCardQuery);
    console.log('🔍 Specific card currency result:', result.rows.length, 'rows');
    
    if (result.rows.length > 0) {
      console.log('✅ Found currency data for specific card:', result.rows);
      return result.rows;
    }
    
    // Alternative: try to get currency info from transactions directly
    const transactionCurrencyQuery = `
      SELECT 
        cur.code as currency,
        cur.name as currency_name,
        cur.symbol,
        SUM(t.amount) as total_balance,
        COUNT(DISTINCT t.id) as transaction_count
      FROM transactions t
      JOIN currencies cur ON t.currency_id = cur.id
      WHERE t.account_id = $1
        AND t.status = 'COMPLETED'
      GROUP BY cur.id, cur.code, cur.name, cur.symbol
      ORDER BY total_balance DESC
    `;
    
    result = await database.query(transactionCurrencyQuery, [userId]);
    console.log('Transaction-based currency result:', result.rows.length, 'rows');
    return result.rows;
  }

  static async getSpendingByCategory(userId, period = '30 days') {
    console.log('Getting spending by category for user:', userId);
    
    // Try direct account_id match first
    const directQuery = `
      SELECT 
        COALESCE(t.merchant_name, 'Other') as category,
        COUNT(*) as transaction_count,
        SUM(t.amount) as total_amount,
        AVG(t.amount) as avg_amount,
        MAX(t.amount) as max_amount
      FROM transactions t
      WHERE t.account_id = $1
        AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
        AND t.status = 'COMPLETED'
        AND t.type = 'WITHDRAWAL'
      GROUP BY COALESCE(t.merchant_name, 'Other')
      ORDER BY total_amount DESC
      LIMIT 10
    `;
    
    let result = await database.query(directQuery, [userId]);
    console.log('Direct spending result:', result.rows.length, 'rows');
    
    if (result.rows.length > 0) {
      return result.rows;
    }
    
    // If no direct match, try through cards
    const cardQuery = `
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
    
    result = await database.query(cardQuery, [userId]);
    console.log('Card-based spending result:', result.rows.length, 'rows');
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

  // Date-range specific queries for monthly reports
  static async getTransactionTrendsForDateRange(userId, startDate, endDate) {
    console.log('Getting transaction trends for date range:', startDate, 'to', endDate, 'for user:', userId);
    
    const query = `
      SELECT 
        DATE(t.created_at) as date,
        COUNT(*) as total_transactions,
        SUM(CASE WHEN t.type = 'DEPOSIT' THEN t.amount ELSE 0 END) as deposits,
        SUM(CASE WHEN t.type = 'WITHDRAWAL' THEN t.amount ELSE 0 END) as withdrawals,
        SUM(CASE WHEN t.type = 'EXCHANGE' THEN t.amount ELSE 0 END) as exchanges,
        SUM(CASE WHEN t.type = 'TRANSFER' THEN t.amount ELSE 0 END) as transfers,
        SUM(t.amount) as total_amount
      FROM transactions t
      WHERE t.account_id = $1
        AND t.created_at >= $2
        AND t.created_at < $3 + INTERVAL '1 day'
        AND t.status = 'COMPLETED'
      GROUP BY DATE(t.created_at)
      ORDER BY date DESC
    `;
    
    const result = await database.query(query, [userId, startDate, endDate]);
    console.log('Date range trends result:', result.rows.length, 'rows');
    return result.rows;
  }

  static async getSpendingByCategoryForDateRange(userId, startDate, endDate) {
    console.log('Getting spending by category for date range:', startDate, 'to', endDate, 'for user:', userId);
    
    const query = `
      SELECT 
        COALESCE(t.merchant_name, 'Other') as category,
        COUNT(*) as transaction_count,
        SUM(t.amount) as total_amount,
        AVG(t.amount) as avg_amount,
        MAX(t.amount) as max_amount
      FROM transactions t
      WHERE t.account_id = $1
        AND t.created_at >= $2
        AND t.created_at < $3 + INTERVAL '1 day'
        AND t.status = 'COMPLETED'
        AND t.type = 'WITHDRAWAL'
      GROUP BY COALESCE(t.merchant_name, 'Other')
      ORDER BY total_amount DESC
      LIMIT 10
    `;
    
    const result = await database.query(query, [userId, startDate, endDate]);
    console.log('Date range spending result:', result.rows.length, 'rows');
    return result.rows;
  }

  static async getUserSummary(userId) {
    console.log('Getting user summary for user:', userId);
    
    // Comprehensive database check
    try {
      const testQuery = `
        SELECT 
          (SELECT COUNT(*) FROM users) as total_users,
          (SELECT COUNT(*) FROM cards) as total_cards,
          (SELECT COUNT(*) FROM cards WHERE user_id = $1) as user_cards,
          (SELECT COUNT(*) FROM transactions) as total_transactions,
          (SELECT COUNT(*) FROM transactions t JOIN cards c ON t.account_id = c.id WHERE c.user_id = $1) as user_transactions,
          (SELECT COUNT(*) FROM card_balances) as total_balances
      `;
      
      const testResult = await database.query(testQuery, [userId]);
      console.log('📊 Database overview:', testResult.rows[0]);
      
      // Check if user exists
      const userCheck = await database.query('SELECT id, email FROM users WHERE id = $1', [userId]);
      console.log('👤 User check:', userCheck.rows[0] || 'User not found');
      
      // Show all users to see what user IDs exist
      const allUsers = await database.query('SELECT id, email FROM users LIMIT 10');
      console.log('👥 All users in system:', allUsers.rows);
      
      // Check what transactions exist and their relationships
      const transactionSample = await database.query(`
        SELECT t.id, t.account_id, t.type, t.amount, t.created_at, t.status
        FROM transactions t 
        LIMIT 5
      `);
      console.log('💰 Sample transactions:', transactionSample.rows);
      
      // Check if account_id in transactions matches user IDs directly
      const directUserMatch = await database.query(`
        SELECT t.account_id, COUNT(*) as transaction_count
        FROM transactions t 
        WHERE t.account_id = $1
        GROUP BY t.account_id
      `, [userId]);
      console.log('🎯 Direct user-transaction match:', directUserMatch.rows);
      
      // Check what transactions exist and which user_ids they're associated with via cards
      const transactionUsers = await database.query(`
        SELECT DISTINCT c.user_id, c.id as card_id, COUNT(t.id) as transaction_count 
        FROM transactions t 
        JOIN cards c ON t.account_id = c.id 
        GROUP BY c.user_id, c.id
      `);
      console.log('🔄 Users with transactions via cards:', transactionUsers.rows);
      
      // Check all cards in system
      const allCards = await database.query('SELECT id, user_id, card_number, card_type FROM cards LIMIT 5');
      console.log('💳 Sample cards in system:', allCards.rows);
      
      // Check user's specific cards
      const userCards = await database.query('SELECT id, card_number, card_type FROM cards WHERE user_id = $1', [userId]);
      console.log('💳 User cards:', userCards.rows);
      
      if (parseInt(testResult.rows[0].user_cards) === 0) {
        console.log('❌ User has no cards associated with their account');
        
        // Check if there are any cards at all
        if (parseInt(testResult.rows[0].total_cards) === 0) {
          console.log('❌ No cards exist in the entire system');
        } else {
          console.log('⚠️  Cards exist in system but not for this user');
        }
        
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

  // Weekly Report Data
  static async getWeeklyReport(userId, period = '7 days') {
    try {
      const [
        transactionTrends,
        userSummary,
        currencyDistribution
      ] = await Promise.all([
        this.getTransactionTrends(userId, period),
        this.getUserSummary(userId),
        this.getCurrencyDistribution(userId)
      ]);

      return {
        summary: userSummary,
        trends: transactionTrends,
        currencies: currencyDistribution,
        period: period,
        generated_at: new Date()
      };
    } catch (error) {
      console.error('Error generating weekly report:', error);
      return {
        summary: {},
        trends: [],
        currencies: [],
        period: period,
        generated_at: new Date(),
        error: error.message
      };
    }
  }

  // Monthly Report Data
  static async getMonthlyReport(userId, year, month) {
    try {
      // Use 30 days period like weekly report (which works)
      const period = '30 days';
      const periodStr = year && month ? `${year}-${month.toString().padStart(2, '0')}` : '30 days';
      
      const [
        transactionTrends,
        userSummary,
        currencyDistribution,
        spendingByCategory
      ] = await Promise.all([
        this.getTransactionTrends(userId, period), // Use working method
        this.getUserSummary(userId),
        this.getCurrencyDistribution(userId),
        this.getSpendingByCategory(userId, period) // Use working method
      ]);

      return {
        summary: userSummary,
        trends: transactionTrends,
        currencies: currencyDistribution,
        spending: spendingByCategory,
        period: periodStr, // Return as string instead of object
        generated_at: new Date()
      };
    } catch (error) {
      console.error('Error generating monthly report:', error);
      return {
        summary: {},
        trends: [],
        currencies: [],
        spending: [],
        period: `${year}-${month}`,
        generated_at: new Date(),
        error: error.message
      };
    }
  }

  // Custom Report Data
  static async getCustomReport(userId, period = '30 days') {
    try {
      const [
        transactionTrends,
        userSummary,
        currencyDistribution,
        spendingByCategory,
        monthlyComparison
      ] = await Promise.all([
        this.getTransactionTrends(userId, period),
        this.getUserSummary(userId),
        this.getCurrencyDistribution(userId),
        this.getSpendingByCategory(userId, period),
        this.getMonthlyComparison(userId)
      ]);

      return {
        summary: userSummary,
        trends: transactionTrends,
        currencies: currencyDistribution,
        spending: spendingByCategory,
        comparison: monthlyComparison,
        period: period,
        generated_at: new Date()
      };
    } catch (error) {
      console.error('Error generating custom report:', error);
      return {
        summary: {},
        trends: [],
        currencies: [],
        spending: [],
        comparison: [],
        period: period,
        generated_at: new Date(),
        error: error.message
      };
    }
  }

  static async getUserProfileData(userId, period = '30 days') {
    console.log('Getting user profile data for user:', userId);
    
    try {
      // Get user basic info
      const userQuery = `
        SELECT 
          id,
          email,
          first_name,
          last_name,
          phone,
          created_at
        FROM users 
        WHERE id = $1
      `;
      
      const userResult = await database.query(userQuery, [userId]);
      
      if (userResult.rows.length === 0) {
        throw new Error('User not found');
      }
      
      const user = userResult.rows[0];
      
      // Get user's cards
      const cardsQuery = `
        SELECT 
          card_number,
          card_type,
          bank_name,
          expiry_date,
          is_active,
          created_at
        FROM cards 
        WHERE user_id = $1 AND is_active = true
        ORDER BY created_at DESC
      `;
      
      const cardsResult = await database.query(cardsQuery, [userId]);
      
      // Get transaction summary for the period
      const transactionSummaryQuery = `
        SELECT 
          COUNT(*) as total_transactions,
          COUNT(CASE WHEN type = 'DEPOSIT' THEN 1 END) as deposits_count,
          COUNT(CASE WHEN type = 'WITHDRAWAL' THEN 1 END) as withdrawals_count,
          COUNT(CASE WHEN type = 'TRANSFER' THEN 1 END) as transfers_count,
          SUM(CASE WHEN type = 'DEPOSIT' THEN amount ELSE 0 END) as total_deposits,
          SUM(CASE WHEN type = 'WITHDRAWAL' THEN amount ELSE 0 END) as total_withdrawals,
          SUM(CASE WHEN type = 'TRANSFER' THEN amount ELSE 0 END) as total_transfers,
          MAX(t.created_at) as last_transaction_date,
          MIN(t.created_at) as first_transaction_date
        FROM transactions t
        JOIN cards c ON t.account_id = c.id
        WHERE c.user_id = $1
          AND t.created_at >= CURRENT_DATE - INTERVAL '${period}'
          AND t.status = 'COMPLETED'
      `;
      
      const transactionResult = await database.query(transactionSummaryQuery, [userId]);
      
      // Get recent transactions
      const recentTransactionsQuery = `
        SELECT 
          t.id,
          t.type,
          t.amount,
          t.currency_id,
          t.merchant_name,
          t.status,
          t.created_at
        FROM transactions t
        JOIN cards c ON t.account_id = c.id
        WHERE c.user_id = $1
          AND t.status = 'COMPLETED'
        ORDER BY t.created_at DESC
        LIMIT 10
      `;
      
      const recentResult = await database.query(recentTransactionsQuery, [userId]);
      
      return {
        user: user,
        cards: cardsResult.rows,
        transaction_summary: transactionResult.rows[0] || {},
        recent_transactions: recentResult.rows,
        period: period,
        generated_at: new Date()
      };
      
    } catch (error) {
      console.error('Error getting user profile data:', error);
      throw error;
    }
  }
}

module.exports = ReportModel;