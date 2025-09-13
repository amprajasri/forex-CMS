const nodemailer = require('nodemailer');
const { createLogger } = require('./logger');
const logger = createLogger('smtp-service');

// Lazy-loaded transporter to avoid initialization unless actually used
let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    // Check if required environment variables are set
    if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
      logger.error('SMTP configuration incomplete', {
        hasUser: !!process.env.SMTP_USER,
        hasPassword: !!process.env.SMTP_PASSWORD,
        host: process.env.SMTP_HOST || 'smtp.gmail.com'
      });
      throw new Error('SMTP configuration is incomplete. Please check SMTP_USER and SMTP_PASSWORD environment variables.');
    }

    try {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD
        }
      });
      
      // Verify the connection
      transporter.verify((error, success) => {
        if (error) {
          logger.error('SMTP verification failed', { error: error.message });
        } else {
          logger.info('SMTP server is ready to take our messages');
        }
      });
      
      logger.info('SMTP transporter initialized', {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        user: process.env.SMTP_USER
      });
    } catch (error) {
      logger.error('Failed to create SMTP transporter', { error: error.message });
      throw error;
    }
  }
  return transporter;
};

const sendEmail = async (to, subject, html) => {
  try {
    logger.info('Attempting to send email', { to, subject });
    
    const transporter = getTransporter();
    
    const mailOptions = {
      from: `"${process.env.EMAIL_FROM_NAME || 'Forex CMS'}" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html
    };

    logger.info('Sending email with options', { 
      from: mailOptions.from, 
      to: mailOptions.to, 
      subject: mailOptions.subject 
    });

    const info = await transporter.sendMail(mailOptions);
    logger.info('Email sent successfully', { to, messageId: info.messageId });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error('Failed to send email', { 
      error: error.message, 
      code: error.code,
      command: error.command,
      to 
    });
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

const sendVerificationEmail = async (email, token, firstName) => {
  const verificationLink = `${process.env.BACKEND_URL || 'http://localhost:3001'}/api/auth/verify-email/${token}`;
  const subject = 'Verify Your Email';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Email Verification</h2>
      <p>Hello ${firstName || 'there'},</p>
      <p>Thank you for registering! Please verify your email address by clicking the button below:</p>
      <div style="margin: 25px 0;">
        <a href="${verificationLink}" 
           style="background-color: #4CAF50; color: white; padding: 12px 24px; 
                  text-decoration: none; border-radius: 4px; display: inline-block;">
          Verify Email
        </a>
      </div>
      <p>Or copy and paste this link into your browser:</p>
      <p><a href="${verificationLink}">${verificationLink}</a></p>
      <p>This link will expire in 24 hours.</p>
      <p>If you didn't create an account, you can safely ignore this email.</p>
      <br>
      <p>Best regards,<br>Forex CMS Team</p>
    </div>
  `;

  return sendEmail(email, subject, html);
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  getTransporter
};