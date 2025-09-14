const express = require('express');
const { body, query } = require('express-validator');
const { authenticateToken } = require('../../shared/auth');
const EnhancedReconciliationController = require('../controllers/EnhancedReconciliationController');

const router = express.Router();

// Apply JWT verification to all routes
router.use(authenticateToken);

// Validate transaction - Main fraud detection endpoint
router.post('/validate-transaction', [
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be a positive number'),
  body('currency')
    .isLength({ min: 3, max: 3 })
    .withMessage('Currency must be a 3-letter code'),
  body('merchantName')
    .isLength({ min: 1, max: 255 })
    .withMessage('Merchant name is required'),
  body('type')
    .isIn(['purchase', 'withdrawal', 'transfer', 'payment'])
    .withMessage('Invalid transaction type'),
  body('cardNumber')
    .optional()
    .isLength({ min: 4, max: 4 })
    .withMessage('Card number should be last 4 digits only'),
  body('location')
    .optional()
    .isObject()
    .withMessage('Location must be an object'),
  body('deviceInfo')
    .optional()
    .isObject()
    .withMessage('Device info must be an object')
], EnhancedReconciliationController.validateTransaction);

// Get user transaction history with risk analysis
router.get('/transactions', [
  query('status')
    .optional()
    .isIn(['pending', 'approved', 'blocked', 'pending_verification', 'cancelled'])
    .withMessage('Invalid status'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer'),
  query('riskLevel')
    .optional()
    .isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
    .withMessage('Invalid risk level')
], EnhancedReconciliationController.getTransactionHistory);

// Get fraud detection statistics (Admin only)
router.get('/fraud-statistics', [
  query('period')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Period must be between 1 and 365 days')
], EnhancedReconciliationController.getFraudStatistics);

// Update fraud detection rules (Admin only)
router.put('/fraud-rules', [
  body('ruleType')
    .isLength({ min: 1 })
    .withMessage('Rule type is required'),
  body('isActive')
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  body('threshold')
    .isFloat({ min: 0 })
    .withMessage('Threshold must be a positive number'),
  body('severity')
    .isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
    .withMessage('Invalid severity level'),
  body('description')
    .isLength({ min: 1, max: 500 })
    .withMessage('Description is required and must be less than 500 characters')
], EnhancedReconciliationController.updateFraudRules);

module.exports = router;