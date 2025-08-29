const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/ReportController');
const { auth } = require('../../shared');

// Generate transaction report
router.get('/transactions', 
  auth.authenticateToken,
  ReportController.generateTransactionReport
);

// Generate balance report
router.get('/balances', 
  auth.authenticateToken,
  ReportController.generateBalanceReport
);

// Generate usage analytics
router.get('/analytics', 
  auth.authenticateToken,
  ReportController.generateAnalyticsReport
);

// Generate card usage report
router.get('/card-usage', 
  auth.authenticateToken,
  ReportController.generateCardUsageReport
);

// Get available report types
router.get('/types', 
  auth.authenticateToken,
  ReportController.getReportTypes
);

// Download generated report
router.get('/download/:reportId', 
  auth.authenticateToken,
  ReportController.downloadReport
);

module.exports = router;
