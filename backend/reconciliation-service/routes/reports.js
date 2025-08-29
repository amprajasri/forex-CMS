const express = require('express');
const { query, param } = require('express-validator');
const ReportController = require('../controllers/ReportController');
const { auth } = require('../../shared');

const router = express.Router();

// Middleware to authenticate all report routes
router.use(auth.authenticateToken);

// GET /api/reports/reconciliation-summary - Get reconciliation summary report
router.get('/reconciliation-summary',
  [
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('currency').optional().isLength({ min: 3, max: 3 }),
    query('format').optional().isIn(['json', 'csv', 'pdf'])
  ],
  ReportController.getReconciliationSummary
);

// GET /api/reports/discrepancy-report - Get discrepancy report
router.get('/discrepancy-report',
  [
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('currency').optional().isLength({ min: 3, max: 3 }),
    query('minAmount').optional().isFloat({ min: 0 }),
    query('discrepancyType').optional().isIn(['AMOUNT_HIGHER', 'AMOUNT_LOWER', 'MISSING_INTERNAL', 'MISSING_EXTERNAL']),
    query('format').optional().isIn(['json', 'csv', 'pdf'])
  ],
  ReportController.getDiscrepancyReport
);

// GET /api/reports/batch-performance - Get batch performance report
router.get('/batch-performance',
  [
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('format').optional().isIn(['json', 'csv', 'pdf'])
  ],
  ReportController.getBatchPerformanceReport
);

// GET /api/reports/trending-analysis - Get trending analysis report
router.get('/trending-analysis',
  [
    query('period').optional().isIn(['daily', 'weekly', 'monthly']),
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('currency').optional().isLength({ min: 3, max: 3 }),
    query('format').optional().isIn(['json', 'csv'])
  ],
  ReportController.getTrendingAnalysis
);

// GET /api/reports/exception-report - Get exception report
router.get('/exception-report',
  [
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('exceptionType').optional().isIn(['HIGH_DISCREPANCY', 'LONG_UNMATCHED', 'SUSPICIOUS_PATTERN']),
    query('format').optional().isIn(['json', 'csv'])
  ],
  ReportController.getExceptionReport
);

// GET /api/reports/batch/:id/detailed - Get detailed batch report
router.get('/batch/:id/detailed',
  [
    param('id').isUUID(),
    query('format').optional().isIn(['json', 'csv', 'pdf'])
  ],
  ReportController.getDetailedBatchReport
);

module.exports = router;
