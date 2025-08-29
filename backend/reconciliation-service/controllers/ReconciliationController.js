const { validationResult } = require('express-validator');
const { logger } = require('../../shared');
const ReconciliationBatch = require('../models/ReconciliationBatch');
const ReconciliationRecord = require('../models/ReconciliationRecord');
const ReconciliationEngine = require('../services/ReconciliationEngine');
const TransactionService = require('../services/TransactionService');

const serviceLogger = logger.createLogger('reconciliation-service');

class ReconciliationController {
  // Get all reconciliation batches
  static async getBatches(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const {
        status,
        dateFrom,
        dateTo,
        limit = 50,
        offset = 0
      } = req.query;

      const filters = {
        status,
        dateFrom: dateFrom ? new Date(dateFrom) : null,
        dateTo: dateTo ? new Date(dateTo) : null,
        limit: parseInt(limit),
        offset: parseInt(offset),
        createdBy: req.user.role !== 'ADMIN' ? req.user.id : null
      };

      const batches = await ReconciliationBatch.findAll(filters);

      res.json({
        success: true,
        data: {
          batches,
          pagination: {
            limit: parseInt(limit),
            offset: parseInt(offset),
            total: batches.length
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Error getting reconciliation batches', {
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get reconciliation batches',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Create a new reconciliation batch
  static async createBatch(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const batch = await ReconciliationEngine.createBatch(req.body, req.user.id);

      serviceLogger.info('Reconciliation batch created', {
        batchId: batch.id,
        userId: req.user.id
      });

      res.status(201).json({
        success: true,
        message: 'Reconciliation batch created successfully',
        data: { batch }
      });

    } catch (error) {
      serviceLogger.error('Error creating reconciliation batch', {
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to create reconciliation batch',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get specific batch by ID
  static async getBatchById(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const batch = await ReconciliationBatch.findById(id);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Reconciliation batch not found'
        });
      }

      // Check authorization
      if (req.user.role !== 'ADMIN' && batch.created_by !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      // Get batch statistics
      const stats = await ReconciliationRecord.getStatsByBatch(id);

      res.json({
        success: true,
        data: {
          batch,
          statistics: stats
        }
      });

    } catch (error) {
      serviceLogger.error('Error getting reconciliation batch', {
        batchId: req.params.id,
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get reconciliation batch',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Update batch
  static async updateBatch(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const batch = await ReconciliationBatch.findById(id);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Reconciliation batch not found'
        });
      }

      // Check authorization
      if (req.user.role !== 'ADMIN' && batch.created_by !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const updatedBatch = await ReconciliationBatch.update(id, req.body);

      serviceLogger.info('Reconciliation batch updated', {
        batchId: id,
        userId: req.user.id
      });

      res.json({
        success: true,
        message: 'Reconciliation batch updated successfully',
        data: { batch: updatedBatch }
      });

    } catch (error) {
      serviceLogger.error('Error updating reconciliation batch', {
        batchId: req.params.id,
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to update reconciliation batch',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Delete batch
  static async deleteBatch(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const batch = await ReconciliationBatch.findById(id);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Reconciliation batch not found'
        });
      }

      // Check authorization
      if (req.user.role !== 'ADMIN' && batch.created_by !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      // Can only delete pending or failed batches
      if (!['PENDING', 'FAILED'].includes(batch.status)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete batch in current status'
        });
      }

      await ReconciliationBatch.delete(id);

      serviceLogger.info('Reconciliation batch deleted', {
        batchId: id,
        userId: req.user.id
      });

      res.json({
        success: true,
        message: 'Reconciliation batch deleted successfully'
      });

    } catch (error) {
      serviceLogger.error('Error deleting reconciliation batch', {
        batchId: req.params.id,
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to delete reconciliation batch',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Process reconciliation for a batch
  static async processReconciliation(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const { externalData, options = {} } = req.body;

      const batch = await ReconciliationBatch.findById(id);
      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Reconciliation batch not found'
        });
      }

      // Check authorization
      if (req.user.role !== 'ADMIN' && batch.created_by !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      if (batch.status !== 'PENDING') {
        return res.status(400).json({
          success: false,
          message: 'Batch is not in pending status'
        });
      }

      const result = await ReconciliationEngine.processReconciliation(id, externalData, options);

      serviceLogger.info('Reconciliation processed', {
        batchId: id,
        userId: req.user.id,
        stats: result.stats
      });

      res.json({
        success: true,
        message: 'Reconciliation processed successfully',
        data: result
      });

    } catch (error) {
      serviceLogger.error('Error processing reconciliation', {
        batchId: req.params.id,
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to process reconciliation',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get reconciliation records for a batch
  static async getBatchRecords(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const {
        status,
        discrepancyType,
        limit = 50,
        offset = 0
      } = req.query;

      const batch = await ReconciliationBatch.findById(id);
      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Reconciliation batch not found'
        });
      }

      // Check authorization
      if (req.user.role !== 'ADMIN' && batch.created_by !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      const filters = {
        status,
        discrepancyType,
        limit: parseInt(limit),
        offset: parseInt(offset)
      };

      const records = await ReconciliationRecord.findByBatchId(id, filters);

      res.json({
        success: true,
        data: {
          batch,
          records,
          pagination: {
            limit: parseInt(limit),
            offset: parseInt(offset),
            total: records.length
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Error getting batch records', {
        batchId: req.params.id,
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get batch records',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get all reconciliation records
  static async getRecords(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const {
        status,
        currency,
        dateFrom,
        dateTo,
        minAmount,
        limit = 50,
        offset = 0
      } = req.query;

      const filters = {
        status,
        currency,
        dateFrom: dateFrom ? new Date(dateFrom) : null,
        dateTo: dateTo ? new Date(dateTo) : null,
        minAmount: minAmount ? parseFloat(minAmount) : null,
        limit: parseInt(limit),
        offset: parseInt(offset)
      };

      const records = await ReconciliationRecord.findUnmatched(filters);

      res.json({
        success: true,
        data: {
          records,
          pagination: {
            limit: parseInt(limit),
            offset: parseInt(offset),
            total: records.length
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Error getting reconciliation records', {
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get reconciliation records',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get specific record by ID
  static async getRecordById(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const record = await ReconciliationRecord.findById(id);

      if (!record) {
        return res.status(404).json({
          success: false,
          message: 'Reconciliation record not found'
        });
      }

      res.json({
        success: true,
        data: { record }
      });

    } catch (error) {
      serviceLogger.error('Error getting reconciliation record', {
        recordId: req.params.id,
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get reconciliation record',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Update reconciliation record
  static async updateRecord(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const record = await ReconciliationRecord.findById(id);

      if (!record) {
        return res.status(404).json({
          success: false,
          message: 'Reconciliation record not found'
        });
      }

      const updatedRecord = await ReconciliationRecord.update(id, req.body);

      serviceLogger.info('Reconciliation record updated', {
        recordId: id,
        userId: req.user.id
      });

      res.json({
        success: true,
        message: 'Reconciliation record updated successfully',
        data: { record: updatedRecord }
      });

    } catch (error) {
      serviceLogger.error('Error updating reconciliation record', {
        recordId: req.params.id,
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to update reconciliation record',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Resolve discrepancy
  static async resolveDiscrepancy(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const { resolution, notes } = req.body;

      const resolvedRecord = await ReconciliationEngine.resolveDiscrepancy(
        id,
        resolution,
        req.user.id,
        notes
      );

      res.json({
        success: true,
        message: 'Discrepancy resolved successfully',
        data: { record: resolvedRecord }
      });

    } catch (error) {
      serviceLogger.error('Error resolving discrepancy', {
        recordId: req.params.id,
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to resolve discrepancy',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get unmatched records
  static async getUnmatchedRecords(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const {
        currency,
        dateFrom,
        dateTo,
        minAmount,
        limit = 50
      } = req.query;

      const filters = {
        currency,
        dateFrom: dateFrom ? new Date(dateFrom) : null,
        dateTo: dateTo ? new Date(dateTo) : null,
        minAmount: minAmount ? parseFloat(minAmount) : null,
        limit: parseInt(limit)
      };

      const records = await ReconciliationRecord.findUnmatched(filters);

      res.json({
        success: true,
        data: { records }
      });

    } catch (error) {
      serviceLogger.error('Error getting unmatched records', {
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get unmatched records',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Start auto reconciliation
  static async autoReconcile(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      // Only admins can trigger auto reconciliation
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Admin privileges required.'
        });
      }

      const result = await ReconciliationEngine.autoReconcile(req.body);

      res.json({
        success: true,
        message: 'Auto reconciliation completed successfully',
        data: result
      });

    } catch (error) {
      serviceLogger.error('Error in auto reconciliation', {
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Auto reconciliation failed',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get reconciliation statistics
  static async getStatistics(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const batchStats = await ReconciliationBatch.getStatistics();
      
      res.json({
        success: true,
        data: {
          statistics: batchStats
        }
      });

    } catch (error) {
      serviceLogger.error('Error getting reconciliation statistics', {
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get reconciliation statistics',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get unreconciled transactions
  static async getUnreconciledTransactions(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const {
        dateFrom,
        dateTo,
        currency,
        limit = 50
      } = req.query;

      const options = {
        dateFrom: dateFrom ? new Date(dateFrom) : null,
        dateTo: dateTo ? new Date(dateTo) : null,
        currency,
        limit: parseInt(limit)
      };

      const transactions = await TransactionService.getUnreconciledTransactions(options);

      res.json({
        success: true,
        data: { transactions }
      });

    } catch (error) {
      serviceLogger.error('Error getting unreconciled transactions', {
        error: error.message,
        userId: req.user?.id
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get unreconciled transactions',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = ReconciliationController;
