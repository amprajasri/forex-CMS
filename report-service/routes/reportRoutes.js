const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/ReportController');
const { authenticateToken } = require('../../shared/middleware/auth');

// Get user reports
router.get('/', authenticateToken, ReportController.getUserReports);

// Generate new report
router.post('/generate', authenticateToken, ReportController.generateReport);

// Get report status
router.get('/:reportId/status', authenticateToken, ReportController.getReportStatus);

// Download report
router.get('/:reportId/download', authenticateToken, ReportController.downloadReport);

// Delete report
router.delete('/:reportId', authenticateToken, ReportController.deleteReport);

// Get available report types
router.get('/types', authenticateToken, ReportController.getReportTypes);

// Get report preview (first few rows)
router.get('/:reportId/preview', authenticateToken, ReportController.getReportPreview);

module.exports = router;
