const axios = require('axios');
const { logger } = require('../../shared');

const serviceLogger = logger.createLogger('transaction-verification-middleware');

// Middleware to intercept transactions and check if they require verification
const verificationMiddleware = async (req, res, next) => {
  try {
    // Log all requests for debugging
    serviceLogger.info('Verification middleware called', {
      method: req.method,
      path: req.path,
      body: req.body
    });

    // Only apply to transaction creation/processing endpoints
    // Check originalUrl to see the full route path
    const isTransactionCreation = req.originalUrl.includes('/api/transactions') && req.method === 'POST';
    const isCardLoading = req.originalUrl.includes('/load') && req.method === 'POST';
    const isTransactionUpdate = req.originalUrl.includes('/api/transactions') && req.method === 'PUT';
    
    const isTransactionEndpoint = isTransactionCreation || isCardLoading || isTransactionUpdate;
    
    if (!isTransactionEndpoint) {
      serviceLogger.info('Skipping verification - not a transaction endpoint', {
        path: req.path,
        method: req.method,
        originalUrl: req.originalUrl
      });
      return next();
    }

    const { amount, cardId, transactionType } = req.body;
    serviceLogger.info('Processing transaction for verification check', {
      amount,
      cardId,
      transactionType
    });

    // Skip verification for certain transaction types
    const skipVerificationTypes = ['REFUND', 'REVERSAL', 'ADJUSTMENT'];
    if (skipVerificationTypes.includes(transactionType)) {
      serviceLogger.info('Skipping verification for transaction type', { transactionType });
      return next();
    }

    // Check if transaction requires verification
    const reconciliationServiceUrl = process.env.RECONCILIATION_SERVICE_URL || 'http://localhost:3006';
    
    serviceLogger.info('Calling reconciliation service for verification check', {
      url: `${reconciliationServiceUrl}/api/transaction-verification/check`,
      payload: { card_id: cardId, amount, transaction_type: transactionType }
    });
    
    const checkResponse = await axios.post(
      `${reconciliationServiceUrl}/api/transaction-verification/check`,
      {
        card_id: cardId,
        amount,
        transaction_type: transactionType
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 5000
      }
    );

    serviceLogger.info('Reconciliation service response', {
      requiresVerification: checkResponse.data.requiresVerification,
      dailyLimit: checkResponse.data.dailyLimit,
      todayTotal: checkResponse.data.todayTotal
    });

    const { requiresVerification } = checkResponse.data;

    if (requiresVerification) {
      serviceLogger.info('Transaction requires verification', {
        card_id: cardId,
        amount,
        transaction_type: transactionType,
        user_id: req.user?.id
      });

      // Create pending transaction instead of processing immediately
      const createPendingResponse = await axios.post(
        `${reconciliationServiceUrl}/api/transaction-verification/create-pending`,
        {
          card_id: cardId,
          amount,
          transaction_type: transactionType,
          description: req.body.description,
          merchant_details: req.body.merchantName,
          metadata: {
            ...req.body,
            original_request_headers: {
              'user-agent': req.get('User-Agent'),
              'x-forwarded-for': req.get('X-Forwarded-For') || req.ip
            }
          }
        },
        {
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      const { transaction_id, verification_id } = createPendingResponse.data;

      serviceLogger.info('Pending transaction created, returning verification response', {
        transaction_id,
        verification_id
      });

      // Return pending status instead of processing
      return res.status(202).json({
        success: true,
        message: 'Transaction amount exceeds your daily limit and has been placed on hold. Please check your email and approve the transaction to proceed.',
        data: {
          transaction_id,
          verification_id,
          status: 'PENDING_VERIFICATION',
          amount,
          requires_verification: true,
          verification_expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
          daily_limit_exceeded: true,
          instruction: 'A verification email has been sent to your registered email address. Please click the approve button in the email to complete your transaction.'
        }
      });
    }

    serviceLogger.info('Transaction does not require verification, proceeding with normal processing');
    // If no verification required, continue with normal processing
    next();

  } catch (error) {
    serviceLogger.error('Error in verification middleware', {
      error: error.message,
      stack: error.stack,
      url: req.url,
      method: req.method
    });

    // If reconciliation service is down, log warning but continue with transaction
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      serviceLogger.warn('Reconciliation service unavailable, processing transaction without verification', {
        error: error.message
      });
      return next();
    }

    // For other errors, return error response
    res.status(500).json({
      success: false,
      message: 'Unable to process transaction due to verification system error. Please try again in a few moments.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Verification service temporarily unavailable'
    });
  }
};

// Utility function to check if a user has pending verifications
const checkPendingVerifications = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return next();
    }

    const reconciliationServiceUrl = process.env.RECONCILIATION_SERVICE_URL || 'http://localhost:3006';
    
    const response = await axios.get(
      `${reconciliationServiceUrl}/api/transaction-verification/pending/${userId}`,
      {
        headers: {
          'Authorization': req.headers.authorization
        },
        timeout: 3000
      }
    );

    // Add pending verifications to request object for use in response
    req.pendingVerifications = response.data.pending_verifications || [];
    
    next();

  } catch (error) {
    serviceLogger.error('Error checking pending verifications', {
      error: error.message,
      user_id: req.user?.id
    });
    
    // Don't block the request if we can't check pending verifications
    req.pendingVerifications = [];
    next();
  }
};

module.exports = {
  verificationMiddleware,
  checkPendingVerifications
};