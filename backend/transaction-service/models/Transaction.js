const { database } = require('../../shared');

class Transaction {
  static async create(transactionData) {
    const {
      userId,
      cardId,
      transactionType,
      amount,
      currencyId,
      exchangeRate,
      convertedAmount,
      convertedCurrencyId,
      merchantName,
      merchantCategory,
      transactionDate,
      settlementDate,
      referenceNumber,
      bankReference,
      description,
      location
    } = transactionData;

    const query = `
      INSERT INTO transactions (
        user_id, card_id, transaction_type, amount, currency_id,
        exchange_rate, converted_amount, converted_currency_id,
        merchant_name, merchant_category, transaction_date,
        settlement_date, reference_number, bank_reference,
        description, location, status
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'COMPLETED'
      ) RETURNING *
    `;

    const values = [
      userId, cardId, transactionType, amount, currencyId,
      exchangeRate, convertedAmount, convertedCurrencyId,
      merchantName, merchantCategory, transactionDate,
      settlementDate, referenceNumber, bankReference,
      description, location
    ];

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT t.*, 
             c.code as currency_code, c.symbol as currency_symbol,
             cc.code as converted_currency_code, cc.symbol as converted_currency_symbol,
             fc.card_number, fc.bank_name
      FROM transactions t
      LEFT JOIN currencies c ON t.currency_id = c.id
      LEFT JOIN currencies cc ON t.converted_currency_id = cc.id
      LEFT JOIN forex_cards fc ON t.card_id = fc.id
      WHERE t.id = $1
    `;

    const result = await database.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByUserId(userId, filters = {}) {
    let query = `
      SELECT t.*, 
             c.code as currency_code, c.symbol as currency_symbol,
             cc.code as converted_currency_code, cc.symbol as converted_currency_symbol,
             fc.card_number, fc.bank_name
      FROM transactions t
      LEFT JOIN currencies c ON t.currency_id = c.id
      LEFT JOIN currencies cc ON t.converted_currency_id = cc.id
      LEFT JOIN forex_cards fc ON t.card_id = fc.id
      WHERE t.user_id = $1
    `;

    const values = [userId];
    let paramCount = 2;

    // Apply filters
    if (filters.cardId) {
      query += ` AND t.card_id = $${paramCount}`;
      values.push(filters.cardId);
      paramCount++;
    }

    if (filters.transactionType) {
      query += ` AND t.transaction_type = $${paramCount}`;
      values.push(filters.transactionType);
      paramCount++;
    }

    if (filters.currencyId) {
      query += ` AND t.currency_id = $${paramCount}`;
      values.push(filters.currencyId);
      paramCount++;
    }

    if (filters.startDate) {
      query += ` AND t.transaction_date >= $${paramCount}`;
      values.push(filters.startDate);
      paramCount++;
    }

    if (filters.endDate) {
      query += ` AND t.transaction_date <= $${paramCount}`;
      values.push(filters.endDate);
      paramCount++;
    }

    if (filters.status) {
      query += ` AND t.status = $${paramCount}`;
      values.push(filters.status);
      paramCount++;
    }

    // Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const offset = (page - 1) * limit;

    query += ` ORDER BY t.transaction_date DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await database.query(query, values);

    // Get total count
    let countQuery = `SELECT COUNT(*) FROM transactions WHERE user_id = $1`;
    const countValues = [userId];
    let countParamCount = 2;

    if (filters.cardId) {
      countQuery += ` AND card_id = $${countParamCount}`;
      countValues.push(filters.cardId);
      countParamCount++;
    }

    if (filters.transactionType) {
      countQuery += ` AND transaction_type = $${countParamCount}`;
      countValues.push(filters.transactionType);
      countParamCount++;
    }

    if (filters.currencyId) {
      countQuery += ` AND currency_id = $${countParamCount}`;
      countValues.push(filters.currencyId);
      countParamCount++;
    }

    if (filters.startDate) {
      countQuery += ` AND transaction_date >= $${countParamCount}`;
      countValues.push(filters.startDate);
      countParamCount++;
    }

    if (filters.endDate) {
      countQuery += ` AND transaction_date <= $${countParamCount}`;
      countValues.push(filters.endDate);
      countParamCount++;
    }

    if (filters.status) {
      countQuery += ` AND status = $${countParamCount}`;
      countValues.push(filters.status);
      countParamCount++;
    }

    const countResult = await database.query(countQuery, countValues);
    const total = parseInt(countResult.rows[0].count);

    return {
      transactions: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    // Build dynamic update query
    Object.keys(updateData).forEach(key => {
      if (['status', 'settlement_date', 'bank_reference', 'description'].includes(key)) {
        fields.push(`${key} = $${paramCount}`);
        values.push(updateData[key]);
        paramCount++;
      }
    });

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE transactions 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = `DELETE FROM transactions WHERE id = $1 RETURNING id`;
    const result = await database.query(query, [id]);
    return result.rows[0];
  }

  static async getTransactionSummary(userId, filters = {}) {
    let query = `
      SELECT 
        t.transaction_type,
        c.code as currency_code,
        COUNT(*) as transaction_count,
        SUM(t.amount) as total_amount,
        AVG(t.amount) as average_amount,
        MIN(t.amount) as min_amount,
        MAX(t.amount) as max_amount
      FROM transactions t
      LEFT JOIN currencies c ON t.currency_id = c.id
      WHERE t.user_id = $1
    `;

    const values = [userId];
    let paramCount = 2;

    if (filters.startDate) {
      query += ` AND t.transaction_date >= $${paramCount}`;
      values.push(filters.startDate);
      paramCount++;
    }

    if (filters.endDate) {
      query += ` AND t.transaction_date <= $${paramCount}`;
      values.push(filters.endDate);
      paramCount++;
    }

    query += ` GROUP BY t.transaction_type, c.code ORDER BY total_amount DESC`;

    const result = await database.query(query, values);
    return result.rows;
  }
}

module.exports = Transaction;
