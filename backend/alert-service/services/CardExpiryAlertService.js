const { database, logger } = require('../../shared');
const NotificationService = require('./NotificationService');

class CardExpiryAlertService {
  static serviceLogger = logger.createLogger('card-expiry-alert-service');

  // Check card expiries for all users
  static async checkAllCardExpiries() {
    try {
      this.serviceLogger.info('Starting card expiry check for all users');
      
      const users = await this.getAllActiveUsers();
      
      for (const user of users) {
        await this.checkUserCardExpiries(user.id);
      }
      
      this.serviceLogger.info(`Completed card expiry check for ${users.length} users`);
    } catch (error) {
      this.serviceLogger.error('Error in checkAllCardExpiries:', error);
    }
  }

  // Check card expiries for a specific user
  static async checkUserCardExpiries(userId) {
    try {
      const cards = await this.getUserCards(userId);
      
      for (const card of cards) {
        await this.checkCardExpiryAlerts(card);
      }
    } catch (error) {
      this.serviceLogger.error(`Error checking card expiries for user ${userId}:`, error);
    }
  }

  // Check card expiry alerts
  static async checkCardExpiryAlerts(card) {
    try {
      if (!card.expiry_date) {
        this.serviceLogger.warn(`Card ${card.id} has no expiry date set`);
        return;
      }

      const expiryDate = new Date(card.expiry_date);
      const today = new Date();
      const daysDifference = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

      // Define alert thresholds
      const thresholds = [
        { days: 30, type: '30_days', title: '30 Day Expiry Warning' },
        { days: 10, type: '10_days', title: '10 Day Expiry Warning' },
        { days: 1, type: '1_day', title: 'Card Expires Tomorrow' },
        { days: 0, type: 'expired', title: 'Card Expired Today' }
      ];

      for (const threshold of thresholds) {
        if (daysDifference <= threshold.days && daysDifference >= (threshold.days === 0 ? 0 : threshold.days - 1)) {
          const referenceId = `${card.id}_${threshold.type}`;
          
          // Check if alert was already sent
          const alreadySent = await this.checkAlertSent(
            card.user_id, 
            'card_expiry', 
            threshold.type, 
            referenceId
          );
          
          if (!alreadySent) {
            await this.sendCardExpiryAlert(card, daysDifference, threshold);
            await this.trackSentAlert(card.user_id, card.id, 'card_expiry', threshold.type, referenceId);
          }
        }
      }
    } catch (error) {
      this.serviceLogger.error(`Error checking expiry for card ${card.id}:`, error);
    }
  }

  // Send card expiry alert
  static async sendCardExpiryAlert(card, daysDifference, threshold) {
    try {
      const user = await this.getUserById(card.user_id);
      
      const subject = `${threshold.title} - Card ****${card.card_number.slice(-4)}`;
      const alertMessage = this.generateExpiryAlertMessage(card, daysDifference, threshold);
      
      // Send email notification
      await NotificationService.sendEmail({
        to: user.email,
        subject: subject,
        html: this.generateExpiryEmailTemplate(user, card, daysDifference, threshold)
      });

      // Create in-app alert
      await this.createInAppAlert({
        userId: user.id,
        title: subject,
        message: alertMessage,
        type: 'card_expiry',
        priority: threshold.type === 'expired' ? 'critical' : 
                 threshold.type === '1_day' ? 'high' : 
                 threshold.type === '10_days' ? 'medium' : 'low',
        data: {
          cardId: card.id,
          expiryDate: card.expiry_date,
          daysRemaining: daysDifference,
          thresholdType: threshold.type
        }
      });

      this.serviceLogger.info(`Card expiry alert sent to user ${user.id} for ${threshold.type} threshold`);
    } catch (error) {
      this.serviceLogger.error('Error sending card expiry alert:', error);
    }
  }

  // Generate expiry alert message
  static generateExpiryAlertMessage(card, daysDifference, threshold) {
    const cardNumber = `****${card.card_number.slice(-4)}`;
    const bankName = card.bank_name;
    const expiryDate = new Date(card.expiry_date).toLocaleDateString();
    
    if (threshold.type === 'expired') {
      return `Your ${bankName} card ${cardNumber} expired today (${expiryDate}). Please contact your bank for a replacement card.`;
    } else if (threshold.type === '1_day') {
      return `Your ${bankName} card ${cardNumber} expires tomorrow (${expiryDate}). Please ensure you have a replacement card ready.`;
    } else {
      return `Your ${bankName} card ${cardNumber} will expire in ${daysDifference} days (${expiryDate}). Consider requesting a replacement card soon.`;
    }
  }

  // Generate email template for card expiry alerts
  static generateExpiryEmailTemplate(user, card, daysDifference, threshold) {
    const cardNumber = `****${card.card_number.slice(-4)}`;
    const expiryDate = new Date(card.expiry_date).toLocaleDateString();
    
    let alertColor = '#28a745'; // Green for 30 days
    let alertIcon = '📅';
    let urgencyClass = 'info';
    
    if (threshold.type === '10_days') {
      alertColor = '#fd7e14'; // Orange for 10 days
      alertIcon = '⚠️';
      urgencyClass = 'warning';
    } else if (threshold.type === '1_day') {
      alertColor = '#dc3545'; // Red for 1 day
      alertIcon = '🚨';
      urgencyClass = 'urgent';
    } else if (threshold.type === 'expired') {
      alertColor = '#6f42c1'; // Purple for expired
      alertIcon = '🛑';
      urgencyClass = 'critical';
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
          .card-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 12px; }
          .button { display: inline-block; background: ${alertColor}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          .expiry-countdown { text-align: center; padding: 20px; background: ${alertColor}10; border-radius: 10px; margin: 20px 0; }
          .days-remaining { font-size: 36px; font-weight: bold; color: ${alertColor}; margin: 10px 0; }
          .card-visual { background: linear-gradient(135deg, #2c3e50 0%, #4a6484 100%); color: white; padding: 20px; border-radius: 12px; margin: 20px 0; }
          .urgent { animation: pulse 2s infinite; }
          @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.7; } 100% { opacity: 1; } }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${alertIcon} Card Expiry ${threshold.type === 'expired' ? 'Notice' : 'Warning'}</h1>
            <p>Forex-CMS Card Management</p>
          </div>
          
          <div class="content">
            <h2>Hello ${user.first_name},</h2>
            
            <div class="alert-box ${urgencyClass}">
              <strong>
                ${threshold.type === 'expired' ? 
                  'Your card has expired!' : 
                  `Your card expires ${threshold.type === '1_day' ? 'tomorrow' : `in ${daysDifference} days`}!`
                }
              </strong>
            </div>
            
            <div class="card-visual">
              <h3>Card Information</h3>
              <p><strong>Bank:</strong> ${card.bank_name}</p>
              <p><strong>Card Number:</strong> ${cardNumber}</p>
              <p><strong>Expiry Date:</strong> ${expiryDate}</p>
            </div>
            
            ${threshold.type !== 'expired' ? `
              <div class="expiry-countdown">
                <div class="days-remaining">${daysDifference}</div>
                <p>${daysDifference === 1 ? 'Day' : 'Days'} Remaining</p>
              </div>
            ` : ''}
            
            <div class="card-details">
              <h3>What You Need to Do:</h3>
              ${threshold.type === 'expired' ? `
                <ul>
                  <li>🏦 Contact ${card.bank_name} immediately to request a replacement card</li>
                  <li>🚫 This card can no longer be used for transactions</li>
                  <li>📱 Consider using alternative payment methods until your new card arrives</li>
                  <li>🔄 Update your card information in Forex-CMS once you receive the new card</li>
                </ul>
              ` : `
                <ul>
                  <li>🏦 Contact ${card.bank_name} to request a replacement card if you haven't already</li>
                  <li>📅 Ensure your new card arrives before the current one expires</li>
                  <li>🔄 Update your card information in Forex-CMS when you receive the new card</li>
                  <li>💡 Set up automatic card renewal if available with your bank</li>
                </ul>
              `}
            </div>
            
            ${threshold.type === '1_day' || threshold.type === 'expired' ? `
              <div class="alert-box">
                <strong>⚠️ Important:</strong> Plan ahead for your transactions and consider having a backup payment method ready.
              </div>
            ` : ''}
            
            <p>To manage your cards or update your information, please log in to your Forex-CMS account.</p>
            
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/cards" class="button">Manage Cards</a>
          </div>
          
          <div class="footer">
            <p>This is an automated notification from Forex-CMS. If you have questions, please contact our support team.</p>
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
      SELECT id, user_id, card_number, bank_name, expiry_date, is_active
      FROM cards 
      WHERE user_id = $1 AND is_active = true AND expiry_date IS NOT NULL
    `;
    const result = await database.query(query, [userId]);
    return result.rows;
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

module.exports = CardExpiryAlertService;