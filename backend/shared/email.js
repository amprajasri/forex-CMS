const nodemailer = require('nodemailer');
const { createLogger } = require('./logger');
const logger = createLogger('email-service');

// Create reusable transporter object using the default SMTP transport
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD
  }
});

// Verify connection configuration
transporter.verify(function(error, success) {
  if (error) {
    logger.error('SMTP connection error:', error);
  } else {
    logger.info('SMTP server is ready to take our messages');
  }
});

/**
 * Send an email
 * @param {Object} mailOptions - Email options
 * @param {string} mailOptions.to - Recipient email address
 * @param {string} mailOptions.subject - Email subject
 * @param {string} mailOptions.text - Plain text body
 * @param {string} [mailOptions.html] - HTML body
 * @returns {Promise<Object>} - Result of the email sending operation
 */
const sendEmail = async (mailOptions) => {
  try {
    const defaultOptions = {
      from: `"${process.env.EMAIL_FROM_NAME || 'Forex CMS'}" <${process.env.SMTP_USER}>`,
    };
    
    const options = { ...defaultOptions, ...mailOptions };
    
    const info = await transporter.sendMail(options);
    logger.info('Email sent: %s', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendEmail,
  transporter
};
