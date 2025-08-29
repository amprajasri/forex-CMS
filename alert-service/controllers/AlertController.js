const Alert = require('../models/Alert');
const FraudDetectionService = require('../services/FraudDetectionService');
const NotificationService = require('../services/NotificationService');
const { broadcastAlert } = require('../services/websocketService');
const logger = require('../../shared/utils/logger');

class AlertController {
  // Get user alerts with filtering and pagination
  static async getUserAlerts(req, res) {
    try {
      const userId = req.user.id;
      const { 
        page = 1, 
        limit = 10, 
        type, 
        unread,
        priority,
        startDate,
        endDate 
      } = req.query;

      const offset = (page - 1) * limit;
      const alerts = await Alert.getUserAlerts(userId, {
        limit: parseInt(limit),
        offset,
        type,
        unread: unread === 'true',
        priority,
        startDate,
        endDate
      });

      const totalCount = await Alert.getUserAlertCount(userId, {
        type,
        unread: unread === 'true',
        priority,
        startDate,
        endDate
      });

      const unreadCount = await Alert.getUnreadCount(userId);

      res.status(200).json({
        alerts,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: parseInt(limit)
        },
        unreadCount
      });
    } catch (error) {
      logger.error('Error fetching user alerts:', error);
      res.status(500).json({ message: 'Failed to fetch alerts' });
    }
  }

  // Get unread alerts count
  static async getUnreadCount(req, res) {
    try {
      const userId = req.user.id;
      const count = await Alert.getUnreadCount(userId);
      res.status(200).json({ count });
    } catch (error) {
      logger.error('Error fetching unread count:', error);
      res.status(500).json({ message: 'Failed to fetch unread count' });
    }
  }

  // Mark alert as read
  static async markAsRead(req, res) {
    try {
      const { alertId } = req.params;
      const userId = req.user.id;

      const alert = await Alert.findByIdAndUser(alertId, userId);
      if (!alert) {
        return res.status(404).json({ message: 'Alert not found' });
      }

      await Alert.markAsRead(alertId);
      const updatedAlert = await Alert.findById(alertId);

      res.status(200).json({ alert: updatedAlert });
    } catch (error) {
      logger.error('Error marking alert as read:', error);
      res.status(500).json({ message: 'Failed to mark alert as read' });
    }
  }

  // Mark all alerts as read
  static async markAllAsRead(req, res) {
    try {
      const userId = req.user.id;
      await Alert.markAllAsRead(userId);
      res.status(200).json({ message: 'All alerts marked as read' });
    } catch (error) {
      logger.error('Error marking all alerts as read:', error);
      res.status(500).json({ message: 'Failed to mark all alerts as read' });
    }
  }

  // Delete specific alert
  static async deleteAlert(req, res) {
    try {
      const { alertId } = req.params;
      const userId = req.user.id;

      const alert = await Alert.findByIdAndUser(alertId, userId);
      if (!alert) {
        return res.status(404).json({ message: 'Alert not found' });
      }

      await Alert.delete(alertId);
      res.status(200).json({ message: 'Alert deleted successfully' });
    } catch (error) {
      logger.error('Error deleting alert:', error);
      res.status(500).json({ message: 'Failed to delete alert' });
    }
  }

  // Clear all alerts
  static async clearAllAlerts(req, res) {
    try {
      const userId = req.user.id;
      await Alert.clearAll(userId);
      res.status(200).json({ message: 'All alerts cleared successfully' });
    } catch (error) {
      logger.error('Error clearing all alerts:', error);
      res.status(500).json({ message: 'Failed to clear all alerts' });
    }
  }

  // Create manual alert (admin only)
  static async createAlert(req, res) {
    try {
      const { 
        userId, 
        type, 
        title, 
        message, 
        priority = 'MEDIUM',
        metadata = {}
      } = req.body;

      // Check if user is admin
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ message: 'Access denied' });
      }

      const alertData = {
        userId,
        type,
        title,
        message,
        priority,
        metadata,
        isRead: false
      };

      const alert = await Alert.create(alertData);

      // Send notification
      await NotificationService.sendNotification(userId, {
        title,
        message,
        type: 'ALERT'
      });

      // Broadcast to connected users
      broadcastAlert(userId, alert);

      res.status(201).json({ alert });
    } catch (error) {
      logger.error('Error creating alert:', error);
      res.status(500).json({ message: 'Failed to create alert' });
    }
  }

  // Get alert details
  static async getAlertDetails(req, res) {
    try {
      const { alertId } = req.params;
      const userId = req.user.id;

      const alert = await Alert.findByIdAndUser(alertId, userId);
      if (!alert) {
        return res.status(404).json({ message: 'Alert not found' });
      }

      res.status(200).json({ alert });
    } catch (error) {
      logger.error('Error fetching alert details:', error);
      res.status(500).json({ message: 'Failed to fetch alert details' });
    }
  }

  // Process transaction for fraud detection
  static async processTransaction(transactionData) {
    try {
      const fraudResult = await FraudDetectionService.analyzeTransaction(transactionData);
      
      if (fraudResult.isSuspicious) {
        const alertData = {
          userId: transactionData.userId,
          type: 'SECURITY',
          title: 'Suspicious Transaction Detected',
          message: `A potentially fraudulent transaction of ${transactionData.amount} ${transactionData.currency} was detected. Risk score: ${fraudResult.riskScore}/100`,
          priority: fraudResult.riskScore > 80 ? 'HIGH' : 'MEDIUM',
          metadata: {
            transactionId: transactionData.id,
            riskScore: fraudResult.riskScore,
            riskFactors: fraudResult.riskFactors
          }
        };

        const alert = await Alert.create(alertData);

        // Send immediate notification for high-risk transactions
        if (fraudResult.riskScore > 80) {
          await NotificationService.sendUrgentNotification(transactionData.userId, {
            title: alertData.title,
            message: alertData.message,
            type: 'SECURITY_ALERT'
          });
        }

        // Broadcast alert
        broadcastAlert(transactionData.userId, alert);

        return alert;
      }

      return null;
    } catch (error) {
      logger.error('Error processing transaction for fraud detection:', error);
      throw error;
    }
  }
}

module.exports = AlertController;
