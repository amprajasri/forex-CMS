const { database } = require('../../shared');

class ForexCard {
  static async create(cardData) {
    const { userId, cardNumber, cardType, bankName, issueDate, expiryDate } = cardData;

    const query = `
      INSERT INTO forex_cards (user_id, card_number, card_type, bank_name, issue_date, expiry_date)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const values = [userId, cardNumber, cardType, bankName, issueDate, expiryDate];
    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT fc.*, 
             COUNT(t.id) as transaction_count,
             MAX(t.transaction_date) as last_transaction_date
      FROM forex_cards fc
      LEFT JOIN transactions t ON fc.id = t.card_id
      WHERE fc.id = $1 AND fc.is_active = true
      GROUP BY fc.id
    `;

    const result = await database.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByUserId(userId) {
    const query = `
      SELECT fc.*, 
             COUNT(t.id) as transaction_count,
             MAX(t.transaction_date) as last_transaction_date
      FROM forex_cards fc
      LEFT JOIN transactions t ON fc.id = t.card_id
      WHERE fc.user_id = $1 AND fc.is_active = true
      GROUP BY fc.id
      ORDER BY fc.created_at DESC
    `;

    const result = await database.query(query, [userId]);
    return result.rows;
  }

  static async findByCardNumber(cardNumber) {
    const query = `SELECT * FROM forex_cards WHERE card_number = $1 AND is_active = true`;
    const result = await database.query(query, [cardNumber]);
    return result.rows[0] || null;
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    // Build dynamic update query
    Object.keys(updateData).forEach(key => {
      if (['card_type', 'bank_name', 'expiry_date'].includes(key)) {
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
      UPDATE forex_cards 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await database.query(query, values);
    return result.rows[0];
  }

  static async deactivate(id) {
    const query = `
      UPDATE forex_cards 
      SET is_active = false, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `;

    const result = await database.query(query, [id]);
    return result.rows[0];
  }

  static async getCardBalances(cardId) {
    const query = `
      SELECT cb.*, c.code as currency_code, c.name as currency_name, c.symbol as currency_symbol
      FROM card_balances cb
      JOIN currencies c ON cb.currency_id = c.id
      WHERE cb.card_id = $1
      ORDER BY cb.balance DESC
    `;

    const result = await database.query(query, [cardId]);
    return result.rows;
  }

  static async updateBalance(cardId, currencyId, amount, operation = 'ADD') {
    return database.transaction(async (client) => {
      // Get current balance
      const balanceQuery = `
        SELECT balance FROM card_balances 
        WHERE card_id = $1 AND currency_id = $2
      `;
      const balanceResult = await client.query(balanceQuery, [cardId, currencyId]);

      let newBalance;
      if (balanceResult.rows.length === 0) {
        // Create new balance entry
        newBalance = operation === 'ADD' ? amount : -amount;
        const insertQuery = `
          INSERT INTO card_balances (card_id, currency_id, balance)
          VALUES ($1, $2, $3)
          RETURNING *
        `;
        const result = await client.query(insertQuery, [cardId, currencyId, newBalance]);
        return result.rows[0];
      } else {
        // Update existing balance
        const currentBalance = parseFloat(balanceResult.rows[0].balance);
        newBalance = operation === 'ADD' ? currentBalance + amount : currentBalance - amount;

        const updateQuery = `
          UPDATE card_balances 
          SET balance = $1, last_updated = CURRENT_TIMESTAMP
          WHERE card_id = $2 AND currency_id = $3
          RETURNING *
        `;
        const result = await client.query(updateQuery, [newBalance, cardId, currencyId]);
        return result.rows[0];
      }
    });
  }
}

module.exports = ForexCard;
