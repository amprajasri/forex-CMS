const { database, logger } = require('../../shared');

// Create service logger
const serviceLogger = logger.createLogger('alert-service');

class AlertController {
  // Get user alerts
  static async getUserAlerts(req, res) {
    try {
      const { userId } = req.user;
      const { page = 1, limit = 20, unread_only = false } = req.query;
      
      const offset = (page - 1) * limit;
      
      let query = `
        SELECT 
          a.id,
          a.title,
          a.message,
          a.type,
          a.priority,
          a.is_read,
          a.data,
          a.created_at
        FROM alerts a
        WHERE a.user_id = $1
      `;
      
      const params = [userId];
      
      if (unread_only === 'true') {
        query += ' AND a.is_read = false';
      }
      
      query += ' ORDER BY a.created_at DESC LIMIT $2 OFFSET $3';
      params.push(limit, offset);

      const result = await database.query(query, params);
      
      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total 
        FROM alerts 
        WHERE user_id = $1 ${unread_only === 'true' ? 'AND is_read = false' : ''}
      `;
      const countResult = await database.query(countQuery, [userId]);
      
      res.json({
        success: true,
        data: {
          alerts: result.rows,
          pagination: {
            current_page: parseInt(page),
            total_pages: Math.ceil(countResult.rows[0].total / limit),
            total_count: parseInt(countResult.rows[0].total),
            limit: parseInt(limit)
          }
        }
      });
    } catch (error) {
      serviceLogger.error('Error getting user alerts:', error);
      res.status(500).json({ error: 'Failed to get alerts' });
    }
  }

  // Create alert rule
  static async createAlertRule(req, res) {
    try {
      const { userId } = req.user;
      const { 
        name, 
        type, 
        conditions, 
        actions, 
        is_active = true 
      } = req.body;

      const query = `
        INSERT INTO alert_rules (user_id, name, type, conditions, actions, is_active)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `;

      const result = await database.query(query, [
        userId,
        name,
        type,
        JSON.stringify(conditions),
        JSON.stringify(actions),
        is_active
      ]);

      res.status(201).json({
        success: true,
        data: result.rows[0]
      });
    } catch (error) {
      serviceLogger.error('Error creating alert rule:', error);
      res.status(500).json({ error: 'Failed to create alert rule' });
    }
  }

  // Get alert rules
  static async getAlertRules(req, res) {
    try {
      const { userId } = req.user;

      const query = `
        SELECT 
          id,
          name,
          type,
          conditions,
          actions,
          is_active,
          created_at,
          updated_at
        FROM alert_rules
        WHERE user_id = $1
        ORDER BY created_at DESC
      `;

      const result = await database.query(query, [userId]);

      res.json({
        success: true,
        data: result.rows.map(rule => ({
          ...rule,
          conditions: JSON.parse(rule.conditions),
          actions: JSON.parse(rule.actions)
        }))
      });
    } catch (error) {
      serviceLogger.error('Error getting alert rules:', error);
      res.status(500).json({ error: 'Failed to get alert rules' });
    }
  }

  // Update alert rule
  static async updateAlertRule(req, res) {
    try {
      const { userId } = req.user;
      const { id } = req.params;
      const { name, type, conditions, actions, is_active } = req.body;

      const query = `
        UPDATE alert_rules 
        SET 
          name = COALESCE($2, name),
          type = COALESCE($3, type),
          conditions = COALESCE($4, conditions),
          actions = COALESCE($5, actions),
          is_active = COALESCE($6, is_active),
          updated_at = NOW()
        WHERE id = $1 AND user_id = $7
        RETURNING *
      `;

      const result = await database.query(query, [
        id,
        name,
        type,
        conditions ? JSON.stringify(conditions) : null,
        actions ? JSON.stringify(actions) : null,
        is_active,
        userId
      ]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Alert rule not found' });
      }

      res.json({
        success: true,
        data: {
          ...result.rows[0],
          conditions: JSON.parse(result.rows[0].conditions),
          actions: JSON.parse(result.rows[0].actions)
        }
      });
    } catch (error) {
      serviceLogger.error('Error updating alert rule:', error);
      res.status(500).json({ error: 'Failed to update alert rule' });
    }
  }

  // Delete alert rule
  static async deleteAlertRule(req, res) {
    try {
      const { userId } = req.user;
      const { id } = req.params;

      const query = `
        DELETE FROM alert_rules 
        WHERE id = $1 AND user_id = $2
        RETURNING id
      `;

      const result = await database.query(query, [id, userId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Alert rule not found' });
      }

      res.json({
        success: true,
        message: 'Alert rule deleted successfully'
      });
    } catch (error) {
      serviceLogger.error('Error deleting alert rule:', error);
      res.status(500).json({ error: 'Failed to delete alert rule' });
    }
  }

  // Mark alert as read
  static async markAlertAsRead(req, res) {
    try {
      const { userId } = req.user;
      const { id } = req.params;

      const query = `
        UPDATE alerts 
        SET is_read = true, read_at = NOW()
        WHERE id = $1 AND user_id = $2
        RETURNING id
      `;

      const result = await database.query(query, [id, userId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Alert not found' });
      }

      res.json({
        success: true,
        message: 'Alert marked as read'
      });
    } catch (error) {
      serviceLogger.error('Error marking alert as read:', error);
      res.status(500).json({ error: 'Failed to mark alert as read' });
    }
  }

  // Mark all alerts as read
  static async markAllAlertsAsRead(req, res) {
    try {
      const { userId } = req.user;

      const query = `
        UPDATE alerts 
        SET is_read = true, read_at = NOW()
        WHERE user_id = $1 AND is_read = false
      `;

      await database.query(query, [userId]);

      res.json({
        success: true,
        message: 'All alerts marked as read'
      });
    } catch (error) {
      serviceLogger.error('Error marking all alerts as read:', error);
      res.status(500).json({ error: 'Failed to mark all alerts as read' });
    }
  }

  // Delete alert
  static async deleteAlert(req, res) {
    try {
      const { userId } = req.user;
      const { id } = req.params;

      const query = `
        DELETE FROM alerts 
        WHERE id = $1 AND user_id = $2
        RETURNING id
      `;

      const result = await database.query(query, [id, userId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Alert not found' });
      }

      res.json({
        success: true,
        message: 'Alert deleted successfully'
      });
    } catch (error) {
      serviceLogger.error('Error deleting alert:', error);
      res.status(500).json({ error: 'Failed to delete alert' });
    }
  }

  // Get alert statistics
  static async getAlertStats(req, res) {
    try {
      const { userId } = req.user;

      const query = `
        SELECT 
          COUNT(*) as total_alerts,
          COUNT(CASE WHEN is_read = false THEN 1 END) as unread_alerts,
          COUNT(CASE WHEN priority = 'high' THEN 1 END) as high_priority,
          COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as recent_alerts
        FROM alerts
        WHERE user_id = $1
      `;

      const result = await database.query(query, [userId]);

      res.json({
        success: true,
        data: result.rows[0]
      });
    } catch (error) {
      serviceLogger.error('Error getting alert stats:', error);
      res.status(500).json({ error: 'Failed to get alert statistics' });
    }
  }

  // Test alert (for development)
  static async testAlert(req, res) {
    try {
      const { userId } = req.user;
      const { type = 'test', message = 'This is a test alert' } = req.body;

      const AlertService = require('../services/AlertService');
      
      await AlertService.createAlert({
        userId,
        title: 'Test Alert',
        message,
        type,
        priority: 'medium',
        data: { test: true }
      });

      res.json({
        success: true,
        message: 'Test alert sent successfully'
      });
    } catch (error) {
      serviceLogger.error('Error sending test alert:', error);
      res.status(500).json({ error: 'Failed to send test alert' });
    }
  }

  // Manual alert triggers and scheduler management
  static async triggerSpendingCheck(req, res) {
    try {
      const AlertSchedulerService = require('../services/AlertSchedulerService');
      const result = await AlertSchedulerService.triggerSpendingLimitCheck();
      
      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      serviceLogger.error('Error triggering spending check:', error);
      res.status(500).json({ 
        success: false,
        error: 'Failed to trigger spending check'
      });
    }
  }

  static async triggerExpiryCheck(req, res) {
    try {
      const AlertSchedulerService = require('../services/AlertSchedulerService');
      const result = await AlertSchedulerService.triggerCardExpiryCheck();
      
      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      serviceLogger.error('Error triggering expiry check:', error);
      res.status(500).json({ 
        success: false,
        error: 'Failed to trigger expiry check'
      });
    }
  }

  static async getSchedulerStatus(req, res) {
    try {
      const AlertSchedulerService = require('../services/AlertSchedulerService');
      const status = AlertSchedulerService.getSchedulerStatus();
      
      res.json({
        success: true,
        data: status
      });
    } catch (error) {
      serviceLogger.error('Error getting scheduler status:', error);
      res.status(500).json({ 
        success: false,
        error: 'Failed to get scheduler status'
      });
    }
  }

  static async cleanupAlerts(req, res) {
    try {
      const AlertSchedulerService = require('../services/AlertSchedulerService');
      const result = await AlertSchedulerService.triggerCleanupTasks();
      
      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      serviceLogger.error('Error triggering cleanup:', error);
      res.status(500).json({ 
        success: false,
        error: 'Failed to trigger cleanup'
      });
    }
  }
}

module.exports = AlertController;
