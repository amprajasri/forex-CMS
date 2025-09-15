const nodemailer = require('nodemailer');
const crypto = require('crypto');
const { database, logger } = require('../../shared');

class EmailVerificationService {
  static serviceLogger = logger.createLogger('email-verification-service');
  static emailTransporter = null;

  static initialize() {
    // Initialize email transporter
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
      this.emailTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD
        }
      });
      this.serviceLogger.info('Email transporter initialized for verification service');
    } else {
      this.serviceLogger.warn('Email transporter not configured for verification service');
    }
  }

  // Send verification email for large payments
  static async sendVerificationEmail(verificationToken, transactionData, validationResult) {
    try {
      if (!this.emailTransporter) {
        throw new Error('Email transporter not configured');
      }

      const user = await this.getUserById(transactionData.userId);
      if (!user) {
        throw new Error('User not found');
      }

      const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-transaction/${verificationToken}`;
      
      let emailTemplate;
      let subject;

      switch (validationResult.verificationReason) {
        case 'critical_risk':
        case 'fraud_alert':
          emailTemplate = this.generateFraudAlertTemplate(user, transactionData, validationResult, verificationUrl);
          subject = '🚨 URGENT: Suspicious Transaction Detected - Verification Required';
          break;
        
        case 'suspicious_activity':
          emailTemplate = this.generateSuspiciousActivityTemplate(user, transactionData, validationResult, verificationUrl);
          subject = '⚠️ Unusual Transaction Activity - Verification Required';
          break;
        
        default:
          emailTemplate = this.generateLargePaymentTemplate(user, transactionData, validationResult, verificationUrl);
          subject = '💳 Large Payment Verification Required';
      }

      await this.emailTransporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: subject,
        html: emailTemplate
      });

      this.serviceLogger.info('Verification email sent', {
        userId: user.id,
        email: user.email,
        verificationReason: validationResult.verificationReason,
        amount: transactionData.amount
      });

      return true;

    } catch (error) {
      this.serviceLogger.error('Error sending verification email:', error);
      throw error;
    }
  }

  // Generate large payment verification email template
  static generateLargePaymentTemplate(user, transactionData, validationResult, verificationUrl) {
    const { amount, currency, merchantName, type } = transactionData;
    const { percentageOfLimit, limitType } = validationResult;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; background-color: #f8f9fa; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #007bff 0%, #0056b3 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .alert-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; margin: 20px 0; border-radius: 5px; }
          .transaction-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .verification-box { background: #e7f3ff; border: 2px solid #007bff; padding: 25px; border-radius: 10px; text-align: center; margin: 30px 0; }
          .verify-button { display: inline-block; background: #007bff; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 15px 0; }
          .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 12px; }
          .warning { color: #dc3545; font-weight: bold; }
          .amount-highlight { font-size: 24px; color: #007bff; font-weight: bold; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>💳 Payment Verification Required</h1>
            <p>Large Transaction Security Check</p>
          </div>
          
          <div class="content">
            <h2>Hello ${user.first_name},</h2>
            
            <div class="alert-box">
              <strong>⚠️ Verification Required:</strong> We've detected a large transaction that requires your confirmation for security purposes.
            </div>
            
            <div class="transaction-details">
              <h3>Transaction Details</h3>
              <p><strong>Amount:</strong> <span class="amount-highlight">${currency} ${amount.toFixed(2)}</span></p>
              <p><strong>Transaction Type:</strong> ${type}</p>
              ${merchantName ? `<p><strong>Merchant:</strong> ${merchantName}</p>` : ''}
              <p><strong>Date & Time:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>Percentage of ${limitType} limit:</strong> ${percentageOfLimit ? percentageOfLimit.toFixed(1) : 'N/A'}%</p>
            </div>
            
            <div class="verification-box">
              <h3>🔐 Security Verification</h3>
              <p>This transaction represents more than 50% of your ${limitType} spending limit. For your security, please verify that you authorized this transaction.</p>
              
              <a href="${verificationUrl}" class="verify-button">VERIFY TRANSACTION</a>
              
              <p><small>This link will expire in 30 minutes for security reasons.</small></p>
            </div>
            
            <div class="alert-box">
              <strong>🛡️ Security Notice:</strong>
              <ul>
                <li>If you did NOT authorize this transaction, click the verification link and select "Deny"</li>
                <li>If you authorized this transaction, click "Verify" to complete the payment</li>
                <li>Never share this verification link with anyone</li>
                <li>This transaction will be automatically declined if not verified within 30 minutes</li>
              </ul>
            </div>
            
            <p><strong>Need Help?</strong><br>
            If you have any questions or concerns, please contact our support team immediately at support@forex-cms.com or call our 24/7 helpline.</p>
          </div>
          
          <div class="footer">
            <p>This is an automated security notification from Forex-CMS.</p>
            <p>If you did not attempt this transaction, please contact us immediately.</p>
            <p>© ${new Date().getFullYear()} Forex-CMS. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Generate suspicious activity email template
  static generateSuspiciousActivityTemplate(user, transactionData, validationResult, verificationUrl) {
    const { amount, currency, merchantName, type } = transactionData;
    const { triggeredRules, riskScore } = validationResult;

    const riskFactors = triggeredRules.map(rule => rule.details.message).join(', ');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; background-color: #f8f9fa; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #fd7e14 0%, #e55100 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .alert-box { background: #fff0e6; border-left: 4px solid #fd7e14; padding: 20px; margin: 20px 0; border-radius: 5px; }
          .transaction-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .verification-box { background: #ffe7d3; border: 2px solid #fd7e14; padding: 25px; border-radius: 10px; text-align: center; margin: 30px 0; }
          .verify-button { display: inline-block; background: #fd7e14; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 15px 0; }
          .deny-button { display: inline-block; background: #dc3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 15px 5px; }
          .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 12px; }
          .risk-score { background: #fd7e14; color: white; padding: 5px 10px; border-radius: 15px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⚠️ Unusual Activity Detected</h1>
            <p>Transaction Security Verification</p>
          </div>
          
          <div class="content">
            <h2>Hello ${user.first_name},</h2>
            
            <div class="alert-box">
              <strong>🔍 Unusual Activity:</strong> We've detected potentially suspicious activity on your account that requires immediate verification.
            </div>
            
            <div class="transaction-details">
              <h3>Transaction Details</h3>
              <p><strong>Amount:</strong> ${currency} ${amount.toFixed(2)}</p>
              <p><strong>Transaction Type:</strong> ${type}</p>
              ${merchantName ? `<p><strong>Merchant:</strong> ${merchantName}</p>` : ''}
              <p><strong>Date & Time:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>Risk Score:</strong> <span class="risk-score">${riskScore}/100</span></p>
            </div>
            
            <div class="alert-box">
              <h4>🚩 Security Concerns Detected:</h4>
              <p>${riskFactors}</p>
            </div>
            
            <div class="verification-box">
              <h3>🔐 Immediate Verification Required</h3>
              <p>This transaction has triggered our security systems. Please verify if you authorized this payment.</p>
              
              <a href="${verificationUrl}&action=verify" class="verify-button">✅ I AUTHORIZED THIS</a>
              <a href="${verificationUrl}&action=deny" class="deny-button">❌ I DID NOT AUTHORIZE</a>
              
              <p><small>This transaction is currently on hold and will be processed only after verification.</small></p>
            </div>
            
            <div class="alert-box">
              <strong>🛡️ Important Security Reminder:</strong>
              <ul>
                <li>If you did NOT make this transaction, click "I DID NOT AUTHORIZE" immediately</li>
                <li>We will block this transaction and secure your account</li>
                <li>Never share your verification links or account details with anyone</li>
                <li>Contact us immediately if you suspect fraudulent activity</li>
              </ul>
            </div>
            
            <p><strong>Urgent Support:</strong><br>
            If you suspect fraud, call our emergency hotline: <strong>1-800-FOREX-SEC</strong> (available 24/7)</p>
          </div>
          
          <div class="footer">
            <p>This is an automated security alert from Forex-CMS fraud prevention system.</p>
            <p>© ${new Date().getFullYear()} Forex-CMS. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Generate fraud alert email template
  static generateFraudAlertTemplate(user, transactionData, validationResult, verificationUrl) {
    const { amount, currency, merchantName, type } = transactionData;
    const { triggeredRules, riskScore } = validationResult;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; background-color: #f8f9fa; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .critical-alert { background: #f8d7da; border: 2px solid #dc3545; padding: 20px; margin: 20px 0; border-radius: 5px; color: #721c24; }
          .transaction-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .verification-box { background: #ffe6e6; border: 3px solid #dc3545; padding: 25px; border-radius: 10px; text-align: center; margin: 30px 0; }
          .emergency-button { display: inline-block; background: #dc3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 15px 5px; animation: pulse 2s infinite; }
          .authorize-button { display: inline-block; background: #28a745; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 15px 5px; }
          .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 12px; }
          .critical-score { background: #dc3545; color: white; padding: 8px 15px; border-radius: 20px; font-weight: bold; font-size: 18px; }
          @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.7; } 100% { opacity: 1; } }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚨 CRITICAL FRAUD ALERT</h1>
            <p>Immediate Action Required</p>
          </div>
          
          <div class="content">
            <h2>URGENT: ${user.first_name}</h2>
            
            <div class="critical-alert">
              <h3>🛑 POTENTIAL FRAUD DETECTED</h3>
              <p><strong>A high-risk transaction has been blocked pending your immediate verification.</strong></p>
              <p>Risk Level: <span class="critical-score">CRITICAL (${riskScore}/100)</span></p>
            </div>
            
            <div class="transaction-details">
              <h3>⚠️ Suspicious Transaction Details</h3>
              <p><strong>Amount:</strong> <span style="color: #dc3545; font-size: 20px; font-weight: bold;">${currency} ${amount.toFixed(2)}</span></p>
              <p><strong>Transaction Type:</strong> ${type}</p>
              ${merchantName ? `<p><strong>Merchant:</strong> ${merchantName}</p>` : ''}
              <p><strong>Date & Time:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>Status:</strong> <span style="color: #dc3545; font-weight: bold;">BLOCKED</span></p>
            </div>
            
            <div class="critical-alert">
              <h4>🚩 Fraud Indicators:</h4>
              <ul>
                ${triggeredRules.map(rule => `<li>${rule.details.message}</li>`).join('')}
              </ul>
            </div>
            
            <div class="verification-box">
              <h3>🔐 EMERGENCY VERIFICATION</h3>
              <p><strong>This transaction has been AUTOMATICALLY BLOCKED due to high fraud risk.</strong></p>
              
              <a href="${verificationUrl}&action=deny" class="emergency-button">🛑 BLOCK TRANSACTION (FRAUD)</a>
              <br>
              <a href="${verificationUrl}&action=verify" class="authorize-button">✅ I AUTHORIZE THIS TRANSACTION</a>
              
              <p><small style="color: #dc3545;"><strong>If you did NOT authorize this transaction, click "BLOCK TRANSACTION" immediately!</strong></small></p>
            </div>
            
            <div class="critical-alert">
              <h4>🛡️ IMMEDIATE ACTION REQUIRED:</h4>
              <ul>
                <li><strong>DO NOT</strong> ignore this alert</li>
                <li>If this is fraud, click "BLOCK TRANSACTION" now</li>
                <li>Change your passwords immediately</li>
                <li>Check your account for other unauthorized activity</li>
                <li>Contact us immediately for account security review</li>
              </ul>
            </div>
            
            <p style="background: #dc3545; color: white; padding: 15px; border-radius: 5px; text-align: center;">
              <strong>EMERGENCY FRAUD HOTLINE: 1-800-FRAUD-HELP (Available 24/7)</strong>
            </p>
          </div>
          
          <div class="footer">
            <p style="color: #dc3545; font-weight: bold;">This is a CRITICAL security alert from Forex-CMS fraud prevention system.</p>
            <p>© ${new Date().getFullYear()} Forex-CMS. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Send verification confirmation email
  static async sendVerificationConfirmation(verificationId, action, transactionData) {
    try {
      const verification = await this.getVerificationById(verificationId);
      const user = await this.getUserById(verification.user_id);

      const subject = action === 'verified' ? 
        '✅ Transaction Verified Successfully' : 
        '🛑 Transaction Blocked Successfully';

      const template = this.generateConfirmationTemplate(user, verification, action, transactionData);

      await this.emailTransporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: subject,
        html: template
      });

      this.serviceLogger.info('Verification confirmation email sent', {
        userId: user.id,
        action: action,
        verificationId: verificationId
      });

    } catch (error) {
      this.serviceLogger.error('Error sending confirmation email:', error);
    }
  }

  // Generate confirmation email template
  static generateConfirmationTemplate(user, verification, action, transactionData) {
    const isVerified = action === 'verified';
    const statusColor = isVerified ? '#28a745' : '#dc3545';
    const statusIcon = isVerified ? '✅' : '🛑';
    const statusText = isVerified ? 'VERIFIED & PROCESSED' : 'BLOCKED & SECURED';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; background-color: #f8f9fa; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, ${statusColor} 0%, ${statusColor}dd 100%); color: white; padding: 30px; text-align: center; }
          .content { padding: 30px; }
          .status-box { background: ${statusColor}15; border: 2px solid ${statusColor}; padding: 25px; border-radius: 10px; text-align: center; margin: 20px 0; }
          .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${statusIcon} Transaction ${isVerified ? 'Verified' : 'Blocked'}</h1>
            <p>Security Action Completed</p>
          </div>
          
          <div class="content">
            <h2>Hello ${user.first_name},</h2>
            
            <div class="status-box">
              <h3>Transaction Status: ${statusText}</h3>
              <p>Amount: ${verification.currency} ${verification.amount}</p>
              <p>Verification completed at: ${new Date().toLocaleString()}</p>
            </div>
            
            ${isVerified ? 
              '<p>Your transaction has been successfully verified and processed. Thank you for helping us keep your account secure.</p>' :
              '<p>The suspicious transaction has been blocked and your account is secure. If you need to make this payment, please contact our support team.</p>'
            }
          </div>
          
          <div class="footer">
            <p>Thank you for using Forex-CMS secure transaction verification system.</p>
            <p>© ${new Date().getFullYear()} Forex-CMS. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Helper methods
  static async getUserById(userId) {
    const query = 'SELECT id, email, first_name, last_name FROM users WHERE id = $1';
    const result = await database.query(query, [userId]);
    return result.rows[0];
  }

  static async getVerificationById(verificationId) {
    const query = 'SELECT * FROM transaction_verifications WHERE id = $1';
    const result = await database.query(query, [verificationId]);
    return result.rows[0];
  }
}

module.exports = EmailVerificationService;