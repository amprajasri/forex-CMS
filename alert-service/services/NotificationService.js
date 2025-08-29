const nodemailer = require('nodemailer');
const logger = require('../../shared/utils/logger');

class NotificationService {
  constructor() {
    this.emailTransporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  async sendNotification(userId, notificationData) {
    try {
      const user = await this.getUserDetails(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const { title, message, type } = notificationData;

      // Send email notification
      await this.sendEmailNotification(user.email, title, message, type);

      // Send SMS for urgent notifications
      if (type === 'SECURITY_ALERT' || type === 'URGENT') {
        await this.sendSMSNotification(user.phone, title, message);
      }

      // Send push notification if user has enabled it
      if (user.pushNotificationsEnabled) {
        await this.sendPushNotification(userId, title, message, type);
      }

      logger.info(`Notification sent to user ${userId}: ${title}`);
    } catch (error) {
      logger.error('Error sending notification:', error);
      throw error;
    }
  }

  async sendEmailNotification(email, title, message, type) {
    try {
      const template = this.getEmailTemplate(type, title, message);
      
      const mailOptions = {
        from: process.env.FROM_EMAIL || 'noreply@forexcms.com',
        to: email,
        subject: title,
        html: template
      };

      await this.emailTransporter.sendMail(mailOptions);
      logger.info(`Email notification sent to ${email}`);
    } catch (error) {
      logger.error('Error sending email notification:', error);
      throw error;
    }
  }

  async sendSMSNotification(phoneNumber, title, message) {
    try {
      // This would integrate with SMS service like Twilio
      // For now, we'll just log the SMS
      logger.info(`SMS notification would be sent to ${phoneNumber}: ${title} - ${message}`);
      
      // Uncomment below when integrating with actual SMS service
      /*
      const client = require('twilio')(accountSid, authToken);
      await client.messages.create({
        body: `${title}: ${message}`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phoneNumber
      });
      */
    } catch (error) {
      logger.error('Error sending SMS notification:', error);
      throw error;
    }
  }

  async sendPushNotification(userId, title, message, type) {
    try {
      // This would integrate with push notification service like Firebase
      // For now, we'll just log the push notification
      logger.info(`Push notification would be sent to user ${userId}: ${title} - ${message}`);
      
      // Uncomment below when integrating with actual push service
      /*
      const admin = require('firebase-admin');
      const message = {
        notification: {
          title: title,
          body: message
        },
        topic: `user_${userId}`
      };
      await admin.messaging().send(message);
      */
    } catch (error) {
      logger.error('Error sending push notification:', error);
      throw error;
    }
  }

  async sendUrgentNotification(userId, notificationData) {
    try {
      const user = await this.getUserDetails(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const { title, message, type } = notificationData;

      // Send immediate email
      await this.sendEmailNotification(user.email, `🚨 URGENT: ${title}`, message, 'URGENT');

      // Send SMS regardless of user preference for urgent alerts
      if (user.phone) {
        await this.sendSMSNotification(user.phone, title, message);
      }

      // Send push notification
      await this.sendPushNotification(userId, title, message, 'URGENT');

      // Log urgent notification
      logger.warn(`Urgent notification sent to user ${userId}: ${title}`);
    } catch (error) {
      logger.error('Error sending urgent notification:', error);
      throw error;
    }
  }

  async sendBulkNotification(userIds, notificationData) {
    const results = [];
    
    for (const userId of userIds) {
      try {
        await this.sendNotification(userId, notificationData);
        results.push({ userId, status: 'sent' });
      } catch (error) {
        results.push({ userId, status: 'failed', error: error.message });
      }
    }

    return results;
  }

  async getUserDetails(userId) {
    try {
      // This would query the user database
      // For now, we'll return mock data
      return {
        id: userId,
        email: `user${userId}@example.com`,
        phone: '+1234567890',
        pushNotificationsEnabled: true
      };
    } catch (error) {
      logger.error('Error fetching user details:', error);
      return null;
    }
  }

  getEmailTemplate(type, title, message) {
    const baseStyle = `
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #007bff; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background-color: #f8f9fa; }
        .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
        .alert-security { border-left: 5px solid #dc3545; }
        .alert-transaction { border-left: 5px solid #007bff; }
        .alert-system { border-left: 5px solid #ffc107; }
        .urgent { background-color: #dc3545; }
      </style>
    `;

    const headerClass = type === 'URGENT' ? 'header urgent' : 'header';
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        ${baseStyle}
      </head>
      <body>
        <div class="container">
          <div class="${headerClass}">
            <h1>Forex CMS Alert</h1>
          </div>
          <div class="content alert-${type.toLowerCase()}">
            <h2>${title}</h2>
            <p>${message}</p>
            <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
          </div>
          <div class="footer">
            <p>This is an automated message from Forex CMS. Please do not reply to this email.</p>
            <p>If you believe this alert was sent in error, please contact our support team.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async sendTransactionAlert(userId, transactionData, alertType) {
    const alertMessages = {
      'TRANSACTION_SUCCESS': {
        title: 'Transaction Successful',
        message: `Your transaction of ${transactionData.amount} ${transactionData.currency} has been processed successfully.`
      },
      'TRANSACTION_FAILED': {
        title: 'Transaction Failed',
        message: `Your transaction of ${transactionData.amount} ${transactionData.currency} could not be processed. Please try again or contact support.`
      },
      'LARGE_TRANSACTION': {
        title: 'Large Transaction Alert',
        message: `A large transaction of ${transactionData.amount} ${transactionData.currency} has been processed on your account.`
      },
      'CARD_BLOCKED': {
        title: 'Card Blocked',
        message: `Your forex card ending in ${transactionData.cardNumber.slice(-4)} has been blocked due to suspicious activity.`
      }
    };

    const alertData = alertMessages[alertType];
    if (alertData) {
      await this.sendNotification(userId, {
        ...alertData,
        type: 'TRANSACTION'
      });
    }
  }

  async sendSystemMaintenanceAlert(userIds, maintenanceData) {
    const notificationData = {
      title: 'Scheduled System Maintenance',
      message: `Our systems will be undergoing maintenance from ${maintenanceData.startTime} to ${maintenanceData.endTime}. Some services may be temporarily unavailable.`,
      type: 'SYSTEM'
    };

    return await this.sendBulkNotification(userIds, notificationData);
  }
}

module.exports = new NotificationService();
