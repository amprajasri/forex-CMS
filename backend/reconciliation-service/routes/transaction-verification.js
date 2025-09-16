const express = require('express');
const { body, param, validationResult } = require('express-validator');
const TransactionVerificationService = require('../services/TransactionVerificationService');
const { logger } = require('../../shared');

const router = express.Router();
const serviceLogger = logger.createLogger('transaction-verification-routes');

// Middleware to check validation results
const checkValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// Middleware to extract user from JWT (assuming it's already validated)
const extractUser = (req, res, next) => {
  // This would typically be handled by a JWT middleware
  // For now, we'll assume user info is available in req.user
  if (!req.user || !req.user.id) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }
  next();
};

/**
 * POST /api/transaction-verification/check
 * Check if a transaction requires verification
 * Note: This endpoint is used by transaction service for inter-service communication
 */
router.post('/check',
  [
    body('card_id').isUUID().withMessage('Valid card ID is required'),
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
    body('transaction_type').notEmpty().withMessage('Transaction type is required'),
  ],
  checkValidation,
  async (req, res) => {
    try {
      const { card_id, amount, transaction_type } = req.body;
      
      serviceLogger.info('Transaction verification check request', {
        card_id,
        amount,
        transaction_type,
        source: 'inter-service'
      });

      // For inter-service calls, we need to get user ID from card
      // First get the card to find the user
      const { database } = require('../../shared');
      const cardResult = await database.query(
        'SELECT user_id FROM cards WHERE id = $1',
        [card_id]
      );

      if (cardResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Card not found'
        });
      }

      const userId = cardResult.rows[0].user_id;

      const result = await TransactionVerificationService.checkTransactionRequiresVerification(
        userId,
        card_id,
        amount
      );

      res.json({
        success: true,
        requiresVerification: result.requiresVerification,
        dailyLimit: result.dailyLimit,
        todayTotal: result.todayTotal,
        remainingLimit: result.remainingLimit
      });

    } catch (error) {
      serviceLogger.error('Error checking transaction verification', {
        error: error.message,
        card_id: req.body.card_id,
        amount: req.body.amount
      });

      res.status(500).json({
        success: false,
        message: 'Error checking transaction verification requirements',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * POST /api/transaction-verification/create-pending
 * Create a pending transaction that requires verification (inter-service call)
 */
router.post('/create-pending',
  [
    body('card_id').isUUID().withMessage('Valid card ID is required'),
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
    body('transaction_type').notEmpty().withMessage('Transaction type is required'),
    body('description').optional().isString().isLength({ max: 500 }),
    body('merchant_details').optional().isString().isLength({ max: 255 })
  ],
  checkValidation,
  async (req, res) => {
    try {
      // For inter-service calls, get user ID from card
      const { database } = require('../../shared');
      const cardResult = await database.query(
        'SELECT user_id FROM cards WHERE id = $1',
        [req.body.card_id]
      );

      if (cardResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Card not found'
        });
      }

      const userId = cardResult.rows[0].user_id;
      
      // Get default USD currency (assuming there's a currencies table)
      // For now, we'll use a UUID that represents USD currency
      const currencyResult = await database.query(
        "SELECT id FROM currencies WHERE code = 'USD' LIMIT 1"
      );
      
      let currencyId = null;
      if (currencyResult.rows.length > 0) {
        currencyId = currencyResult.rows[0].id;
      }
      
      const transactionData = {
        userId,
        cardId: req.body.card_id,
        amount: parseFloat(req.body.amount),
        currency: currencyId, // Use USD as default
        type: req.body.transaction_type,
        description: req.body.description,
        merchantName: req.body.merchant_details,
        metadata: req.body.metadata
      };

      serviceLogger.info('Creating pending transaction from inter-service call', {
        userId,
        cardId: req.body.card_id,
        amount: req.body.amount,
        type: req.body.transaction_type
      });

      const result = await TransactionVerificationService.createPendingTransaction(transactionData);

      res.status(201).json({
        success: true,
        message: 'Transaction created and verification email sent',
        data: {
          transaction_id: result.transactionId,
          verification_id: result.verificationId,
          expires_at: result.expiresAt,
          message: result.message
        }
      });

    } catch (error) {
      serviceLogger.error('Error creating pending transaction', {
        error: error.message,
        userId: req.user?.id,
        body: req.body
      });

      res.status(500).json({
        success: false,
        message: 'Error creating pending transaction',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * POST /api/transaction-verification/verify/:token
 * Verify a transaction using the verification token
 */
router.post('/verify/:token',
  [
    param('token').isLength({ min: 32, max: 100 }).withMessage('Valid verification token is required')
  ],
  checkValidation,
  async (req, res) => {
    try {
      const { token } = req.params;
      const clientIP = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('User-Agent');

      // Log verification attempt
      serviceLogger.info('Transaction verification attempt', {
        token: token.substring(0, 8) + '...',
        clientIP,
        userAgent
      });

      const result = await TransactionVerificationService.verifyTransaction(token);

      // Log successful verification
      serviceLogger.info('Transaction verification successful', {
        transactionId: result.transactionId,
        clientIP,
        userAgent
      });

      res.json({
        success: true,
        message: result.message,
        data: {
          transactionId: result.transactionId
        }
      });

    } catch (error) {
      serviceLogger.error('Error verifying transaction', {
        error: error.message,
        token: req.params.token?.substring(0, 8) + '...',
        clientIP: req.ip,
        userAgent: req.get('User-Agent')
      });

      let statusCode = 500;
      let message = 'Error verifying transaction';

      if (error.message.includes('Invalid or expired')) {
        statusCode = 400;
        message = 'Invalid or expired verification token';
      } else if (error.message.includes('no longer pending')) {
        statusCode = 409;
        message = 'Transaction is no longer pending verification';
      }

      res.status(statusCode).json({
        success: false,
        message,
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * GET /api/transaction-verification/status/:transactionId
 * Get verification status for a transaction
 */
router.get('/status/:transactionId',
  extractUser,
  [
    param('transactionId').isUUID().withMessage('Valid transaction ID is required')
  ],
  checkValidation,
  async (req, res) => {
    try {
      const { transactionId } = req.params;
      const userId = req.user.id;

      const result = await database.query(`
        SELECT 
          tv.verification_type,
          tv.status,
          tv.attempts,
          tv.max_attempts,
          tv.expires_at,
          tv.verified_at,
          tv.created_at,
          t.status as transaction_status,
          t.amount,
          t.type
        FROM transaction_verifications tv
        JOIN transactions t ON tv.transaction_id = t.id
        WHERE tv.transaction_id = $1 AND tv.user_id = $2
        ORDER BY tv.created_at DESC
        LIMIT 1
      `, [transactionId, userId]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Verification record not found'
        });
      }

      const verification = result.rows[0];

      res.json({
        success: true,
        data: {
          verificationType: verification.verification_type,
          status: verification.status,
          attempts: verification.attempts,
          maxAttempts: verification.max_attempts,
          expiresAt: verification.expires_at,
          verifiedAt: verification.verified_at,
          createdAt: verification.created_at,
          transactionStatus: verification.transaction_status,
          amount: verification.amount,
          type: verification.type
        }
      });

    } catch (error) {
      serviceLogger.error('Error getting verification status', {
        error: error.message,
        transactionId: req.params.transactionId,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Error getting verification status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * POST /api/transaction-verification/resend/:transactionId
 * Resend verification email for a transaction
 */
router.post('/resend/:transactionId',
  extractUser,
  [
    param('transactionId').isUUID().withMessage('Valid transaction ID is required')
  ],
  checkValidation,
  async (req, res) => {
    try {
      const { transactionId } = req.params;
      const userId = req.user.id;

      // Check if verification is still valid and pending
      const verificationResult = await database.query(`
        SELECT tv.*, t.amount, t.currency_id, t.merchant_name, t.type
        FROM transaction_verifications tv
        JOIN transactions t ON tv.transaction_id = t.id
        WHERE tv.transaction_id = $1 
          AND tv.user_id = $2 
          AND tv.expires_at > NOW()
          AND tv.verified_at IS NULL
          AND tv.status = 'PENDING'
      `, [transactionId, userId]);

      if (verificationResult.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No pending verification found for this transaction'
        });
      }

      const verification = verificationResult.rows[0];

      // Check attempt limits
      if (verification.attempts >= verification.max_attempts) {
        return res.status(429).json({
          success: false,
          message: 'Maximum verification attempts exceeded'
        });
      }

      // Resend email
      await TransactionVerificationService.sendVerificationEmail(
        userId,
        transactionId,
        verification.verification_token,
        {
          amount: verification.amount,
          currency: verification.currency_id,
          merchantName: verification.merchant_name,
          type: verification.type
        }
      );

      // Update attempt count
      await database.query(`
        UPDATE transaction_verifications 
        SET attempts = attempts + 1 
        WHERE id = $1
      `, [verification.id]);

      res.json({
        success: true,
        message: 'Verification email resent successfully'
      });

    } catch (error) {
      serviceLogger.error('Error resending verification email', {
        error: error.message,
        transactionId: req.params.transactionId,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Error resending verification email',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * GET /api/transaction-verification/verify
 * Handle verification from email links
 */
router.get('/verify', async (req, res) => {
  try {
    const { token, action } = req.query;
    const { database } = require('../../shared');

    if (!token) {
      return res.status(400).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Invalid Verification Link - Forex CMS</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 20px;
            }
            .container {
              background: white;
              padding: 40px;
              border-radius: 15px;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
              text-align: center;
              max-width: 500px;
              width: 100%;
            }
            .icon { font-size: 4rem; margin-bottom: 20px; }
            .error { color: #e74c3c; }
            h1 { color: #333; margin-bottom: 20px; font-size: 1.8rem; }
            p { color: #666; margin-bottom: 30px; line-height: 1.6; }
            .btn {
              background: #3498db;
              color: white;
              padding: 12px 30px;
              text-decoration: none;
              border-radius: 25px;
              display: inline-block;
              font-weight: 600;
              transition: all 0.3s ease;
            }
            .btn:hover { background: #2980b9; transform: translateY(-2px); }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon error">❌</div>
            <h1>Invalid Verification Link</h1>
            <p>The verification token is missing or invalid. Please check your email and use the correct verification link.</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="btn">Return to Dashboard</a>
          </div>
        </body>
        </html>
      `);
    }

    if (!action || !['approve', 'deny'].includes(action)) {
      return res.status(400).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Invalid Action - Forex CMS</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 20px;
            }
            .container {
              background: white;
              padding: 40px;
              border-radius: 15px;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
              text-align: center;
              max-width: 500px;
              width: 100%;
            }
            .icon { font-size: 4rem; margin-bottom: 20px; }
            .error { color: #e74c3c; }
            h1 { color: #333; margin-bottom: 20px; font-size: 1.8rem; }
            p { color: #666; margin-bottom: 30px; line-height: 1.6; }
            .btn {
              background: #3498db;
              color: white;
              padding: 12px 30px;
              text-decoration: none;
              border-radius: 25px;
              display: inline-block;
              font-weight: 600;
              transition: all 0.3s ease;
            }
            .btn:hover { background: #2980b9; transform: translateY(-2px); }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon error">❌</div>
            <h1>Invalid Action</h1>
            <p>The verification action is missing or invalid. Please use the correct verification link from your email.</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="btn">Return to Dashboard</a>
          </div>
        </body>
        </html>
      `);
    }

    // Log verification attempt
    serviceLogger.info('Email verification attempt', {
      token: token.substring(0, 8) + '...',
      action,
      clientIP: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Check if verification exists and is valid
    const verificationResult = await database.query(`
      SELECT tv.*
      FROM transaction_verifications tv
      WHERE tv.verification_token = $1 AND tv.status = 'PENDING' AND tv.expires_at > NOW()
    `, [token]);

    if (verificationResult.rows.length === 0) {
      return res.status(400).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verification Failed - Forex CMS</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 20px;
            }
            .container {
              background: white;
              padding: 40px;
              border-radius: 15px;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
              text-align: center;
              max-width: 500px;
              width: 100%;
            }
            .icon { font-size: 4rem; margin-bottom: 20px; }
            .error { color: #e74c3c; }
            h1 { color: #333; margin-bottom: 20px; font-size: 1.8rem; }
            p { color: #666; margin-bottom: 20px; line-height: 1.6; }
            .btn {
              background: #3498db;
              color: white;
              padding: 12px 30px;
              text-decoration: none;
              border-radius: 25px;
              display: inline-block;
              font-weight: 600;
              transition: all 0.3s ease;
              margin-top: 10px;
            }
            .btn:hover { background: #2980b9; transform: translateY(-2px); }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon error">⏰</div>
            <h1>Verification Link Expired</h1>
            <p>This verification link has expired or is no longer valid.</p>
            <p>Please initiate a new transaction if needed.</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="btn">Return to Dashboard</a>
          </div>
        </body>
        </html>
      `);
    }

    const verification = verificationResult.rows[0];

    if (action === 'approve') {
      // Start a transaction to ensure atomicity
      await database.query('BEGIN');
      
      try {
        // Update verification status
        await database.query(`
          UPDATE transaction_verifications 
          SET status = 'VERIFIED', verified_at = NOW(), updated_at = NOW()
          WHERE id = $1
        `, [verification.id]);

        // Find the pending transaction that was created for this verification
        // We need to find it by matching the verification details
        const pendingTransactionResult = await database.query(`
          SELECT * FROM transactions 
          WHERE amount = $1 
            AND status = 'PENDING' 
            AND created_at >= ($2::timestamp - INTERVAL '1 hour')
            AND created_at <= ($2::timestamp + INTERVAL '1 hour')
          ORDER BY created_at DESC
          LIMIT 1
        `, [verification.amount, verification.created_at]);

        if (pendingTransactionResult.rows.length > 0) {
          const transaction = pendingTransactionResult.rows[0];
          
          // Update the transaction status to COMPLETED
          await database.query(`
            UPDATE transactions 
            SET status = 'COMPLETED', updated_at = NOW()
            WHERE id = $1
          `, [transaction.id]);

          // Update card balance in card_balances table
          const cardId = transaction.account_id;
          const amount = parseFloat(transaction.amount);
          const transactionType = transaction.type;
          const currencyId = transaction.currency_id;

          // Get current balance from card_balances table
          const balanceResult = await database.query(`
            SELECT available_balance FROM card_balances 
            WHERE card_id = $1 AND currency_id = $2
          `, [cardId, currencyId]);

          if (balanceResult.rows.length > 0) {
            // Update existing balance
            const currentBalance = parseFloat(balanceResult.rows[0].available_balance);
            let newBalance;
            
            // Calculate new balance based on transaction type
            if (transactionType === 'DEPOSIT' || transactionType === 'CREDIT') {
              newBalance = currentBalance + amount;
            } else if (transactionType === 'WITHDRAWAL' || transactionType === 'DEBIT' || transactionType === 'TRANSFER' || transactionType === 'EXCHANGE') {
              newBalance = currentBalance - amount;
            } else {
              newBalance = currentBalance; // No change for unknown types
            }

            await database.query(`
              UPDATE card_balances 
              SET available_balance = $1, 
                  last_transaction_date = NOW(), 
                  updated_at = NOW()
              WHERE card_id = $2 AND currency_id = $3
            `, [newBalance, cardId, currencyId]);

            serviceLogger.info('Card balance updated after transaction approval', {
              cardId,
              currencyId,
              transactionType,
              amount,
              previousBalance: currentBalance,
              newBalance,
              transactionId: transaction.id
            });
          } else {
            // Create new balance record if it doesn't exist
            const initialBalance = (transactionType === 'DEPOSIT' || transactionType === 'CREDIT') ? amount : 0;
            
            await database.query(`
              INSERT INTO card_balances (card_id, currency_id, available_balance, last_transaction_date)
              VALUES ($1, $2, $3, NOW())
            `, [cardId, currencyId, initialBalance]);

            serviceLogger.info('New card balance created after transaction approval', {
              cardId,
              currencyId,
              transactionType,
              amount,
              initialBalance,
              transactionId: transaction.id
            });
          }

          serviceLogger.info('Found and completed pending transaction', {
            transactionId: transaction.id,
            amount: transaction.amount,
            type: transaction.type,
            cardId: transaction.account_id
          });
        } else {
          serviceLogger.warn('No matching pending transaction found for verification', {
            verificationId: verification.id,
            amount: verification.amount
          });
        }
        
        // Commit the transaction
        await database.query('COMMIT');

        serviceLogger.info('Transaction approved via email verification', {
          verificationId: verification.id,
          amount: verification.amount
        });
      } catch (error) {
        // Rollback on error
        await database.query('ROLLBACK');
        throw error;
      }

      return res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Transaction Approved - Forex CMS</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background: linear-gradient(135deg, #52c234 0%, #27ae60 100%);
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 20px;
            }
            .container {
              background: white;
              padding: 40px;
              border-radius: 15px;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
              text-align: center;
              max-width: 500px;
              width: 100%;
            }
            .icon { font-size: 4rem; margin-bottom: 20px; }
            .success { color: #27ae60; }
            h1 { color: #333; margin-bottom: 20px; font-size: 1.8rem; }
            p { color: #666; margin-bottom: 20px; line-height: 1.6; }
            .amount { 
              font-size: 1.5rem; 
              font-weight: bold; 
              color: #27ae60; 
              margin: 20px 0; 
            }
            .btn {
              background: #27ae60;
              color: white;
              padding: 12px 30px;
              text-decoration: none;
              border-radius: 25px;
              display: inline-block;
              font-weight: 600;
              transition: all 0.3s ease;
              margin-top: 10px;
            }
            .btn:hover { background: #229954; transform: translateY(-2px); }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon success">✅</div>
            <h1>Transaction Approved!</h1>
            <div class="amount">$${parseFloat(verification.amount).toLocaleString()}</div>
            <p>Your transaction has been successfully approved and will be processed shortly.</p>
            <p>You can now view the transaction status in your dashboard.</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="btn">Return to Dashboard</a>
          </div>
        </body>
        </html>
      `);

    } else if (action === 'deny') {
      // Start a transaction to ensure atomicity
      await database.query('BEGIN');
      
      try {
        // Update verification status to cancelled
        await database.query(`
          UPDATE transaction_verifications 
          SET status = 'CANCELLED', updated_at = NOW()
          WHERE id = $1
        `, [verification.id]);

        // Find and cancel the pending transaction
        const pendingTransactionResult = await database.query(`
          SELECT * FROM transactions 
          WHERE amount = $1 
            AND status = 'PENDING' 
            AND created_at >= ($2::timestamp - INTERVAL '1 hour')
            AND created_at <= ($2::timestamp + INTERVAL '1 hour')
          ORDER BY created_at DESC
          LIMIT 1
        `, [verification.amount, verification.created_at]);

        if (pendingTransactionResult.rows.length > 0) {
          const transaction = pendingTransactionResult.rows[0];
          
          // Update the transaction status to CANCELLED
          await database.query(`
            UPDATE transactions 
            SET status = 'CANCELLED', updated_at = NOW()
            WHERE id = $1
          `, [transaction.id]);

          serviceLogger.info('Found and cancelled pending transaction', {
            transactionId: transaction.id,
            amount: transaction.amount
          });
        } else {
          serviceLogger.warn('No matching pending transaction found for verification', {
            verificationId: verification.id,
            amount: verification.amount
          });
        }

        // Commit the transaction
        await database.query('COMMIT');

        serviceLogger.info('Transaction denied via email verification', {
          verificationId: verification.id,
          amount: verification.amount
        });
      } catch (error) {
        // Rollback on error
        await database.query('ROLLBACK');
        throw error;
      }

      return res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Transaction Cancelled - Forex CMS</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 20px;
            }
            .container {
              background: white;
              padding: 40px;
              border-radius: 15px;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
              text-align: center;
              max-width: 500px;
              width: 100%;
            }
            .icon { font-size: 4rem; margin-bottom: 20px; }
            .cancelled { color: #e74c3c; }
            h1 { color: #333; margin-bottom: 20px; font-size: 1.8rem; }
            p { color: #666; margin-bottom: 20px; line-height: 1.6; }
            .amount { 
              font-size: 1.5rem; 
              font-weight: bold; 
              color: #e74c3c; 
              margin: 20px 0; 
            }
            .btn {
              background: #3498db;
              color: white;
              padding: 12px 30px;
              text-decoration: none;
              border-radius: 25px;
              display: inline-block;
              font-weight: 600;
              transition: all 0.3s ease;
              margin-top: 10px;
            }
            .btn:hover { background: #2980b9; transform: translateY(-2px); }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon cancelled">❌</div>
            <h1>Transaction Cancelled</h1>
            <div class="amount">$${parseFloat(verification.amount).toLocaleString()}</div>
            <p>Your transaction has been cancelled as requested.</p>
            <p>If this was not intended, you can initiate a new transaction from your dashboard.</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="btn">Return to Dashboard</a>
          </div>
        </body>
        </html>
      `);
    }

  } catch (error) {
    serviceLogger.error('Error processing email verification', {
      error: error.message,
      token: req.query.token?.substring(0, 8) + '...',
      action: req.query.action
    });

    return res.status(500).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verification Error - Forex CMS</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
          }
          .container {
            background: white;
            padding: 40px;
            border-radius: 15px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            text-align: center;
            max-width: 500px;
            width: 100%;
          }
          .icon { font-size: 4rem; margin-bottom: 20px; }
          .warning { color: #f39c12; }
          h1 { color: #333; margin-bottom: 20px; font-size: 1.8rem; }
          p { color: #666; margin-bottom: 20px; line-height: 1.6; }
          .btn {
            background: #3498db;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 25px;
            display: inline-block;
            font-weight: 600;
            transition: all 0.3s ease;
            margin-top: 10px;
          }
          .btn:hover { background: #2980b9; transform: translateY(-2px); }
          .support { 
            background: #e74c3c; 
            margin-left: 10px; 
          }
          .support:hover { background: #c0392b; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon warning">⚠️</div>
          <h1>Verification Error</h1>
          <p>An error occurred while processing your verification.</p>
          <p>This is usually temporary. Please try again in a few moments.</p>
          <div>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="btn">Return to Dashboard</a>
            <a href="mailto:support@forexcms.com" class="btn support">Contact Support</a>
          </div>
        </div>
      </body>
      </html>
    `);
  }
});

module.exports = router;