const express = require('express');
const { authenticateToken } = require('../../shared/auth');
const { logger } = require('../../shared');
const { database } = require('../../shared');
const EmailVerificationService = require('../services/EmailVerificationService');

const router = express.Router();
const routeLogger = logger.createLogger('verification-routes');

// Verify transaction via email link (public endpoint - uses verification token)
router.get('/verify/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const { action } = req.query; // 'verify' or 'deny'

    // Get verification record by token
    const verificationQuery = `
      SELECT tv.*, t.amount, t.currency, t.merchant_name, t.type, t.user_id
      FROM transaction_verifications tv
      LEFT JOIN transactions t ON tv.transaction_id = t.id
      WHERE tv.verification_token = $1 AND tv.status = 'pending'
    `;
    
    const verificationResult = await database.query(verificationQuery, [token]);
    
    if (verificationResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or expired verification token'
      });
    }

    const verification = verificationResult.rows[0];

    // Check if token is expired (30 minutes)
    const tokenAge = Date.now() - new Date(verification.created_at).getTime();
    const maxAge = 30 * 60 * 1000; // 30 minutes in milliseconds

    if (tokenAge > maxAge) {
      // Update verification status to expired
      await database.query(
        'UPDATE transaction_verifications SET status = $1, verified_at = NOW() WHERE id = $2',
        ['expired', verification.id]
      );

      return res.status(410).json({
        success: false,
        message: 'Verification token has expired. Please contact support.'
      });
    }

    let verificationStatus;
    let message;

    if (action === 'verify') {
      verificationStatus = 'verified';
      message = 'Transaction verified successfully. Processing payment...';

      // Update transaction status to approved
      if (verification.transaction_id) {
        await database.query(
          'UPDATE transactions SET status = $1, verified_at = NOW() WHERE id = $2',
          ['approved', verification.transaction_id]
        );
      }

      routeLogger.info('Transaction verified by user', {
        verificationId: verification.id,
        transactionId: verification.transaction_id,
        userId: verification.user_id,
        amount: verification.amount
      });

    } else if (action === 'deny') {
      verificationStatus = 'denied';
      message = 'Transaction blocked successfully. Your account is secure.';

      // Update transaction status to blocked
      if (verification.transaction_id) {
        await database.query(
          'UPDATE transactions SET status = $1, blocked_at = NOW(), block_reason = $2 WHERE id = $3',
          ['blocked', 'User denied verification', verification.transaction_id]
        );
      }

      // Log potential fraud attempt
      routeLogger.warn('Transaction denied by user - potential fraud', {
        verificationId: verification.id,
        transactionId: verification.transaction_id,
        userId: verification.user_id,
        amount: verification.amount,
        riskScore: verification.risk_score
      });

    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Must be "verify" or "deny".'
      });
    }

    // Update verification record
    await database.query(
      'UPDATE transaction_verifications SET status = $1, verified_at = NOW(), verification_method = $2 WHERE id = $3',
      [verificationStatus, 'email_link', verification.id]
    );

    // Send confirmation email
    try {
      await EmailVerificationService.sendVerificationConfirmation(
        verification.id,
        verificationStatus,
        {
          amount: verification.amount,
          currency: verification.currency,
          merchantName: verification.merchant_name,
          type: verification.type
        }
      );
    } catch (emailError) {
      routeLogger.error('Failed to send confirmation email:', emailError);
      // Continue with success response even if email fails
    }

    // Return success with redirect info for frontend
    res.json({
      success: true,
      message: message,
      verification: {
        id: verification.id,
        status: verificationStatus,
        transactionId: verification.transaction_id,
        amount: verification.amount,
        currency: verification.currency,
        verifiedAt: new Date().toISOString()
      },
      redirectUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verification-complete?status=${verificationStatus}`
    });

  } catch (error) {
    routeLogger.error('Error processing verification:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error processing verification'
    });
  }
});

// Get verification status (authenticated endpoint)
router.get('/status/:verificationId', authenticateToken, async (req, res) => {
  try {
    const { verificationId } = req.params;
    const userId = req.user.id;

    const query = `
      SELECT tv.*, t.amount, t.currency, t.merchant_name, t.type, t.status as transaction_status
      FROM transaction_verifications tv
      LEFT JOIN transactions t ON tv.transaction_id = t.id
      WHERE tv.id = $1 AND tv.user_id = $2
    `;

    const result = await database.query(query, [verificationId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Verification not found'
      });
    }

    const verification = result.rows[0];

    res.json({
      success: true,
      verification: {
        id: verification.id,
        status: verification.status,
        riskScore: verification.risk_score,
        verificationReason: verification.verification_reason,
        createdAt: verification.created_at,
        verifiedAt: verification.verified_at,
        expiresAt: new Date(new Date(verification.created_at).getTime() + 30 * 60 * 1000),
        transaction: {
          id: verification.transaction_id,
          amount: verification.amount,
          currency: verification.currency,
          merchantName: verification.merchant_name,
          type: verification.type,
          status: verification.transaction_status
        }
      }
    });

  } catch (error) {
    routeLogger.error('Error getting verification status:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving verification status'
    });
  }
});

// Get user's pending verifications (authenticated endpoint)
router.get('/pending', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const query = `
      SELECT tv.*, t.amount, t.currency, t.merchant_name, t.type
      FROM transaction_verifications tv
      LEFT JOIN transactions t ON tv.transaction_id = t.id
      WHERE tv.user_id = $1 AND tv.status = 'pending'
      ORDER BY tv.created_at DESC
    `;

    const result = await database.query(query, [userId]);

    const pendingVerifications = result.rows.map(row => ({
      id: row.id,
      riskScore: row.risk_score,
      verificationReason: row.verification_reason,
      createdAt: row.created_at,
      expiresAt: new Date(new Date(row.created_at).getTime() + 30 * 60 * 1000),
      transaction: {
        id: row.transaction_id,
        amount: row.amount,
        currency: row.currency,
        merchantName: row.merchant_name,
        type: row.type
      }
    }));

    res.json({
      success: true,
      pendingVerifications: pendingVerifications,
      count: pendingVerifications.length
    });

  } catch (error) {
    routeLogger.error('Error getting pending verifications:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving pending verifications'
    });
  }
});

// Resend verification email (authenticated endpoint)
router.post('/resend/:verificationId', authenticateToken, async (req, res) => {
  try {
    const { verificationId } = req.params;
    const userId = req.user.id;

    // Get verification details
    const query = `
      SELECT tv.*, t.amount, t.currency, t.merchant_name, t.type, t.user_id
      FROM transaction_verifications tv
      LEFT JOIN transactions t ON tv.transaction_id = t.id
      WHERE tv.id = $1 AND tv.user_id = $2 AND tv.status = 'pending'
    `;

    const result = await database.query(query, [verificationId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Verification not found or already processed'
      });
    }

    const verification = result.rows[0];

    // Check if verification is still valid (not expired)
    const tokenAge = Date.now() - new Date(verification.created_at).getTime();
    const maxAge = 30 * 60 * 1000; // 30 minutes

    if (tokenAge > maxAge) {
      return res.status(410).json({
        success: false,
        message: 'Verification has expired. Please initiate a new transaction.'
      });
    }

    // Generate validation result object for email
    const validationResult = {
      verificationReason: verification.verification_reason,
      riskScore: verification.risk_score,
      triggeredRules: [] // Could be retrieved from database if stored
    };

    // Resend verification email
    await EmailVerificationService.sendVerificationEmail(
      verification.verification_token,
      {
        userId: verification.user_id,
        amount: verification.amount,
        currency: verification.currency,
        merchantName: verification.merchant_name,
        type: verification.type
      },
      validationResult
    );

    routeLogger.info('Verification email resent', {
      verificationId: verification.id,
      userId: userId
    });

    res.json({
      success: true,
      message: 'Verification email resent successfully'
    });

  } catch (error) {
    routeLogger.error('Error resending verification email:', error);
    res.status(500).json({
      success: false,
      message: 'Error resending verification email'
    });
  }
});

// Cancel verification (authenticated endpoint) - for user-initiated cancellation
router.post('/cancel/:verificationId', authenticateToken, async (req, res) => {
  try {
    const { verificationId } = req.params;
    const userId = req.user.id;

    // Update verification status to cancelled
    const updateResult = await database.query(
      'UPDATE transaction_verifications SET status = $1, verified_at = NOW() WHERE id = $2 AND user_id = $3 AND status = $4',
      ['cancelled', verificationId, userId, 'pending']
    );

    if (updateResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Verification not found or already processed'
      });
    }

    // Also cancel the associated transaction
    await database.query(
      'UPDATE transactions SET status = $1, blocked_at = NOW(), block_reason = $2 WHERE id = (SELECT transaction_id FROM transaction_verifications WHERE id = $3)',
      ['cancelled', 'User cancelled verification', verificationId]
    );

    routeLogger.info('Verification cancelled by user', {
      verificationId: verificationId,
      userId: userId
    });

    res.json({
      success: true,
      message: 'Verification cancelled successfully'
    });

  } catch (error) {
    routeLogger.error('Error cancelling verification:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling verification'
    });
  }
});

module.exports = router;