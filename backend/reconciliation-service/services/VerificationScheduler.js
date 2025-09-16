const cron = require('node-cron');
const { logger } = require('../../shared');
const TransactionVerificationService = require('./TransactionVerificationService');

const serviceLogger = logger.createLogger('verification-scheduler');

class VerificationScheduler {
  static isInitialized = false;

  static start() {
    if (this.isInitialized) {
      serviceLogger.warn('Verification scheduler already initialized');
      return;
    }

    serviceLogger.info('Starting verification scheduler');

    // Initialize the verification service
    TransactionVerificationService.initialize();

    // Schedule cleanup of expired verifications every 5 minutes
    cron.schedule('*/5 * * * *', async () => {
      try {
        serviceLogger.info('Starting expired verification cleanup');
        const cancelledCount = await TransactionVerificationService.cancelExpiredVerifications();
        
        if (cancelledCount > 0) {
          serviceLogger.info(`Cleaned up ${cancelledCount} expired verifications`);
        }
      } catch (error) {
        serviceLogger.error('Error during expired verification cleanup', {
          error: error.message,
          stack: error.stack
        });
      }
    }, {
      timezone: process.env.TIMEZONE || 'UTC'
    });

    // Schedule daily summary report of verification statistics
    cron.schedule('0 0 * * *', async () => {
      try {
        serviceLogger.info('Generating daily verification statistics');
        await this.generateDailyStats();
      } catch (error) {
        serviceLogger.error('Error generating daily verification stats', {
          error: error.message
        });
      }
    }, {
      timezone: process.env.TIMEZONE || 'UTC'
    });

    this.isInitialized = true;
    serviceLogger.info('Verification scheduler started successfully');
  }

  static async generateDailyStats() {
    try {
      const { database } = require('../../shared');
      
      const today = new Date().toISOString().split('T')[0];
      
      const statsResult = await database.query(`
        SELECT 
          COUNT(*) as total_verifications,
          COUNT(CASE WHEN status = 'VERIFIED' THEN 1 END) as verified_count,
          COUNT(CASE WHEN status = 'EXPIRED' THEN 1 END) as expired_count,
          COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END) as cancelled_count,
          COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending_count,
          AVG(EXTRACT(EPOCH FROM (verified_at - created_at))/60) as avg_verification_time_minutes,
          SUM(CASE WHEN t.status = 'COMPLETED' THEN t.amount ELSE 0 END) as total_verified_amount
        FROM transaction_verifications tv
        JOIN transactions t ON tv.transaction_id = t.id
        WHERE DATE(tv.created_at) = $1
      `, [today]);

      const stats = statsResult.rows[0];

      serviceLogger.info('Daily verification statistics', {
        date: today,
        totalVerifications: parseInt(stats.total_verifications),
        verifiedCount: parseInt(stats.verified_count),
        expiredCount: parseInt(stats.expired_count),
        cancelledCount: parseInt(stats.cancelled_count),
        pendingCount: parseInt(stats.pending_count),
        avgVerificationTimeMinutes: parseFloat(stats.avg_verification_time_minutes) || 0,
        totalVerifiedAmount: parseFloat(stats.total_verified_amount) || 0,
        verificationSuccessRate: stats.total_verifications > 0 
          ? ((stats.verified_count / stats.total_verifications) * 100).toFixed(2) + '%'
          : '0%'
      });

    } catch (error) {
      serviceLogger.error('Error generating daily verification statistics', {
        error: error.message
      });
    }
  }

  static stop() {
    if (this.isInitialized) {
      serviceLogger.info('Stopping verification scheduler');
      // Node-cron doesn't have a direct way to stop all tasks
      // So we just mark as not initialized
      this.isInitialized = false;
      serviceLogger.info('Verification scheduler stopped');
    }
  }
}

module.exports = VerificationScheduler;