const { database } = require('../../shared');

class Transaction {
  static async create(transactionData) {
    const {
      accountId, // This will be the card ID
      type,
      amount,
      currencyId,
      exchangeRate,
      convertedAmount,
      convertedCurrencyId,
      merchantName,
      description,
      referenceNumber
    } = transactionData;

    const query = `
      INSERT INTO transactions (
        account_id, type, amount, currency_id,
        exchange_rate, converted_amount, converted_currency_id,
        merchant_name, description, reference_number, status
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'COMPLETED'
      ) RETURNING *
    `;

    const values = [
      accountId, type, amount, currencyId,
      exchangeRate, convertedAmount, convertedCurrencyId,
      merchantName, description, referenceNumber
    ];

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT t.*, 
             c.code as currency_code, c.symbol as currency_symbol, c.name as currency_name,
             cc.code as converted_currency_code, cc.symbol as converted_currency_symbol,
             card.card_number, card.bank_name
      FROM transactions t
      LEFT JOIN currencies c ON t.currency_id = c.id
      LEFT JOIN currencies cc ON t.converted_currency_id = cc.id
      LEFT JOIN cards card ON t.account_id = card.id
      WHERE t.id = $1
    `;

    const result = await database.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByCardId(cardId, filters = {}) {
    let query = `
      SELECT t.*, 
             c.code as currency_code, c.symbol as currency_symbol, c.name as currency_name,
             cc.code as converted_currency_code, cc.symbol as converted_currency_symbol,
             card.card_number, card.bank_name
      FROM transactions t
      LEFT JOIN currencies c ON t.currency_id = c.id
      LEFT JOIN currencies cc ON t.converted_currency_id = cc.id
      LEFT JOIN cards card ON t.account_id = card.id
      WHERE t.account_id = $1
    `;

    const values = [cardId];
    let paramCount = 2;

    // Apply filters
    if (filters.type) {
      query += ` AND t.type = $${paramCount}`;
      values.push(filters.type);
      paramCount++;
    }

    if (filters.currencyId) {
      query += ` AND t.currency_id = $${paramCount}`;
      values.push(filters.currencyId);
      paramCount++;
    }

    if (filters.startDate) {
      query += ` AND t.created_at >= $${paramCount}`;
      values.push(filters.startDate);
      paramCount++;
    }

    if (filters.endDate) {
      query += ` AND t.created_at <= $${paramCount}`;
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

    query += ` ORDER BY t.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await database.query(query, values);

    // Get total count for pagination
    let countQuery = `SELECT COUNT(*) FROM transactions WHERE account_id = $1`;
    const countValues = [cardId];
    let countParamCount = 2;

    if (filters.type) {
      countQuery += ` AND type = $${countParamCount}`;
      countValues.push(filters.type);
      countParamCount++;
    }

    if (filters.currencyId) {
      countQuery += ` AND currency_id = $${countParamCount}`;
      countValues.push(filters.currencyId);
      countParamCount++;
    }

    if (filters.startDate) {
      countQuery += ` AND created_at >= $${countParamCount}`;
      countValues.push(filters.startDate);
      countParamCount++;
    }

    if (filters.endDate) {
      countQuery += ` AND created_at <= $${countParamCount}`;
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
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    // Build dynamic update query
    Object.keys(updateData).forEach(key => {
      if (['status', 'description', 'merchant_name'].includes(key)) {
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
    const query = `DELETE FROM transactions WHERE id = $1 RETURNING *`;
    const result = await database.query(query, [id]);
    return result.rows[0];
  }

  static async findByUserId(userId, filters = {}) {
    let query = `
      SELECT t.*, 
             c.code as currency_code, c.symbol as currency_symbol, c.name as currency_name,
             cc.code as converted_currency_code, cc.symbol as converted_currency_symbol,
             card.card_number, card.bank_name, card.id as card_id
      FROM transactions t
      LEFT JOIN currencies c ON t.currency_id = c.id
      LEFT JOIN currencies cc ON t.converted_currency_id = cc.id
      JOIN cards card ON t.account_id = card.id
      WHERE card.user_id = $1 AND card.is_active = true
    `;

    const values = [userId];
    let paramCount = 2;

    // Apply filters
    if (filters.type) {
      query += ` AND t.type = $${paramCount}`;
      values.push(filters.type);
      paramCount++;
    }

    if (filters.currencyId) {
      query += ` AND t.currency_id = $${paramCount}`;
      values.push(filters.currencyId);
      paramCount++;
    }

    if (filters.cardId) {
      query += ` AND t.account_id = $${paramCount}`;
      values.push(filters.cardId);
      paramCount++;
    }

    if (filters.startDate) {
      query += ` AND t.created_at >= $${paramCount}`;
      values.push(filters.startDate);
      paramCount++;
    }

    if (filters.endDate) {
      query += ` AND t.created_at <= $${paramCount}`;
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

    query += ` ORDER BY t.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await database.query(query, values);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) 
      FROM transactions t
      JOIN cards card ON t.account_id = card.id
      WHERE card.user_id = $1 AND card.is_active = true
    `;
    const countValues = [userId];
    let countParamCount = 2;

    if (filters.type) {
      countQuery += ` AND t.type = $${countParamCount}`;
      countValues.push(filters.type);
      countParamCount++;
    }

    if (filters.currencyId) {
      countQuery += ` AND t.currency_id = $${countParamCount}`;
      countValues.push(filters.currencyId);
      countParamCount++;
    }

    if (filters.cardId) {
      countQuery += ` AND t.account_id = $${countParamCount}`;
      countValues.push(filters.cardId);
      countParamCount++;
    }

    if (filters.startDate) {
      countQuery += ` AND t.created_at >= $${countParamCount}`;
      countValues.push(filters.startDate);
      countParamCount++;
    }

    if (filters.endDate) {
      countQuery += ` AND t.created_at <= $${countParamCount}`;
      countValues.push(filters.endDate);
      countParamCount++;
    }

    if (filters.status) {
      countQuery += ` AND t.status = $${countParamCount}`;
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
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  static async getTransactionSummary(cardId, filters = {}) {
    let query = `
      SELECT 
        t.type,
        c.code as currency_code,
        c.symbol as currency_symbol,
        COUNT(*) as transaction_count,
        SUM(t.amount) as total_amount,
        AVG(t.amount) as average_amount,
        MAX(t.created_at) as last_transaction_date
      FROM transactions t
      JOIN currencies c ON t.currency_id = c.id
      WHERE t.account_id = $1
    `;

    const values = [cardId];
    let paramCount = 2;

    if (filters.startDate) {
      query += ` AND t.created_at >= $${paramCount}`;
      values.push(filters.startDate);
      paramCount++;
    }

    if (filters.endDate) {
      query += ` AND t.created_at <= $${paramCount}`;
      values.push(filters.endDate);
      paramCount++;
    }

    query += ` GROUP BY t.type, c.code, c.symbol ORDER BY total_amount DESC`;

    const result = await database.query(query, values);
    return result.rows;
  }
}

module.exports = Transaction;
