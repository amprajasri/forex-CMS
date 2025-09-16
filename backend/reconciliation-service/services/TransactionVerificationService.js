const { database, logger } = require('../../shared');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

const serviceLogger = logger.createLogger('transaction-verification-service');

class TransactionVerificationService {
  static emailTransporter = null;

  /**
   * Initialize the email transporter for transaction verification
   */
  static async initialize() {
    try {
      // Create transporter for sending verification emails
      this.emailTransporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER || 'amprajasri@gmail.com',
          pass: process.env.SMTP_PASS || 'femh ifqi pffw djww'
        },
        tls: {
          rejectUnauthorized: false
        }
      });

      // Verify transporter
      await this.emailTransporter.verify();
      serviceLogger.info('Email transporter initialized for transaction verification');
    } catch (error) {
      serviceLogger.error('Failed to initialize email transporter for transaction verification', {
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Check if a transaction requires verification based on daily limits
   */
  static async checkTransactionRequiresVerification(userId, cardId, amount) {
    try {
      // Get user's card and daily limit
      const cardResult = await database.query(`
        SELECT daily_limit, user_id 
        FROM cards 
        WHERE id = $1 AND user_id = $2 AND is_active = true
      `, [cardId, userId]);

      if (cardResult.rows.length === 0) {
        throw new Error('Card not found or not active');
      }

      const { daily_limit } = cardResult.rows[0];

      // Calculate today's spending for this card
      const today = new Date().toISOString().split('T')[0];
      const spendingResult = await database.query(`
        SELECT COALESCE(SUM(amount), 0) as daily_spending
        FROM transactions 
        WHERE account_id = $1 
          AND DATE(created_at) = $2 
          AND status IN ('COMPLETED', 'PENDING') 
          AND type IN ('WITHDRAWAL', 'TRANSFER', 'EXCHANGE')
      `, [cardId, today]);

      const currentSpending = parseFloat(spendingResult.rows[0].daily_spending);
      const transactionAmount = parseFloat(amount);
      const projectedSpending = currentSpending + transactionAmount;

      serviceLogger.info('Daily limit check', {
        cardId,
        dailyLimit: daily_limit,
        currentSpending,
        transactionAmount,
        projectedSpending,
        requiresVerification: projectedSpending > daily_limit
      });

      return {
        requiresVerification: projectedSpending > daily_limit,
        dailyLimit: daily_limit,
        todayTotal: currentSpending,
        remainingLimit: Math.max(0, daily_limit - currentSpending)
      };

    } catch (error) {
      serviceLogger.error('Error checking transaction verification requirements', {
        error: error.message,
        userId,
        cardId,
        amount
      });
      throw error;
    }
  }

  /**
   * Create a pending transaction that requires email verification
   */
  static async createPendingTransaction(transactionData) {
    try {
      const {
        userId,
        cardId,
        amount,
        currency,
        type,
        description,
        merchantName,
        referenceNumber
      } = transactionData;

      // Create verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 30); // 30 minutes expiry

      // Insert pending transaction
      const transactionResult = await database.query(`
        INSERT INTO transactions (
          account_id, type, amount, currency_id, description, 
          merchant_name, reference_number, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', NOW())
        RETURNING id, created_at
      `, [cardId, type, amount, currency, description, merchantName, referenceNumber]);

      const transactionId = transactionResult.rows[0].id;

      // Convert UUIDs to integers for the verification table
      // This is a workaround for schema mismatch
      const transactionIdInt = parseInt(transactionId.replace(/[^0-9]/g, '').substring(0, 9)) || 999999999;
      const userIdInt = parseInt(userId.replace(/[^0-9]/g, '').substring(0, 9)) || 888888888;

      // Insert verification record with integer IDs
      const verificationResult = await database.query(`
        INSERT INTO transaction_verifications (
          transaction_id, user_id, verification_type, verification_token, 
          amount, currency, status, expires_at, attempts, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', $7, 0, NOW())
        RETURNING id
      `, [transactionIdInt, userIdInt, 'EMAIL', verificationToken, amount, 'USD', expiresAt]);

      const verificationId = verificationResult.rows[0].id;

      // Send verification email (this should work now)
      await TransactionVerificationService.sendVerificationEmail(userId, transactionId, verificationToken, {
        amount,
        currency: 'USD',
        merchantName,
        type
      });

      serviceLogger.info('Pending transaction created with verification', {
        transactionId,
        userId,
        cardId,
        amount,
        verificationToken: verificationToken.substring(0, 8) + '...'
      });

      return {
        transactionId,
        verificationId,
        verificationToken,
        expiresAt,
        message: 'Transaction created and pending email verification'
      };

    } catch (error) {
      serviceLogger.error('Error creating pending transaction', {
        error: error.message,
        transactionData
      });
      throw error;
    }
  }

  /**
   * Send verification email to user
   */
  static async sendVerificationEmail(userId, transactionId, verificationToken, transactionDetails) {
    try {
      // Get user email
      const userResult = await database.query('SELECT email, first_name FROM users WHERE id = $1', [userId]);
      
      if (userResult.rows.length === 0) {
        throw new Error('User not found');
      }

      const { email, first_name } = userResult.rows[0];
      const { amount, currency, merchantName, type } = transactionDetails;

      // Create verification URLs
      const reconciliationServiceUrl = process.env.RECONCILIATION_SERVICE_URL || 'http://localhost:3006';
      const approveUrl = `${reconciliationServiceUrl}/api/transaction-verification/verify?token=${verificationToken}&action=approve`;
      const denyUrl = `${reconciliationServiceUrl}/api/transaction-verification/verify?token=${verificationToken}&action=deny`;

      // Email template
      const emailHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Transaction Verification Required</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 8px; }
            .content { padding: 20px 0; }
            .transaction-details { background: #f1f3f4; padding: 15px; border-radius: 5px; margin: 20px 0; }
            .button { display: inline-block; padding: 12px 24px; margin: 10px; text-decoration: none; border-radius: 5px; font-weight: bold; }
            .approve-btn { background: #28a745; color: white; }
            .deny-btn { background: #dc3545; color: white; }
            .footer { font-size: 0.9em; color: #666; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>🔐 Transaction Verification Required</h2>
            </div>
            
            <div class="content">
              <p>Hi ${first_name},</p>
              
              <p>A high-value transaction has been initiated on your account and requires verification:</p>
              
              <div class="transaction-details">
                <strong>Transaction Details:</strong><br>
                Amount: $${amount.toLocaleString()} ${currency}<br>
                Type: ${type}<br>
                Merchant: ${merchantName || 'N/A'}<br>
                Date: ${new Date().toLocaleString()}
              </div>
              
              <p>This transaction exceeds your daily limit and requires email verification. Please click one of the buttons below:</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${approveUrl}" class="button approve-btn">✓ Approve Transaction</a>
                <a href="${denyUrl}" class="button deny-btn">✗ Deny Transaction</a>
              </div>
              
              <p><strong>Important:</strong> This verification link will expire in 30 minutes. If you didn't initiate this transaction, please click "Deny" immediately.</p>
            </div>
            
            <div class="footer">
              <p>If you have any questions, please contact our support team.</p>
              <p>This is an automated message. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const mailOptions = {
        from: `"Forex CMS" <${process.env.SMTP_USER || 'amprajasri@gmail.com'}>`,
        to: email,
        subject: '🔐 Transaction Verification Required - Action Needed',
        html: emailHTML
      };

      await TransactionVerificationService.emailTransporter.sendMail(mailOptions);

      serviceLogger.info('Verification email sent successfully', {
        userId,
        email,
        transactionId,
        amount
      });

    } catch (error) {
      serviceLogger.error('Error sending verification email', {
        error: error.message,
        userId,
        transactionId
      });
      throw error;
    }
  }
}

module.exports = TransactionVerificationService;