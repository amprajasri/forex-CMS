const express = require('express');
const router = express.Router();
const AlertController = require('../controllers/AlertController');
const { auth } = require('../../shared');

// Get user alerts
router.get('/', 
  auth.authenticateToken,
  AlertController.getUserAlerts
);

// Create new alert rule
router.post('/rules', 
  auth.authenticateToken,
  AlertController.createAlertRule
);

// Get alert rules
router.get('/rules', 
  auth.authenticateToken,
  AlertController.getAlertRules
);

// Update alert rule
router.put('/rules/:id', 
  auth.authenticateToken,
  AlertController.updateAlertRule
);

// Delete alert rule
router.delete('/rules/:id', 
  auth.authenticateToken,
  AlertController.deleteAlertRule
);

// Mark alert as read
router.patch('/:id/read', 
  auth.authenticateToken,
  AlertController.markAlertAsRead
);

// Mark all alerts as read
router.patch('/read-all', 
  auth.authenticateToken,
  AlertController.markAllAlertsAsRead
);

// Delete alert
router.delete('/:id', 
  auth.authenticateToken,
  AlertController.deleteAlert
);

// Get alert statistics
router.get('/stats', 
  auth.authenticateToken,
  AlertController.getAlertStats
);

// Test alert (for development)
router.post('/test', 
  auth.authenticateToken,
  AlertController.testAlert
);

// Alert scheduler management endpoints
router.post('/trigger/spending-check', 
  auth.authenticateToken,
  AlertController.triggerSpendingCheck
);

router.post('/trigger/expiry-check', 
  auth.authenticateToken,
  AlertController.triggerExpiryCheck
);

router.get('/scheduler/status', 
  auth.authenticateToken,
  AlertController.getSchedulerStatus
);

router.post('/cleanup', 
  auth.authenticateToken,
  AlertController.cleanupAlerts
);

module.exports = router;
