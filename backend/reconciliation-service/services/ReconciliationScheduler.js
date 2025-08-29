const cron = require('node-cron');
const { logger } = require('../../shared');
const ReconciliationEngine = require('./ReconciliationEngine');

const serviceLogger = logger.createLogger('reconciliation-scheduler');

class ReconciliationScheduler {
  static start() {
    // Daily auto-reconciliation at 2 AM
    cron.schedule('0 2 * * *', async () => {
      try {
        serviceLogger.info('Starting scheduled auto-reconciliation');
        
        const result = await ReconciliationEngine.autoReconcile();
        
        serviceLogger.info('Scheduled auto-reconciliation completed', {
          batchId: result.batch.id,
          stats: result.stats
        });

        // Send notification if there are significant discrepancies
        if (result.stats.discrepancyCount > 0 || result.stats.unmatchedCount > 10) {
          await this.sendDiscrepancyAlert(result);
        }

      } catch (error) {
        serviceLogger.error('Scheduled auto-reconciliation failed', {
          error: error.message
        });
      }
    });

    // Weekly summary report on Sundays at 8 AM
    cron.schedule('0 8 * * 0', async () => {
      try {
        serviceLogger.info('Generating weekly reconciliation summary');
        await this.generateWeeklySummary();
      } catch (error) {
        serviceLogger.error('Weekly summary generation failed', {
          error: error.message
        });
      }
    });

    // Monthly cleanup of old reconciliation data at 3 AM on 1st of every month
    cron.schedule('0 3 1 * *', async () => {
      try {
        serviceLogger.info('Starting monthly reconciliation cleanup');
        await this.cleanupOldData();
      } catch (error) {
        serviceLogger.error('Monthly cleanup failed', {
          error: error.message
        });
      }
    });

    serviceLogger.info('Reconciliation scheduler started');
  }

  static async sendDiscrepancyAlert(reconciliationResult) {
    try {
      // This would integrate with the alert service
      const alertData = {
        type: 'RECONCILIATION_DISCREPANCY',
        severity: 'HIGH',
        title: 'Reconciliation Discrepancies Detected',
        message: `Batch ${reconciliationResult.batch.batch_name} has ${reconciliationResult.stats.discrepancyCount} discrepancies and ${reconciliationResult.stats.unmatchedCount} unmatched transactions.`,
        data: {
          batchId: reconciliationResult.batch.id,
          stats: reconciliationResult.stats
        }
      };

      // Send to system administrators
      serviceLogger.warn('Reconciliation discrepancies detected', alertData);
      
      // In a real implementation, this would call the alert service API
      // await alertService.createSystemAlert(alertData);

    } catch (error) {
      serviceLogger.error('Failed to send discrepancy alert', {
        error: error.message
      });
    }
  }

  static async generateWeeklySummary() {
    try {
      const moment = require('moment');
      const weekStart = moment().subtract(1, 'week').startOf('week').toDate();
      const weekEnd = moment().subtract(1, 'week').endOf('week').toDate();

      // Get weekly statistics
      const batches = await require('../models/ReconciliationBatch').findAll({
        dateFrom: weekStart,
        dateTo: weekEnd
      });

      const summary = {
        period: {
          from: weekStart,
          to: weekEnd
        },
        totalBatches: batches.length,
        completedBatches: batches.filter(b => b.status === 'COMPLETED').length,
        failedBatches: batches.filter(b => b.status === 'FAILED').length,
        totalTransactions: batches.reduce((sum, b) => sum + (b.total_transactions || 0), 0),
        totalMatched: batches.reduce((sum, b) => sum + (b.matched_count || 0), 0),
        totalUnmatched: batches.reduce((sum, b) => sum + (b.unmatched_count || 0), 0),
        totalAmount: batches.reduce((sum, b) => sum + parseFloat(b.total_amount || 0), 0)
      };

      serviceLogger.info('Weekly reconciliation summary', summary);

      // In a real implementation, this would generate and send a report
      // await reportService.generateWeeklyReconciliationReport(summary);

    } catch (error) {
      serviceLogger.error('Failed to generate weekly summary', {
        error: error.message
      });
    }
  }

  static async cleanupOldData() {
    try {
      const moment = require('moment');
      const cutoffDate = moment().subtract(6, 'months').toDate();

      // Archive or delete old reconciliation data
      const { database } = require('../../shared');

      // First, count records to be deleted
      const countQuery = `
        SELECT COUNT(*) as count
        FROM reconciliation_batches
        WHERE created_at < $1 AND status = 'COMPLETED'
      `;
      const countResult = await database.query(countQuery, [cutoffDate]);
      const recordCount = parseInt(countResult.rows[0].count);

      if (recordCount > 0) {
        // Delete old reconciliation records first (foreign key constraint)
        await database.query(`
          DELETE FROM reconciliation_records
          WHERE batch_id IN (
            SELECT id FROM reconciliation_batches
            WHERE created_at < $1 AND status = 'COMPLETED'
          )
        `, [cutoffDate]);

        // Delete old batches
        await database.query(`
          DELETE FROM reconciliation_batches
          WHERE created_at < $1 AND status = 'COMPLETED'
        `, [cutoffDate]);

        serviceLogger.info('Cleanup completed', {
          deletedBatches: recordCount,
          cutoffDate
        });
      } else {
        serviceLogger.info('No old data to cleanup');
      }

    } catch (error) {
      serviceLogger.error('Cleanup failed', {
        error: error.message
      });
    }
  }

  static stop() {
    cron.destroy();
    serviceLogger.info('Reconciliation scheduler stopped');
  }
}

module.exports = ReconciliationScheduler;
