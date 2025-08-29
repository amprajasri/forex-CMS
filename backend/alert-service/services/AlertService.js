const { database, logger } = require('../../shared');

class AlertService {
  static io = null;
  static serviceLogger = logger.createLogger('alert-service');

  static initialize(socketIo) {
    this.io = socketIo;
    this.serviceLogger.info('AlertService initialized with Socket.IO');
  }

  // Create and send alert
  static async createAlert({ userId, title, message, type, priority = 'medium', data = {} }) {
    try {
      // Save alert to database
      const query = `
        INSERT INTO alerts (user_id, title, message, type, priority, data)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `;

      const result = await database.query(query, [
        userId,
        title,
        message,
        type,
        priority,
        JSON.stringify(data)
      ]);

      const alert = result.rows[0];

      // Send real-time notification via WebSocket
      if (this.io) {
        this.io.to(`user-${userId}`).emit('new-alert', {
          id: alert.id,
          title: alert.title,
          message: alert.message,
          type: alert.type,
          priority: alert.priority,
          created_at: alert.created_at
        });
      }

      this.servicethis.serviceLogger.info(`Alert created for user ${userId}: ${title}`);
      return alert;
    } catch (error) {
      this.servicethis.serviceLogger.error('Error creating alert:', error);
      throw error;
    }
  }

  // Check transaction-based alerts
  static async checkTransactionAlerts(transaction) {
    try {
      const { user_id, amount, currency, transaction_type } = transaction;

      // Get active alert rules for the user
      const rulesQuery = `
        SELECT * FROM alert_rules 
        WHERE user_id = $1 AND is_active = true
      `;
      const rulesResult = await database.query(rulesQuery, [user_id]);

      for (const rule of rulesResult.rows) {
        const conditions = JSON.parse(rule.conditions);
        const actions = JSON.parse(rule.actions);

        // Check if transaction meets alert conditions
        if (await this.evaluateConditions(conditions, transaction)) {
          await this.executeActions(actions, user_id, transaction, rule);
        }
      }
    } catch (error) {
      this.serviceLogger.error('Error checking transaction alerts:', error);
    }
  }

  // Check balance-based alerts
  static async checkBalanceAlerts(userId, cardId, newBalance, currency) {
    try {
      // Get active alert rules for the user
      const rulesQuery = `
        SELECT * FROM alert_rules 
        WHERE user_id = $1 AND is_active = true AND type = 'balance'
      `;
      const rulesResult = await database.query(rulesQuery, [userId]);

      for (const rule of rulesResult.rows) {
        const conditions = JSON.parse(rule.conditions);
        const actions = JSON.parse(rule.actions);

        // Check low balance condition
        if (conditions.low_balance && newBalance <= conditions.low_balance_threshold) {
          await this.createAlert({
            userId,
            title: 'Low Balance Alert',
            message: `Your ${currency} card balance is low: ${newBalance}`,
            type: 'balance',
            priority: 'high',
            data: { cardId, balance: newBalance, currency }
          });
        }

        // Check zero balance condition
        if (conditions.zero_balance && newBalance <= 0) {
          await this.createAlert({
            userId,
            title: 'Zero Balance Alert',
            message: `Your ${currency} card has zero balance`,
            type: 'balance',
            priority: 'critical',
            data: { cardId, balance: newBalance, currency }
          });
        }
      }
    } catch (error) {
      this.serviceLogger.error('Error checking balance alerts:', error);
    }
  }

  // Check fraud alerts
  static async checkFraudAlerts(transaction) {
    try {
      const { user_id, amount, merchant_name, location } = transaction;

      // Check for unusual spending patterns
      const recentTransactionsQuery = `
        SELECT COUNT(*), AVG(amount) as avg_amount
        FROM transactions 
        WHERE user_id = $1 
          AND created_at >= NOW() - INTERVAL '24 hours'
      `;
      const recentResult = await database.query(recentTransactionsQuery, [user_id]);
      const { count, avg_amount } = recentResult.rows[0];

      // Large transaction alert
      if (amount > avg_amount * 3 && amount > 1000) {
        await this.createAlert({
          userId: user_id,
          title: 'Large Transaction Alert',
          message: `Unusually large transaction detected: ${amount}`,
          type: 'fraud',
          priority: 'high',
          data: { 
            amount, 
            merchant_name, 
            avg_amount: parseFloat(avg_amount)
          }
        });
      }

      // Multiple transactions alert
      if (count > 10) {
        await this.createAlert({
          userId: user_id,
          title: 'Multiple Transactions Alert',
          message: `${count} transactions in the last 24 hours`,
          type: 'fraud',
          priority: 'medium',
          data: { transaction_count: count }
        });
      }

      // Location-based alert (if location data is available)
      if (location) {
        await this.checkLocationBasedAlerts(user_id, location, transaction);
      }
    } catch (error) {
      this.serviceLogger.error('Error checking fraud alerts:', error);
    }
  }

  // Check exchange rate alerts
  static async checkExchangeRateAlerts(currency, newRate) {
    try {
      // Get users with exchange rate alerts for this currency
      const usersQuery = `
        SELECT DISTINCT user_id, conditions, actions
        FROM alert_rules 
        WHERE type = 'exchange_rate' 
          AND is_active = true
          AND conditions::text LIKE '%${currency}%'
      `;
      const usersResult = await database.query(usersQuery);

      for (const user of usersResult.rows) {
        const conditions = JSON.parse(user.conditions);
        
        if (conditions.currency === currency) {
          // Check rate threshold alerts
          if (conditions.rate_above && newRate >= conditions.rate_above) {
            await this.createAlert({
              userId: user.user_id,
              title: 'Exchange Rate Alert',
              message: `${currency} rate reached ${newRate} (above ${conditions.rate_above})`,
              type: 'exchange_rate',
              priority: 'medium',
              data: { currency, rate: newRate, threshold: conditions.rate_above }
            });
          }

          if (conditions.rate_below && newRate <= conditions.rate_below) {
            await this.createAlert({
              userId: user.user_id,
              title: 'Exchange Rate Alert',
              message: `${currency} rate dropped to ${newRate} (below ${conditions.rate_below})`,
              type: 'exchange_rate',
              priority: 'medium',
              data: { currency, rate: newRate, threshold: conditions.rate_below }
            });
          }
        }
      }
    } catch (error) {
      this.serviceLogger.error('Error checking exchange rate alerts:', error);
    }
  }

  // Evaluate alert conditions
  static async evaluateConditions(conditions, transaction) {
    try {
      // Amount-based conditions
      if (conditions.amount_above && transaction.amount <= conditions.amount_above) {
        return false;
      }
      if (conditions.amount_below && transaction.amount >= conditions.amount_below) {
        return false;
      }

      // Currency-based conditions
      if (conditions.currency && conditions.currency !== transaction.currency) {
        return false;
      }

      // Transaction type conditions
      if (conditions.transaction_type && conditions.transaction_type !== transaction.transaction_type) {
        return false;
      }

      // Merchant-based conditions
      if (conditions.merchant_pattern) {
        const regex = new RegExp(conditions.merchant_pattern, 'i');
        if (!regex.test(transaction.merchant_name || '')) {
          return false;
        }
      }

      return true;
    } catch (error) {
      this.serviceLogger.error('Error evaluating conditions:', error);
      return false;
    }
  }

  // Execute alert actions
  static async executeActions(actions, userId, transaction, rule) {
    try {
      for (const action of actions) {
        switch (action.type) {
          case 'notification':
            await this.createAlert({
              userId,
              title: action.title || 'Transaction Alert',
              message: action.message || `Transaction alert triggered: ${transaction.amount} ${transaction.currency}`,
              type: 'transaction',
              priority: action.priority || 'medium',
              data: { transaction, rule: rule.name }
            });
            break;

          case 'email':
            // TODO: Implement email notification
            this.serviceLogger.info(`Email notification would be sent for rule: ${rule.name}`);
            break;

          case 'sms':
            // TODO: Implement SMS notification
            this.serviceLogger.info(`SMS notification would be sent for rule: ${rule.name}`);
            break;

          default:
            this.serviceLogger.warn(`Unknown action type: ${action.type}`);
        }
      }
    } catch (error) {
      this.serviceLogger.error('Error executing actions:', error);
    }
  }

  // Check location-based alerts
  static async checkLocationBasedAlerts(userId, location, transaction) {
    try {
      // Get user's usual locations from recent transactions
      const locationsQuery = `
        SELECT DISTINCT location
        FROM transactions 
        WHERE user_id = $1 
          AND location IS NOT NULL
          AND created_at >= NOW() - INTERVAL '30 days'
      `;
      const locationsResult = await database.query(locationsQuery, [userId]);
      const usualLocations = locationsResult.rows.map(row => row.location);

      // Check if current location is unusual
      if (!usualLocations.includes(location)) {
        await this.createAlert({
          userId,
          title: 'Unusual Location Alert',
          message: `Transaction from new location: ${location}`,
          type: 'location',
          priority: 'medium',
          data: { location, transaction }
        });
      }
    } catch (error) {
      this.serviceLogger.error('Error checking location alerts:', error);
    }
  }

  // Get unread alert count
  static async getUnreadCount(userId) {
    try {
      const query = `
        SELECT COUNT(*) as unread_count
        FROM alerts
        WHERE user_id = $1 AND is_read = false
      `;
      const result = await database.query(query, [userId]);
      return parseInt(result.rows[0].unread_count);
    } catch (error) {
      this.serviceLogger.error('Error getting unread count:', error);
      return 0;
    }
  }

  // Cleanup old alerts
  static async cleanupOldAlerts() {
    try {
      const query = `
        DELETE FROM alerts 
        WHERE created_at < NOW() - INTERVAL '90 days'
      `;
      const result = await database.query(query);
      this.serviceLogger.info(`Cleaned up ${result.rowCount} old alerts`);
    } catch (error) {
      this.serviceLogger.error('Error cleaning up old alerts:', error);
    }
  }
}

module.exports = AlertService;
