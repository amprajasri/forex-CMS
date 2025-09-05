const { logger } = require('../../shared');
const db = require('../../shared/database');

const serviceLogger = logger.createLogger('transaction-service');

class ForexCard {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.card_number = data.card_number;
    this.card_type = data.card_type;
    this.bank_name = data.bank_name;
    this.expiry_date = data.expiry_date;
    this.cvv_hash = data.cvv_hash;
    this.is_active = data.is_active;
    this.is_blocked = data.is_blocked;
    this.daily_limit = data.daily_limit;
    this.monthly_limit = data.monthly_limit;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    // Additional fields from joined queries
    this.balances = data.balances;
    this.transaction_count = parseInt(data.transaction_count) || 0;
  }

  // Find all cards by user ID with their balances
  static async findByUserId(userId) {
    try {
      const query = `
        SELECT 
          c.*,
          COALESCE(
            json_agg(
              json_build_object(
                'currency_id', cb.currency_id,
                'currency_code', curr.code,
                'currency_name', curr.name,
                'currency_symbol', curr.symbol,
                'available_balance', cb.available_balance,
                'blocked_balance', cb.blocked_balance
              )
            ) FILTER (WHERE cb.id IS NOT NULL), 
            '[]'
          ) as balances,
          COALESCE(transaction_counts.count, 0) as transaction_count
        FROM cards c
        LEFT JOIN card_balances cb ON c.id = cb.card_id
        LEFT JOIN currencies curr ON cb.currency_id = curr.id
        LEFT JOIN (
          SELECT card_id, COUNT(*) as count
          FROM transactions
          GROUP BY card_id
        ) transaction_counts ON c.id = transaction_counts.card_id
        WHERE c.user_id = $1 AND c.is_active = true
        GROUP BY c.id, transaction_counts.count
        ORDER BY c.created_at DESC
      `;
      
      const result = await db.pool.query(query, [userId]);
      return result.rows.map(row => new ForexCard(row));
    } catch (error) {
      serviceLogger.error('Error finding cards by user ID', { error: error.message, userId });
      throw error;
    }
  }

  // Find card by card number
  static async findByCardNumber(cardNumber) {
    try {
      const query = `
        SELECT c.*, 
               COALESCE(
                 json_agg(
                   json_build_object(
                     'currency_id', cb.currency_id,
                     'currency_code', curr.code,
                     'currency_name', curr.name,
                     'currency_symbol', curr.symbol,
                     'available_balance', cb.available_balance,
                     'blocked_balance', cb.blocked_balance
                   )
                 ) FILTER (WHERE cb.id IS NOT NULL), 
                 '[]'
               ) as balances
        FROM cards c
        LEFT JOIN card_balances cb ON c.id = cb.card_id
        LEFT JOIN currencies curr ON cb.currency_id = curr.id
        WHERE c.card_number = $1
        GROUP BY c.id
      `;
      
      const result = await db.pool.query(query, [cardNumber]);
      return result.rows.length > 0 ? new ForexCard(result.rows[0]) : null;
    } catch (error) {
      serviceLogger.error('Error finding card by card number', { error: error.message, cardNumber });
      throw error;
    }
  }

  // Find card by ID
  static async findById(cardId) {
    try {
      const query = `
        SELECT c.*, 
               COALESCE(
                 json_agg(
                   json_build_object(
                     'currency_id', cb.currency_id,
                     'currency_code', curr.code,
                     'currency_name', curr.name,
                     'currency_symbol', curr.symbol,
                     'available_balance', cb.available_balance,
                     'blocked_balance', cb.blocked_balance
                   )
                 ) FILTER (WHERE cb.id IS NOT NULL), 
                 '[]'
               ) as balances
        FROM cards c
        LEFT JOIN card_balances cb ON c.id = cb.card_id
        LEFT JOIN currencies curr ON cb.currency_id = curr.id
        WHERE c.id = $1
        GROUP BY c.id
      `;
      
      const result = await db.pool.query(query, [cardId]);
      return result.rows.length > 0 ? new ForexCard(result.rows[0]) : null;
    } catch (error) {
      serviceLogger.error('Error finding card by ID', { error: error.message, cardId });
      throw error;
    }
  }

  // Create a new card
  static async create(cardData) {
    try {
      const {
        userId,
        cardNumber,
        cardType = 'FOREX',
        bankName,
        expiryDate,
        dailyLimit = 10000.00,
        monthlyLimit = 100000.00,
        defaultCurrency
      } = cardData;

      const query = `
        INSERT INTO cards (
          user_id, card_number, card_type, bank_name, 
          expiry_date, daily_limit, monthly_limit
        ) 
        VALUES ($1, $2, $3, $4, $5, $6, $7) 
        RETURNING *
      `;
      
      const values = [
        userId, cardNumber, cardType, bankName, 
        expiryDate, dailyLimit, monthlyLimit
      ];
      
      const result = await db.pool.query(query, values);
      const newCard = new ForexCard(result.rows[0]);

      // If default currency is provided, add it to the card
      if (defaultCurrency) {
        await newCard.addCurrency(defaultCurrency, 0);
      }

      serviceLogger.info('Card created successfully', { 
        cardId: newCard.id, 
        userId: newCard.user_id,
        cardNumber: cardNumber.slice(-4) 
      });

      return newCard;
    } catch (error) {
      serviceLogger.error('Error creating card', { error: error.message, cardData });
      throw error;
    }
  }

  // Update card
  async update(updateData) {
    try {
      const {
        cardType,
        bankName,
        expiryDate,
        dailyLimit,
        monthlyLimit,
        isBlocked
      } = updateData;

      const query = `
        UPDATE cards 
        SET 
          card_type = COALESCE($1, card_type),
          bank_name = COALESCE($2, bank_name),
          expiry_date = COALESCE($3, expiry_date),
          daily_limit = COALESCE($4, daily_limit),
          monthly_limit = COALESCE($5, monthly_limit),
          is_blocked = COALESCE($6, is_blocked),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $7
        RETURNING *
      `;
      
      const values = [
        cardType, bankName, expiryDate, 
        dailyLimit, monthlyLimit, isBlocked, this.id
      ];
      
      const result = await db.pool.query(query, values);
      
      if (result.rows.length > 0) {
        Object.assign(this, result.rows[0]);
        serviceLogger.info('Card updated successfully', { cardId: this.id });
      }
      
      return this;
    } catch (error) {
      serviceLogger.error('Error updating card', { error: error.message, cardId: this.id });
      throw error;
    }
  }

  // Deactivate card (soft delete)
  async deactivate() {
    try {
      const query = `
        UPDATE cards 
        SET is_active = false, updated_at = CURRENT_TIMESTAMP 
        WHERE id = $1
        RETURNING *
      `;
      
      const result = await db.pool.query(query, [this.id]);
      
      if (result.rows.length > 0) {
        this.is_active = false;
        serviceLogger.info('Card deactivated successfully', { cardId: this.id });
      }
      
      return this;
    } catch (error) {
      serviceLogger.error('Error deactivating card', { error: error.message, cardId: this.id });
      throw error;
    }
  }

  // Add currency to card
  async addCurrency(currencyCode, initialBalance = 0) {
    try {
      // First, get the currency ID
      const currencyQuery = 'SELECT id FROM currencies WHERE code = $1';
      const currencyResult = await db.pool.query(currencyQuery, [currencyCode]);
      
      if (currencyResult.rows.length === 0) {
        throw new Error(`Currency ${currencyCode} not found`);
      }
      
      const currencyId = currencyResult.rows[0].id;

      // Check if this currency already exists for this card
      const existingQuery = 'SELECT id FROM card_balances WHERE card_id = $1 AND currency_id = $2';
      const existingResult = await db.pool.query(existingQuery, [this.id, currencyId]);
      
      if (existingResult.rows.length > 0) {
        throw new Error(`Currency ${currencyCode} already exists for this card`);
      }

      // Add the currency balance
      const query = `
        INSERT INTO card_balances (card_id, currency_id, available_balance)
        VALUES ($1, $2, $3)
        RETURNING *
      `;
      
      const result = await db.pool.query(query, [this.id, currencyId, initialBalance]);
      
      serviceLogger.info('Currency added to card', { 
        cardId: this.id, 
        currencyCode, 
        initialBalance 
      });
      
      return result.rows[0];
    } catch (error) {
      serviceLogger.error('Error adding currency to card', { 
        error: error.message, 
        cardId: this.id, 
        currencyCode 
      });
      throw error;
    }
  }

  // Get card balances
  async getBalances() {
    try {
      const query = `
        SELECT 
          cb.*,
          curr.code as currency_code,
          curr.name as currency_name,
          curr.symbol as currency_symbol
        FROM card_balances cb
        JOIN currencies curr ON cb.currency_id = curr.id
        WHERE cb.card_id = $1
        ORDER BY curr.code ASC
      `;
      
      const result = await db.pool.query(query, [this.id]);
      return result.rows;
    } catch (error) {
      serviceLogger.error('Error getting card balances', { error: error.message, cardId: this.id });
      throw error;
    }
  }

  // Update balance
  async updateBalance(currencyId, amount, operation = 'ADD') {
    try {
      let query;
      let values;

      if (operation === 'ADD') {
        query = `
          UPDATE card_balances 
          SET 
            available_balance = available_balance + $1,
            last_transaction_date = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
          WHERE card_id = $2 AND currency_id = $3
          RETURNING *
        `;
        values = [amount, this.id, currencyId];
      } else if (operation === 'SUBTRACT') {
        query = `
          UPDATE card_balances 
          SET 
            available_balance = GREATEST(available_balance - $1, 0),
            last_transaction_date = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
          WHERE card_id = $2 AND currency_id = $3
          RETURNING *
        `;
        values = [amount, this.id, currencyId];
      } else {
        throw new Error('Invalid operation. Use ADD or SUBTRACT');
      }

      const result = await db.pool.query(query, values);
      
      if (result.rows.length === 0) {
        throw new Error('Card balance not found for the specified currency');
      }

      serviceLogger.info('Card balance updated', { 
        cardId: this.id, 
        currencyId, 
        amount, 
        operation 
      });
      
      return result.rows[0];
    } catch (error) {
      serviceLogger.error('Error updating balance', { 
        error: error.message, 
        cardId: this.id, 
        currencyId, 
        amount, 
        operation 
      });
      throw error;
    }
  }
}

module.exports = ForexCard;
