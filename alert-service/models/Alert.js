const { Pool } = require('pg');
const db = require('../../shared/config/database');

class Alert {
  static async create(alertData) {
    const {
      userId,
      type,
      title,
      message,
      priority = 'MEDIUM',
      metadata = {},
      isRead = false
    } = alertData;

    const query = `
      INSERT INTO user_alerts (user_id, type, title, message, priority, metadata, is_read)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const values = [userId, type, title, message, priority, JSON.stringify(metadata), isRead];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async findById(alertId) {
    const query = 'SELECT * FROM user_alerts WHERE id = $1';
    const result = await db.query(query, [alertId]);
    return result.rows[0];
  }

  static async findByIdAndUser(alertId, userId) {
    const query = 'SELECT * FROM user_alerts WHERE id = $1 AND user_id = $2';
    const result = await db.query(query, [alertId, userId]);
    return result.rows[0];
  }

  static async getUserAlerts(userId, filters = {}) {
    let query = `
      SELECT * FROM user_alerts 
      WHERE user_id = $1
    `;
    const values = [userId];
    let paramCount = 1;

    // Add filters
    if (filters.type) {
      paramCount++;
      query += ` AND type = $${paramCount}`;
      values.push(filters.type);
    }

    if (filters.unread) {
      query += ` AND is_read = false`;
    }

    if (filters.priority) {
      paramCount++;
      query += ` AND priority = $${paramCount}`;
      values.push(filters.priority);
    }

    if (filters.startDate) {
      paramCount++;
      query += ` AND created_at >= $${paramCount}`;
      values.push(filters.startDate);
    }

    if (filters.endDate) {
      paramCount++;
      query += ` AND created_at <= $${paramCount}`;
      values.push(filters.endDate);
    }

    query += ' ORDER BY created_at DESC';

    if (filters.limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
    }

    if (filters.offset) {
      paramCount++;
      query += ` OFFSET $${paramCount}`;
      values.push(filters.offset);
    }

    const result = await db.query(query, values);
    return result.rows;
  }

  static async getUserAlertCount(userId, filters = {}) {
    let query = `
      SELECT COUNT(*) as count FROM user_alerts 
      WHERE user_id = $1
    `;
    const values = [userId];
    let paramCount = 1;

    // Add same filters as getUserAlerts
    if (filters.type) {
      paramCount++;
      query += ` AND type = $${paramCount}`;
      values.push(filters.type);
    }

    if (filters.unread) {
      query += ` AND is_read = false`;
    }

    if (filters.priority) {
      paramCount++;
      query += ` AND priority = $${paramCount}`;
      values.push(filters.priority);
    }

    if (filters.startDate) {
      paramCount++;
      query += ` AND created_at >= $${paramCount}`;
      values.push(filters.startDate);
    }

    if (filters.endDate) {
      paramCount++;
      query += ` AND created_at <= $${paramCount}`;
      values.push(filters.endDate);
    }

    const result = await db.query(query, values);
    return parseInt(result.rows[0].count);
  }

  static async getUnreadCount(userId) {
    const query = 'SELECT COUNT(*) as count FROM user_alerts WHERE user_id = $1 AND is_read = false';
    const result = await db.query(query, [userId]);
    return parseInt(result.rows[0].count);
  }

  static async markAsRead(alertId) {
    const query = `
      UPDATE user_alerts 
      SET is_read = true, updated_at = NOW() 
      WHERE id = $1
      RETURNING *
    `;
    const result = await db.query(query, [alertId]);
    return result.rows[0];
  }

  static async markAllAsRead(userId) {
    const query = `
      UPDATE user_alerts 
      SET is_read = true, updated_at = NOW() 
      WHERE user_id = $1 AND is_read = false
    `;
    await db.query(query, [userId]);
  }

  static async delete(alertId) {
    const query = 'DELETE FROM user_alerts WHERE id = $1';
    await db.query(query, [alertId]);
  }

  static async clearAll(userId) {
    const query = 'DELETE FROM user_alerts WHERE user_id = $1';
    await db.query(query, [userId]);
  }

  static async getRecentSecurityAlerts(userId, hours = 24) {
    const query = `
      SELECT * FROM user_alerts 
      WHERE user_id = $1 
        AND type = 'SECURITY' 
        AND created_at >= NOW() - INTERVAL '${hours} hours'
      ORDER BY created_at DESC
    `;
    const result = await db.query(query, [userId]);
    return result.rows;
  }

  static async createSystemAlert(type, title, message, userIds = []) {
    if (userIds.length === 0) {
      // Broadcast to all users
      const query = `
        INSERT INTO user_alerts (user_id, type, title, message, priority)
        SELECT id, $1, $2, $3, 'MEDIUM' FROM users
        RETURNING *
      `;
      const result = await db.query(query, [type, title, message]);
      return result.rows;
    } else {
      // Send to specific users
      const alerts = [];
      for (const userId of userIds) {
        const alert = await this.create({
          userId,
          type,
          title,
          message,
          priority: 'MEDIUM'
        });
        alerts.push(alert);
      }
      return alerts;
    }
  }

  static async getAlertsByType(userId, type, limit = 10) {
    const query = `
      SELECT * FROM user_alerts 
      WHERE user_id = $1 AND type = $2
      ORDER BY created_at DESC
      LIMIT $3
    `;
    const result = await db.query(query, [userId, type, limit]);
    return result.rows;
  }
}

module.exports = Alert;
