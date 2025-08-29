const express = require('express');
const router = express.Router();
const AlertController = require('../controllers/AlertController');
const { middleware } = require('../../shared');

// Get user alerts
router.get('/', 
  middleware.authenticateToken,
  AlertController.getUserAlerts
);

// Create new alert rule
router.post('/rules', 
  middleware.authenticateToken,
  AlertController.createAlertRule
);

// Get alert rules
router.get('/rules', 
  middleware.authenticateToken,
  AlertController.getAlertRules
);

// Update alert rule
router.put('/rules/:id', 
  middleware.authenticateToken,
  AlertController.updateAlertRule
);

// Delete alert rule
router.delete('/rules/:id', 
  middleware.authenticateToken,
  AlertController.deleteAlertRule
);

// Mark alert as read
router.patch('/:id/read', 
  middleware.authenticateToken,
  AlertController.markAlertAsRead
);

// Mark all alerts as read
router.patch('/read-all', 
  middleware.authenticateToken,
  AlertController.markAllAlertsAsRead
);

// Delete alert
router.delete('/:id', 
  middleware.authenticateToken,
  AlertController.deleteAlert
);

// Get alert statistics
router.get('/stats', 
  middleware.authenticateToken,
  AlertController.getAlertStats
);

// Test alert (for development)
router.post('/test', 
  middleware.authenticateToken,
  AlertController.testAlert
);

module.exports = router;
