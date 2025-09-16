const { logger } = require('../../shared');
const TransactionVerificationService = require('../services/TransactionVerificationService');

const serviceLogger = logger.createLogger('transaction-verification-controller');

class TransactionVerificationController {
  
  /**
   * Middleware to intercept high-value transactions before processing
   * This should be called from the transaction service before creating transactions
   */
  static async interceptTransaction(req, res, next) {
    try {
      const { cardId, amount, type } = req.body;
      const userId = req.user?.id;

      if (!userId || !cardId || !amount) {
        return next(); // Let normal validation handle missing fields
      }

      // Only check for transaction types that count towards daily limits
      const limitedTypes = ['WITHDRAWAL', 'TRANSFER', 'EXCHANGE'];
      if (!limitedTypes.includes(type)) {
        return next(); // Skip verification for other transaction types
      }

      // Check if transaction requires verification
      const verificationCheck = await TransactionVerificationService.checkTransactionRequiresVerification(
        userId,
        cardId,
        parseFloat(amount)
      );

      if (verificationCheck.requiresVerification) {
        serviceLogger.info('High-value transaction detected - requires verification', {
          userId,
          cardId,
          amount,
          dailyLimit: verificationCheck.dailyLimit,
          currentSpending: verificationCheck.currentSpending,
          exceedsBy: verificationCheck.exceedsBy
        });

        // Create pending transaction instead of completing it
        const pendingTransaction = await TransactionVerificationService.createPendingTransaction({
          userId,
          cardId,
          amount: parseFloat(amount),
          currency: req.body.currency,
          type,
          description: req.body.description,
          merchantName: req.body.merchantName,
          referenceNumber: req.body.referenceNumber || `TXN_${Date.now()}`
        });

        return res.status(202).json({
          success: true,
          requiresVerification: true,
          message: 'Transaction exceeds daily limit and requires email verification',
          data: {
            transactionId: pendingTransaction.transactionId,
            verificationStatus: 'PENDING',
            expiresAt: pendingTransaction.expiresAt,
            dailyLimit: verificationCheck.dailyLimit,
            currentSpending: verificationCheck.currentSpending,
            exceedsBy: verificationCheck.exceedsBy,
            instructions: 'Please check your email for verification instructions'
          }
        });
      }

      // Transaction is within limits, proceed normally
      serviceLogger.info('Transaction within daily limits - proceeding normally', {
        userId,
        cardId,
        amount,
        dailyLimit: verificationCheck.dailyLimit,
        currentSpending: verificationCheck.currentSpending
      });

      return next();

    } catch (error) {
      serviceLogger.error('Error intercepting transaction for verification', {
        error: error.message,
        userId: req.user?.id,
        body: req.body
      });

      // On error, proceed with normal transaction flow
      return next();
    }
  }

  /**
   * Verify a transaction and complete it
   */
  static async verifyTransaction(req, res) {
    try {
      const { token } = req.params;
      
      const result = await TransactionVerificationService.verifyTransaction(token);
      
      res.json({
        success: true,
        message: 'Transaction verified and completed successfully',
        data: result
      });

    } catch (error) {
      serviceLogger.error('Error in transaction verification', {
        error: error.message,
        token: req.params.token?.substring(0, 8) + '...'
      });

      let statusCode = 400;
      let message = error.message;

      if (error.message.includes('Invalid or expired')) {
        statusCode = 400;
        message = 'Invalid or expired verification token';
      } else if (error.message.includes('no longer pending')) {
        statusCode = 409;
        message = 'Transaction is no longer pending verification';
      } else {
        statusCode = 500;
        message = 'Error verifying transaction';
      }

      res.status(statusCode).json({
        success: false,
        message,
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get verification status for a transaction
   */
  static async getVerificationStatus(req, res) {
    try {
      const { transactionId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const { database } = require('../../shared');
      
      const result = await database.query(`
        SELECT 
          tv.id,
          tv.verification_type,
          tv.status,
          tv.attempts,
          tv.max_attempts,
          tv.expires_at,
          tv.verified_at,
          tv.created_at,
          t.status as transaction_status,
          t.amount,
          t.type,
          t.merchant_name,
          t.description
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
      const isExpired = new Date(verification.expires_at) < new Date();

      res.json({
        success: true,
        data: {
          verificationId: verification.id,
          verificationType: verification.verification_type,
          status: verification.status,
          attempts: verification.attempts,
          maxAttempts: verification.max_attempts,
          expiresAt: verification.expires_at,
          verifiedAt: verification.verified_at,
          createdAt: verification.created_at,
          isExpired,
          transaction: {
            status: verification.transaction_status,
            amount: verification.amount,
            type: verification.type,
            merchantName: verification.merchant_name,
            description: verification.description
          }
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

  /**
   * Cancel a pending verification
   */
  static async cancelVerification(req, res) {
    try {
      const { transactionId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const { database } = require('../../shared');

      // Update verification status to cancelled
      const verificationResult = await database.query(`
        UPDATE transaction_verifications 
        SET status = 'CANCELLED', updated_at = NOW()
        WHERE transaction_id = $1 
          AND user_id = $2 
          AND status = 'PENDING'
          AND verified_at IS NULL
        RETURNING id
      `, [transactionId, userId]);

      if (verificationResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No pending verification found to cancel'
        });
      }

      // Update transaction status to cancelled
      await database.query(`
        UPDATE transactions 
        SET status = 'CANCELLED', updated_at = NOW()
        WHERE id = $1 AND status = 'PENDING'
      `, [transactionId]);

      serviceLogger.info('Transaction verification cancelled', {
        transactionId,
        userId,
        verificationId: verificationResult.rows[0].id
      });

      res.json({
        success: true,
        message: 'Transaction verification cancelled successfully'
      });

    } catch (error) {
      serviceLogger.error('Error cancelling verification', {
        error: error.message,
        transactionId: req.params.transactionId,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Error cancelling verification',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get all pending verifications for a user
   */
  static async getPendingVerifications(req, res) {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const { database } = require('../../shared');

      const result = await database.query(`
        SELECT 
          tv.transaction_id,
          tv.verification_type,
          tv.status,
          tv.attempts,
          tv.max_attempts,
          tv.expires_at,
          tv.created_at,
          t.amount,
          t.type,
          t.merchant_name,
          t.description,
          c.card_number
        FROM transaction_verifications tv
        JOIN transactions t ON tv.transaction_id = t.id
        JOIN cards c ON t.account_id = c.id
        WHERE tv.user_id = $1 
          AND tv.status = 'PENDING'
          AND tv.verified_at IS NULL
          AND tv.expires_at > NOW()
        ORDER BY tv.created_at DESC
      `, [userId]);

      res.json({
        success: true,
        data: result.rows.map(row => ({
          transactionId: row.transaction_id,
          verificationType: row.verification_type,
          status: row.status,
          attempts: row.attempts,
          maxAttempts: row.max_attempts,
          expiresAt: row.expires_at,
          createdAt: row.created_at,
          transaction: {
            amount: row.amount,
            type: row.type,
            merchantName: row.merchant_name,
            description: row.description,
            cardNumber: `****${row.card_number.slice(-4)}`
          }
        }))
      });

    } catch (error) {
      serviceLogger.error('Error getting pending verifications', {
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Error getting pending verifications',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = TransactionVerificationController;