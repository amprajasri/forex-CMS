const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/ReportController');
const { auth } = require('../../shared');

// DEBUG ROUTE - Remove in production
router.get('/debug', ReportController.debugTransactions);

// TEST ROUTE - Remove after testing
router.get('/test-dashboard', ReportController.testDashboard);

// Dashboard Analytics Routes
router.get('/dashboard', 
  auth.authenticateToken,
  ReportController.getDashboardData
);

router.get('/trends/transactions', 
  auth.authenticateToken,
  ReportController.getTransactionTrends
);

router.get('/distribution/currency', 
  auth.authenticateToken,
  ReportController.getCurrencyDistribution
);

router.get('/analysis/spending', 
  auth.authenticateToken,
  ReportController.getSpendingAnalysis
);

router.get('/comparison/monthly', 
  auth.authenticateToken,
  ReportController.getMonthlyComparison
);

// User Profile Reports
router.get('/profile', 
  auth.authenticateToken,
  ReportController.getUserProfileReport
);

router.get('/transactions/history', 
  auth.authenticateToken,
  ReportController.getTransactionHistory
);

// PDF Generation
router.post('/generate/pdf', 
  auth.authenticateToken,
  ReportController.generatePDFReport
);

// Excel Generation
router.post('/excel', 
  auth.authenticateToken,
  ReportController.generateExcelReport
);

router.get('/download/:fileName', 
  auth.authenticateToken,
  ReportController.downloadReport
);

// Email Reports
router.post('/email/send', 
  auth.authenticateToken,
  ReportController.sendEmailReport
);

// Exchange Rate Analytics
router.get('/exchange-rates/analysis', 
  auth.authenticateToken,
  ReportController.getExchangeRateAnalysis
);

// Admin Routes
router.get('/admin/system-analytics', 
  auth.authenticateToken,
  ReportController.getSystemAnalytics
);

// Legacy Routes (for backward compatibility)
router.get('/transactions', 
  auth.authenticateToken,
  ReportController.generateTransactionReport
);

router.get('/balances', 
  auth.authenticateToken,
  ReportController.generateBalanceReport
);

router.get('/analytics', 
  auth.authenticateToken,
  ReportController.generateAnalyticsReport
);

router.get('/card-usage', 
  auth.authenticateToken,
  ReportController.generateCardUsageReport
);

router.get('/types', 
  auth.authenticateToken,
  ReportController.getReportTypes
);

module.exports = router;
