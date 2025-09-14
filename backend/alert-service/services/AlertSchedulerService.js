const cron = require('node-cron');
const { logger } = require('../../shared');
const SpendingAlertService = require('./SpendingAlertService');
const CardExpiryAlertService = require('./CardExpiryAlertService');

class AlertSchedulerService {
  static serviceLogger = logger.createLogger('alert-scheduler-service');
  static isInitialized = false;

  static initialize() {
    if (this.isInitialized) {
      this.serviceLogger.warn('Alert scheduler already initialized');
      return;
    }

    this.serviceLogger.info('Initializing alert scheduler service');
    
    // Schedule spending limit checks - runs every hour
    this.scheduleSpendingLimitChecks();
    
    // Schedule card expiry checks - runs twice daily
    this.scheduleCardExpiryChecks();
    
    // Schedule cleanup of old alert tracking records - runs daily
    this.scheduleCleanupTasks();
    
    this.isInitialized = true;
    this.serviceLogger.info('Alert scheduler service initialized successfully');
  }

  // Schedule spending limit checks every hour
  static scheduleSpendingLimitChecks() {
    // Run every hour at minute 0
    cron.schedule('0 * * * *', async () => {
      try {
        this.serviceLogger.info('Starting scheduled spending limit check');
        await SpendingAlertService.checkAllSpendingLimits();
        this.serviceLogger.info('Completed scheduled spending limit check');
      } catch (error) {
        this.serviceLogger.error('Error in scheduled spending limit check:', error);
      }
    }, {
      timezone: process.env.TIMEZONE || 'UTC'
    });

    this.serviceLogger.info('Scheduled spending limit checks (every hour)');
  }

  // Schedule card expiry checks twice daily
  static scheduleCardExpiryChecks() {
    // Run at 8:00 AM and 6:00 PM daily
    cron.schedule('0 8,18 * * *', async () => {
      try {
        this.serviceLogger.info('Starting scheduled card expiry check');
        await CardExpiryAlertService.checkAllCardExpiries();
        this.serviceLogger.info('Completed scheduled card expiry check');
      } catch (error) {
        this.serviceLogger.error('Error in scheduled card expiry check:', error);
      }
    }, {
      timezone: process.env.TIMEZONE || 'UTC'
    });

    this.serviceLogger.info('Scheduled card expiry checks (8:00 AM and 6:00 PM daily)');
  }

  // Schedule cleanup of old alert tracking records
  static scheduleCleanupTasks() {
    // Run daily at 2:00 AM
    cron.schedule('0 2 * * *', async () => {
      try {
        this.serviceLogger.info('Starting scheduled cleanup tasks');
        await this.cleanupOldAlertTracking();
        this.serviceLogger.info('Completed scheduled cleanup tasks');
      } catch (error) {
        this.serviceLogger.error('Error in scheduled cleanup tasks:', error);
      }
    }, {
      timezone: process.env.TIMEZONE || 'UTC'
    });

    this.serviceLogger.info('Scheduled cleanup tasks (daily at 2:00 AM)');
  }

  // Clean up old alert tracking records (older than 90 days)
  static async cleanupOldAlertTracking() {
    try {
      const { database } = require('../../shared');
      
      const query = `
        DELETE FROM alert_tracking 
        WHERE created_at < NOW() - INTERVAL '90 days'
      `;
      
      const result = await database.query(query);
      const deletedCount = result.rowCount || 0;
      
      this.serviceLogger.info(`Cleaned up ${deletedCount} old alert tracking records`);
      return deletedCount;
    } catch (error) {
      this.serviceLogger.error('Error cleaning up old alert tracking records:', error);
      throw error;
    }
  }

  // Manual trigger methods for testing or immediate execution
  static async triggerSpendingLimitCheck() {
    try {
      this.serviceLogger.info('Manual trigger: spending limit check');
      await SpendingAlertService.checkAllSpendingLimits();
      return { success: true, message: 'Spending limit check completed' };
    } catch (error) {
      this.serviceLogger.error('Error in manual spending limit check:', error);
      throw error;
    }
  }

  static async triggerCardExpiryCheck() {
    try {
      this.serviceLogger.info('Manual trigger: card expiry check');
      await CardExpiryAlertService.checkAllCardExpiries();
      return { success: true, message: 'Card expiry check completed' };
    } catch (error) {
      this.serviceLogger.error('Error in manual card expiry check:', error);
      throw error;
    }
  }

  static async triggerCleanupTasks() {
    try {
      this.serviceLogger.info('Manual trigger: cleanup tasks');
      const deletedCount = await this.cleanupOldAlertTracking();
      return { success: true, message: `Cleanup completed. Deleted ${deletedCount} old records.` };
    } catch (error) {
      this.serviceLogger.error('Error in manual cleanup tasks:', error);
      throw error;
    }
  }

  // Get scheduler status
  static getSchedulerStatus() {
    return {
      initialized: this.isInitialized,
      timezone: process.env.TIMEZONE || 'UTC',
      schedules: {
        spendingLimitChecks: 'Every hour at minute 0',
        cardExpiryChecks: 'Daily at 8:00 AM and 6:00 PM',
        cleanupTasks: 'Daily at 2:00 AM'
      }
    };
  }

  // Stop all scheduled tasks (for graceful shutdown)
  static stopScheduler() {
    try {
      cron.getTasks().forEach((task, name) => {
        task.stop();
        this.serviceLogger.info(`Stopped scheduled task: ${name}`);
      });
      
      this.isInitialized = false;
      this.serviceLogger.info('Alert scheduler stopped successfully');
    } catch (error) {
      this.serviceLogger.error('Error stopping alert scheduler:', error);
    }
  }
}

module.exports = AlertSchedulerService;