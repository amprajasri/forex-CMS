const nodemailer = require('nodemailer');
const twilio = require('twilio');
const { logger } = require('../../shared');

// Create service logger
const serviceLogger = logger.createLogger('notification-service');

class NotificationService {
  static emailTransporter = null;
  static twilioClient = null;

  static initialize() {
    // Initialize email transporter
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
      this.emailTransporter = nodemailer.createTransporter({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD
        }
      });
      serviceLogger.info('Email transporter initialized');
    }

    // Initialize Twilio client
    if (process.env.TWILIO_ACCOUNT_SID && 
        process.env.TWILIO_AUTH_TOKEN &&
        process.env.TWILIO_ACCOUNT_SID.startsWith('AC') &&
        process.env.TWILIO_ACCOUNT_SID !== 'your_twilio_sid') {
      try {
        this.twilioClient = twilio(
          process.env.TWILIO_ACCOUNT_SID,
          process.env.TWILIO_AUTH_TOKEN
        );
        serviceLogger.info('Twilio client initialized');
      } catch (error) {
        serviceLogger.warn('Failed to initialize Twilio client:', error.message);
      }
    } else {
      serviceLogger.info('Twilio client not configured (credentials missing or invalid)');
    }
  }

  // Send email notification
  static async sendEmail({ to, subject, text, html, template = null, data = {} }) {
    try {
      if (!this.emailTransporter) {
        serviceLogger.warn('Email transporter not configured');
        return false;
      }

      let emailContent = { text, html };

      // Use template if provided
      if (template) {
        emailContent = await this.renderEmailTemplate(template, data);
      }

      const mailOptions = {
        from: process.env.FROM_EMAIL || 'noreply@forexcms.com',
        to,
        subject,
        text: emailContent.text,
        html: emailContent.html
      };

      const result = await this.emailTransporter.sendMail(mailOptions);
      serviceLogger.info(`Email sent successfully to ${to}: ${result.messageId}`);
      return true;
    } catch (error) {
      serviceLogger.error('Error sending email:', error);
      return false;
    }
  }

  // Send SMS notification
  static async sendSMS({ to, message }) {
    try {
      if (!this.twilioClient) {
        serviceLogger.warn('Twilio client not configured');
        return false;
      }

      const result = await this.twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to
      });

      serviceLogger.info(`SMS sent successfully to ${to}: ${result.sid}`);
      return true;
    } catch (error) {
      serviceLogger.error('Error sending SMS:', error);
      return false;
    }
  }

  // Send push notification (placeholder for future implementation)
  static async sendPushNotification({ userId, title, message, data = {} }) {
    try {
      // This would integrate with a push notification service like FCM
      serviceLogger.info(`Push notification would be sent to user ${userId}: ${title}`);
      return true;
    } catch (error) {
      serviceLogger.error('Error sending push notification:', error);
      return false;
    }
  }

  // Render email template
  static async renderEmailTemplate(template, data) {
    try {
      const templates = {
        transaction_alert: {
          subject: 'Transaction Alert - Forex CMS',
          text: `Hello,\n\nA transaction alert has been triggered for your account.\n\nTransaction Details:\nAmount: ${data.amount} ${data.currency}\nMerchant: ${data.merchant_name}\nDate: ${data.date}\n\nBest regards,\nForex CMS Team`,
          html: `
            <h2>Transaction Alert</h2>
            <p>Hello,</p>
            <p>A transaction alert has been triggered for your account.</p>
            <h3>Transaction Details:</h3>
            <ul>
              <li><strong>Amount:</strong> ${data.amount} ${data.currency}</li>
              <li><strong>Merchant:</strong> ${data.merchant_name}</li>
              <li><strong>Date:</strong> ${data.date}</li>
            </ul>
            <p>Best regards,<br>Forex CMS Team</p>
          `
        },
        balance_alert: {
          subject: 'Balance Alert - Forex CMS',
          text: `Hello,\n\nYour card balance is running low.\n\nCard Details:\nCurrency: ${data.currency}\nCurrent Balance: ${data.balance}\n\nPlease consider reloading your card.\n\nBest regards,\nForex CMS Team`,
          html: `
            <h2>Balance Alert</h2>
            <p>Hello,</p>
            <p>Your card balance is running low.</p>
            <h3>Card Details:</h3>
            <ul>
              <li><strong>Currency:</strong> ${data.currency}</li>
              <li><strong>Current Balance:</strong> ${data.balance}</li>
            </ul>
            <p>Please consider reloading your card.</p>
            <p>Best regards,<br>Forex CMS Team</p>
          `
        },
        fraud_alert: {
          subject: 'Security Alert - Forex CMS',
          text: `Hello,\n\nA potentially fraudulent activity has been detected on your account.\n\nDetails:\n${data.message}\n\nIf this was not you, please contact us immediately.\n\nBest regards,\nForex CMS Security Team`,
          html: `
            <h2>Security Alert</h2>
            <p>Hello,</p>
            <p>A potentially fraudulent activity has been detected on your account.</p>
            <div style="background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107;">
              <strong>Alert Details:</strong><br>
              ${data.message}
            </div>
            <p>If this was not you, please contact us immediately.</p>
            <p>Best regards,<br>Forex CMS Security Team</p>
          `
        },
        exchange_rate_alert: {
          subject: 'Exchange Rate Alert - Forex CMS',
          text: `Hello,\n\nAn exchange rate alert has been triggered.\n\nDetails:\nCurrency: ${data.currency}\nNew Rate: ${data.rate}\nThreshold: ${data.threshold}\n\nBest regards,\nForex CMS Team`,
          html: `
            <h2>Exchange Rate Alert</h2>
            <p>Hello,</p>
            <p>An exchange rate alert has been triggered.</p>
            <h3>Rate Details:</h3>
            <ul>
              <li><strong>Currency:</strong> ${data.currency}</li>
              <li><strong>New Rate:</strong> ${data.rate}</li>
              <li><strong>Threshold:</strong> ${data.threshold}</li>
            </ul>
            <p>Best regards,<br>Forex CMS Team</p>
          `
        }
      };

      return templates[template] || {
        text: 'Notification from Forex CMS',
        html: '<p>Notification from Forex CMS</p>'
      };
    } catch (error) {
      serviceLogger.error('Error rendering email template:', error);
      return {
        text: 'Notification from Forex CMS',
        html: '<p>Notification from Forex CMS</p>'
      };
    }
  }

  // Send multi-channel notification
  static async sendMultiChannelNotification({ userId, channels, title, message, data = {} }) {
    try {
      const results = {};

      for (const channel of channels) {
        switch (channel.type) {
          case 'email':
            if (channel.address) {
              results.email = await this.sendEmail({
                to: channel.address,
                subject: title,
                template: data.template,
                data: { ...data, title, message }
              });
            }
            break;

          case 'sms':
            if (channel.address) {
              results.sms = await this.sendSMS({
                to: channel.address,
                message: `${title}: ${message}`
              });
            }
            break;

          case 'push':
            results.push = await this.sendPushNotification({
              userId,
              title,
              message,
              data
            });
            break;

          default:
            serviceLogger.warn(`Unknown notification channel: ${channel.type}`);
        }
      }

      return results;
    } catch (error) {
      serviceLogger.error('Error sending multi-channel notification:', error);
      return {};
    }
  }

  // Get user notification preferences
  static async getUserNotificationPreferences(userId) {
    try {
      const { database } = require('../../shared');
      
      const query = `
        SELECT notification_preferences
        FROM users
        WHERE id = $1
      `;
      
      const result = await database.query(query, [userId]);
      
      if (result.rows.length > 0 && result.rows[0].notification_preferences) {
        return JSON.parse(result.rows[0].notification_preferences);
      }

      // Default preferences
      return {
        email: true,
        sms: false,
        push: true,
        channels: {
          transaction_alerts: ['email', 'push'],
          balance_alerts: ['email', 'sms', 'push'],
          fraud_alerts: ['email', 'sms', 'push'],
          exchange_rate_alerts: ['email']
        }
      };
    } catch (error) {
      serviceLogger.error('Error getting user notification preferences:', error);
      return {
        email: true,
        sms: false,
        push: true
      };
    }
  }
}

module.exports = NotificationService;
