const { database } = require('../../shared');

class TransactionService {
  static async getTransactionsByDateRange(dateFrom, dateTo, filters = {}) {
    let query = `
      SELECT 
        t.id,
        t.card_id,
        t.amount,
        t.currency,
        t.transaction_date,
        t.transaction_type,
        t.merchant_name,
        t.reference_number,
        t.status,
        fc.card_number_masked
      FROM transactions t
      LEFT JOIN forex_cards fc ON t.card_id = fc.id
      WHERE t.transaction_date >= $1 
        AND t.transaction_date <= $2
        AND t.status = 'COMPLETED'
    `;

    const values = [dateFrom, dateTo];
    let paramCount = 2;

    if (filters.currency) {
      paramCount++;
      query += ` AND t.currency = $${paramCount}`;
      values.push(filters.currency);
    }

    if (filters.cardId) {
      paramCount++;
      query += ` AND t.card_id = $${paramCount}`;
      values.push(filters.cardId);
    }

    if (filters.transactionType) {
      paramCount++;
      query += ` AND t.transaction_type = $${paramCount}`;
      values.push(filters.transactionType);
    }

    if (filters.minAmount) {
      paramCount++;
      query += ` AND t.amount >= $${paramCount}`;
      values.push(filters.minAmount);
    }

    if (filters.maxAmount) {
      paramCount++;
      query += ` AND t.amount <= $${paramCount}`;
      values.push(filters.maxAmount);
    }

    query += ` ORDER BY t.transaction_date ASC`;

    if (filters.limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
    }

    const result = await database.query(query, values);
    return result.rows;
  }

  static async getTransactionsByIds(transactionIds) {
    if (!transactionIds || transactionIds.length === 0) {
      return [];
    }

    const placeholders = transactionIds.map((_, index) => `$${index + 1}`).join(', ');
    
    const query = `
      SELECT 
        t.id,
        t.card_id,
        t.amount,
        t.currency,
        t.transaction_date,
        t.transaction_type,
        t.merchant_name,
        t.reference_number,
        t.status,
        fc.card_number_masked
      FROM transactions t
      LEFT JOIN forex_cards fc ON t.card_id = fc.id
      WHERE t.id IN (${placeholders})
    `;

    const result = await database.query(query, transactionIds);
    return result.rows;
  }

  static async getUnreconciledTransactions(options = {}) {
    let query = `
      SELECT 
        t.id,
        t.card_id,
        t.amount,
        t.currency,
        t.transaction_date,
        t.transaction_type,
        t.merchant_name,
        t.reference_number,
        t.status,
        fc.card_number_masked
      FROM transactions t
      LEFT JOIN forex_cards fc ON t.card_id = fc.id
      LEFT JOIN reconciliation_records rr ON t.id = rr.transaction_id
      WHERE t.status = 'COMPLETED'
        AND rr.id IS NULL
    `;

    const values = [];
    let paramCount = 0;

    if (options.dateFrom) {
      paramCount++;
      query += ` AND t.transaction_date >= $${paramCount}`;
      values.push(options.dateFrom);
    }

    if (options.dateTo) {
      paramCount++;
      query += ` AND t.transaction_date <= $${paramCount}`;
      values.push(options.dateTo);
    }

    if (options.currency) {
      paramCount++;
      query += ` AND t.currency = $${paramCount}`;
      values.push(options.currency);
    }

    query += ` ORDER BY t.transaction_date DESC`;

    if (options.limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      values.push(options.limit);
    }

    const result = await database.query(query, values);
    return result.rows;
  }

  static async getTransactionStatistics(dateFrom, dateTo, filters = {}) {
    let query = `
      SELECT 
        COUNT(*) as total_transactions,
        COUNT(CASE WHEN transaction_type = 'DEBIT' THEN 1 END) as debit_count,
        COUNT(CASE WHEN transaction_type = 'CREDIT' THEN 1 END) as credit_count,
        SUM(CASE WHEN transaction_type = 'DEBIT' THEN amount ELSE 0 END) as total_debits,
        SUM(CASE WHEN transaction_type = 'CREDIT' THEN amount ELSE 0 END) as total_credits,
        SUM(amount) as net_amount,
        currency
      FROM transactions
      WHERE transaction_date >= $1 
        AND transaction_date <= $2
        AND status = 'COMPLETED'
    `;

    const values = [dateFrom, dateTo];
    let paramCount = 2;

    if (filters.currency) {
      paramCount++;
      query += ` AND currency = $${paramCount}`;
      values.push(filters.currency);
    }

    if (filters.cardId) {
      paramCount++;
      query += ` AND card_id = $${paramCount}`;
      values.push(filters.cardId);
    }

    query += ` GROUP BY currency ORDER BY currency`;

    const result = await database.query(query, values);
    return result.rows;
  }
}

module.exports = TransactionService;
