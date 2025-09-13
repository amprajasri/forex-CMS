const nodemailer = require('nodemailer');
const { createLogger } = require('./logger');
const logger = createLogger('smtp-service');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD
  }
});

const sendEmail = async (to, subject, html) => {
  try {
    const mailOptions = {
      from: `"${process.env.EMAIL_FROM_NAME || 'Forex CMS'}" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info('Email sent', { to, messageId: info.messageId });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error('Failed to send email', { error: error.message, to });
    throw new Error('Failed to send verification email');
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
  transporter
};
