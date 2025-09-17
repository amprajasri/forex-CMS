/**
 * Security Configuration for transaction-service
 * Service-specific security settings and overrides
 */

const SecurityConfig = require('../../shared/SecurityConfig');

class TransactionSecurityConfig extends SecurityConfig {
  constructor(options = {}) {
    super({
      serviceName: 'transaction-service',
      rateLimitMax: 100,
      enableCompression: false,
      enableStrictCors: false,
      ...options
    });
  }

  
  // Transaction-specific validation
  getTransactionValidation() {
    return (req, res, next) => {
      if (req.body && req.body.amount) {
        const amount = parseFloat(req.body.amount);
        if (isNaN(amount) || amount <= 0 || amount > 1000000) {
          return res.status(400).json({
            error: 'Invalid amount',
            message: 'Amount must be a positive number less than 1,000,000'
          });
        }
      }
      next();
    };
  }
}

module.exports = TransactionSecurityConfig;