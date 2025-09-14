const { database, logger } = require('../../shared');
const NotificationService = require('./NotificationService');

class SpendingAlertService {
  static serviceLogger = logger.createLogger('spending-alert-service');

  // Check spending limits for all users
  static async checkAllSpendingLimits() {
    try {
      this.serviceLogger.info('Starting spending limit check for all users');
      
      const users = await this.getAllActiveUsers();
      
      for (const user of users) {
        await this.checkUserSpendingLimits(user.id);
      }
      
      this.serviceLogger.info(`Completed spending limit check for ${users.length} users`);
    } catch (error) {
      this.serviceLogger.error('Error in checkAllSpendingLimits:', error);
    }
  }

  // Check spending limits for a specific user
  static async checkUserSpendingLimits(userId) {
    try {
      const cards = await this.getUserCards(userId);
      
      for (const card of cards) {
        await this.checkDailySpendingLimit(card);
        await this.checkMonthlySpendingLimit(card);
      }
    } catch (error) {
      this.serviceLogger.error(`Error checking spending limits for user ${userId}:`, error);
    }
  }

  // Check daily spending limit
  static async checkDailySpendingLimit(card) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const spending = await this.getDailySpending(card.id, today);
      const limit = parseFloat(card.daily_limit);
      
      if (limit <= 0) return; // No limit set
      
      const percentage = (spending / limit) * 100;
      
      // Check for 50%, 90%, and 100% thresholds
      await this.checkSpendingThreshold(card, spending, limit, percentage, 'daily');
      
    } catch (error) {
      this.serviceLogger.error(`Error checking daily spending for card ${card.id}:`, error);
    }
  }

  // Check monthly spending limit
  static async checkMonthlySpendingLimit(card) {
    try {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const spending = await this.getMonthlySpending(card.id, monthStart);
      const limit = parseFloat(card.monthly_limit);
      
      if (limit <= 0) return; // No limit set
      
      const percentage = (spending / limit) * 100;
      
      // Check for 50%, 90%, and 100% thresholds
      await this.checkSpendingThreshold(card, spending, limit, percentage, 'monthly');
      
    } catch (error) {
      this.serviceLogger.error(`Error checking monthly spending for card ${card.id}:`, error);
    }
  }

  // Check spending threshold and send alerts
  static async checkSpendingThreshold(card, spending, limit, percentage, period) {
    const thresholds = [
      { percent: 50, type: '50_percent' },
      { percent: 90, type: '90_percent' },
      { percent: 100, type: '100_percent' }
    ];

    for (const threshold of thresholds) {
      if (percentage >= threshold.percent) {
        const referenceId = `${card.id}_${period}_${new Date().toISOString().split('T')[0]}`;
        
        // Check if alert was already sent
        const alreadySent = await this.checkAlertSent(
          card.user_id, 
          'spending_limit', 
          threshold.type, 
          referenceId
        );
        
        if (!alreadySent) {
          await this.sendSpendingAlert(card, spending, limit, percentage, period, threshold.type);
          await this.trackSentAlert(card.user_id, card.id, 'spending_limit', threshold.type, referenceId);
        }
      }
    }
  }

  // Send spending alert
  static async sendSpendingAlert(card, spending, limit, percentage, period, thresholdType) {
    try {
      const user = await this.getUserById(card.user_id);
      
      const subject = `Spending Alert: ${percentage.toFixed(0)}% of ${period} limit reached`;
      const alertMessage = this.generateSpendingAlertMessage(card, spending, limit, percentage, period, thresholdType);
      
      // Send email notification
      await NotificationService.sendEmail({
        to: user.email,
        subject: subject,
        html: this.generateSpendingEmailTemplate(user, card, spending, limit, percentage, period, thresholdType)
      });

      // Create in-app alert
      await this.createInAppAlert({
        userId: user.id,
        title: subject,
        message: alertMessage,
        type: 'spending_limit',
        priority: thresholdType === '100_percent' ? 'critical' : thresholdType === '90_percent' ? 'high' : 'medium',
        data: {
          cardId: card.id,
          spending: spending,
          limit: limit,
          percentage: percentage,
          period: period,
          thresholdType: thresholdType
        }
      });

      this.serviceLogger.info(`Spending alert sent to user ${user.id} for ${thresholdType} threshold`);
    } catch (error) {
      this.serviceLogger.error('Error sending spending alert:', error);
    }
  }

  // Generate spending alert message
  static generateSpendingAlertMessage(card, spending, limit, percentage, period, thresholdType) {
    const cardNumber = `****${card.card_number.slice(-4)}`;
    
    let urgencyText = '';
    if (thresholdType === '100_percent') {
      urgencyText = 'You have reached your spending limit!';
    } else if (thresholdType === '90_percent') {
      urgencyText = 'You are approaching your spending limit.';
    } else {
      urgencyText = 'You have used half of your spending limit.';
    }
    
    return `${urgencyText} Card ${cardNumber} has spent $${spending.toFixed(2)} of your $${limit.toFixed(2)} ${period} limit (${percentage.toFixed(1)}%).`;
  }

  // Generate email template for spending alerts
  static generateSpendingEmailTemplate(user, card, spending, limit, percentage, period, thresholdType) {
    const cardNumber = `****${card.card_number.slice(-4)}`;
    const remainingAmount = limit - spending;
    
    let alertColor = '#28a745'; // Green for 50%
    let alertIcon = '⚠️';
    let urgencyTitle = 'Spending Notification';
    
    if (thresholdType === '90_percent') {
      alertColor = '#fd7e14'; // Orange for 90%
      alertIcon = '🚨';
      urgencyTitle = 'Spending Warning';
    } else if (thresholdType === '100_percent') {
      alertColor = '#dc3545'; // Red for 100%
      alertIcon = '🛑';
      urgencyTitle = 'Spending Limit Reached';
    }

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; background-color: #f8f9fa; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, ${alertColor} 0%, ${alertColor}dd 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .alert-box { background: ${alertColor}15; border-left: 4px solid ${alertColor}; padding: 20px; margin: 20px 0; border-radius: 5px; }
          .spending-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 12px; }
          .button { display: inline-block; background: ${alertColor}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          .progress-bar { background: #e9ecef; height: 20px; border-radius: 10px; overflow: hidden; margin: 10px 0; }
          .progress-fill { background: ${alertColor}; height: 100%; width: ${percentage}%; transition: width 0.3s ease; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${alertIcon} ${urgencyTitle}</h1>
            <p>Forex-CMS Spending Alert</p>
          </div>
          
          <div class="content">
            <h2>Hello ${user.first_name},</h2>
            
            <div class="alert-box">
              <strong>Your ${period} spending limit is ${percentage.toFixed(1)}% used</strong>
            </div>
            
            <div class="spending-details">
              <h3>Spending Details</h3>
              <p><strong>Card:</strong> ${card.bank_name} ****${card.card_number.slice(-4)}</p>
              <p><strong>Period:</strong> ${period.charAt(0).toUpperCase() + period.slice(1)}</p>
              <p><strong>Amount Spent:</strong> $${spending.toFixed(2)}</p>
              <p><strong>Spending Limit:</strong> $${limit.toFixed(2)}</p>
              <p><strong>Remaining:</strong> $${remainingAmount.toFixed(2)}</p>
              
              <div class="progress-bar">
                <div class="progress-fill"></div>
              </div>
              <small>${percentage.toFixed(1)}% of limit used</small>
            </div>
            
            ${thresholdType === '100_percent' ? 
              '<div class="alert-box"><strong>⚠️ Important:</strong> You have reached your spending limit. Further transactions may be declined.</div>' : 
              ''
            }
            
            <p>To manage your spending limits or view detailed transaction history, please log in to your Forex-CMS account.</p>
            
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" class="button">View Dashboard</a>
          </div>
          
          <div class="footer">
            <p>This is an automated alert from Forex-CMS. If you have questions, please contact our support team.</p>
            <p>© ${new Date().getFullYear()} Forex-CMS. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Database helper methods
  static async getAllActiveUsers() {
    const query = 'SELECT id, email, first_name, last_name FROM users WHERE is_active = true';
    const result = await database.query(query);
    return result.rows;
  }

  static async getUserById(userId) {
    const query = 'SELECT id, email, first_name, last_name FROM users WHERE id = $1';
    const result = await database.query(query, [userId]);
    return result.rows[0];
  }

  static async getUserCards(userId) {
    const query = `
      SELECT id, user_id, card_number, bank_name, daily_limit, monthly_limit, is_active
      FROM cards 
      WHERE user_id = $1 AND is_active = true
    `;
    const result = await database.query(query, [userId]);
    return result.rows;
  }

  static async getDailySpending(cardId, date) {
    const query = `
      SELECT COALESCE(SUM(amount), 0) as total_spending
      FROM transactions 
      WHERE account_id = $1 
        AND DATE(created_at) = $2 
        AND status = 'COMPLETED'
        AND type IN ('WITHDRAWAL', 'TRANSFER', 'EXCHANGE')
    `;
    const result = await database.query(query, [cardId, date]);
    return parseFloat(result.rows[0].total_spending) || 0;
  }

  static async getMonthlySpending(cardId, monthStart) {
    const query = `
      SELECT COALESCE(SUM(amount), 0) as total_spending
      FROM transactions 
      WHERE account_id = $1 
        AND created_at >= $2 
        AND created_at < $2::date + INTERVAL '1 month'
        AND status = 'COMPLETED'
        AND type IN ('WITHDRAWAL', 'TRANSFER', 'EXCHANGE')
    `;
    const result = await database.query(query, [cardId, monthStart]);
    return parseFloat(result.rows[0].total_spending) || 0;
  }

  static async checkAlertSent(userId, alertType, alertSubtype, referenceId) {
    const query = `
      SELECT id FROM alert_tracking 
      WHERE user_id = $1 AND alert_type = $2 AND alert_subtype = $3 AND reference_id = $4
    `;
    const result = await database.query(query, [userId, alertType, alertSubtype, referenceId]);
    return result.rows.length > 0;
  }

  static async trackSentAlert(userId, cardId, alertType, alertSubtype, referenceId) {
    const query = `
      INSERT INTO alert_tracking (user_id, card_id, alert_type, alert_subtype, reference_id)
      VALUES ($1, $2, $3, $4, $5)
    `;
    await database.query(query, [userId, cardId, alertType, alertSubtype, referenceId]);
  }

  static async createInAppAlert(alertData) {
    const AlertService = require('./AlertService');
    return await AlertService.createAlert(alertData);
  }
}

module.exports = SpendingAlertService;