const axios = require('axios');
const { logger } = require('../../shared');

const serviceLogger = logger.createLogger('transaction-verification-middleware');

// Middleware to intercept transactions and check if they require verification
const verificationMiddleware = async (req, res, next) => {
  try {
    // Only apply to transaction creation/processing endpoints
    const isTransactionEndpoint = req.path.includes('/transactions') && 
                                  (req.method === 'POST' || req.method === 'PUT');
    
    if (!isTransactionEndpoint) {
      return next();
    }

    const { amount, card_id, transaction_type } = req.body;

    // Skip verification for certain transaction types
    const skipVerificationTypes = ['REFUND', 'REVERSAL', 'ADJUSTMENT'];
    if (skipVerificationTypes.includes(transaction_type)) {
      return next();
    }

    // Check if transaction requires verification
    const reconciliationServiceUrl = process.env.RECONCILIATION_SERVICE_URL || 'http://localhost:3006';
    
    const checkResponse = await axios.post(
      `${reconciliationServiceUrl}/api/transaction-verification/check`,
      {
        card_id,
        amount,
        transaction_type
      },
      {
        headers: {
          'Authorization': req.headers.authorization,
          'Content-Type': 'application/json'
        },
        timeout: 5000
      }
    );

    const { requiresVerification } = checkResponse.data;

    if (requiresVerification) {
      serviceLogger.info('Transaction requires verification', {
        card_id,
        amount,
        transaction_type,
        user_id: req.user?.id
      });

      // Create pending transaction instead of processing immediately
      const createPendingResponse = await axios.post(
        `${reconciliationServiceUrl}/api/transaction-verification/create-pending`,
        {
          card_id,
          amount,
          transaction_type,
          description: req.body.description,
          merchant_details: req.body.merchant_details,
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
            'Authorization': req.headers.authorization,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      const { transaction_id, verification_id } = createPendingResponse.data;

      // Return pending status instead of processing
      return res.status(202).json({
        success: true,
        message: 'Transaction requires verification. A verification email has been sent.',
        data: {
          transaction_id,
          verification_id,
          status: 'PENDING_VERIFICATION',
          amount,
          requires_verification: true,
          verification_expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString() // 30 minutes
        }
      });
    }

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
      message: 'Error checking transaction verification requirements',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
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