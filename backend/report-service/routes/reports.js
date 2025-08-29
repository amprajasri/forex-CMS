const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/ReportController');
const { middleware } = require('../../shared');

// Generate transaction report
router.get('/transactions', 
  middleware.authenticateToken,
  ReportController.generateTransactionReport
);

// Generate balance report
router.get('/balances', 
  middleware.authenticateToken,
  ReportController.generateBalanceReport
);

// Generate usage analytics
router.get('/analytics', 
  middleware.authenticateToken,
  ReportController.generateAnalyticsReport
);

// Generate card usage report
router.get('/card-usage', 
  middleware.authenticateToken,
  ReportController.generateCardUsageReport
);

// Get available report types
router.get('/types', 
  middleware.authenticateToken,
  ReportController.getReportTypes
);

// Download generated report
router.get('/download/:reportId', 
  middleware.authenticateToken,
  ReportController.downloadReport
);

module.exports = router;
