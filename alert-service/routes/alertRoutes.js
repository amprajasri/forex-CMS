const express = require('express');
const router = express.Router();
const AlertController = require('../controllers/AlertController');
const { authenticateToken } = require('../../shared/middleware/auth');

// Get user alerts with filtering and pagination
router.get('/', authenticateToken, AlertController.getUserAlerts);

// Get unread alerts count
router.get('/unread-count', authenticateToken, AlertController.getUnreadCount);

// Mark alert as read
router.patch('/:alertId/read', authenticateToken, AlertController.markAsRead);

// Mark all alerts as read
router.patch('/mark-all-read', authenticateToken, AlertController.markAllAsRead);

// Delete specific alert
router.delete('/:alertId', authenticateToken, AlertController.deleteAlert);

// Clear all alerts
router.delete('/', authenticateToken, AlertController.clearAllAlerts);

// Create manual alert (admin only)
router.post('/', authenticateToken, AlertController.createAlert);

// Get alert details
router.get('/:alertId', authenticateToken, AlertController.getAlertDetails);

module.exports = router;
