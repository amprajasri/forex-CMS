const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
const _ = require('lodash');
const { logger } = require('../../shared');
const ReconciliationBatch = require('../models/ReconciliationBatch');
const ReconciliationRecord = require('../models/ReconciliationRecord');
const TransactionService = require('./TransactionService');

const serviceLogger = logger.createLogger('reconciliation-service');

class ReconciliationEngine {
  static async createBatch(batchData, userId) {
    try {
      const batchId = uuidv4();
      const batch = await ReconciliationBatch.create({
        id: batchId,
        batchName: batchData.batchName || `Reconciliation_${moment().format('YYYYMMDD_HHmmss')}`,
        batchDate: batchData.batchDate || new Date(),
        createdBy: userId,
        toleranceAmount: batchData.toleranceAmount || parseFloat(process.env.TOLERANCE_AMOUNT) || 0.01
      });

      serviceLogger.info('Reconciliation batch created', { batchId, userId });
      return batch;
    } catch (error) {
      serviceLogger.error('Error creating reconciliation batch', { error: error.message });
      throw error;
    }
  }

  static async processReconciliation(batchId, externalData, options = {}) {
    try {
      const batch = await ReconciliationBatch.findById(batchId);
      if (!batch) {
        throw new Error('Reconciliation batch not found');
      }

      // Update batch status to processing
      await ReconciliationBatch.update(batchId, { status: 'PROCESSING' });

      const {
        dateFrom = moment().subtract(1, 'day').toDate(),
        dateTo = new Date(),
        currency = null,
        toleranceAmount = batch.tolerance_amount
      } = options;

      // Get internal transactions for the period
      const internalTransactions = await TransactionService.getTransactionsByDateRange(
        dateFrom,
        dateTo,
        { currency }
      );

      serviceLogger.info('Processing reconciliation', {
        batchId,
        internalCount: internalTransactions.length,
        externalCount: externalData.length
      });

      // Perform matching
      const reconciliationResults = await this.performMatching(
        internalTransactions,
        externalData,
        toleranceAmount
      );

      // Create reconciliation records
      const records = await this.createReconciliationRecords(
        batchId,
        reconciliationResults
      );

      // Update batch with results
      const stats = this.calculateBatchStats(reconciliationResults);
      await ReconciliationBatch.update(batchId, {
        status: 'COMPLETED',
        totalTransactions: internalTransactions.length,
        totalAmount: stats.totalAmount,
        processedCount: records.length,
        matchedCount: stats.matchedCount,
        unmatchedCount: stats.unmatchedCount
      });

      serviceLogger.info('Reconciliation completed', {
        batchId,
        ...stats
      });

      return {
        batch,
        records,
        stats
      };

    } catch (error) {
      serviceLogger.error('Error processing reconciliation', {
        batchId,
        error: error.message
      });

      // Update batch status to failed
      await ReconciliationBatch.update(batchId, { status: 'FAILED' });
      throw error;
    }
  }

  static async performMatching(internalTransactions, externalData, toleranceAmount) {
    const results = [];
    const matchedExternal = new Set();

    for (const internal of internalTransactions) {
      let bestMatch = null;
      let bestMatchScore = 0;

      // Try to find exact matches first
      for (let i = 0; i < externalData.length; i++) {
        if (matchedExternal.has(i)) continue;

        const external = externalData[i];
        const matchScore = this.calculateMatchScore(internal, external, toleranceAmount);

        if (matchScore > bestMatchScore) {
          bestMatch = { external, index: i };
          bestMatchScore = matchScore;
        }
      }

      if (bestMatch && bestMatchScore >= 0.8) {
        // Good match found
        matchedExternal.add(bestMatch.index);
        
        const discrepancy = parseFloat(internal.amount) - parseFloat(bestMatch.external.amount);
        const isWithinTolerance = Math.abs(discrepancy) <= toleranceAmount;

        results.push({
          type: 'matched',
          internal,
          external: bestMatch.external,
          status: isWithinTolerance ? 'MATCHED' : 'DISCREPANCY',
          discrepancyAmount: discrepancy,
          discrepancyType: this.getDiscrepancyType(discrepancy, toleranceAmount),
          matchScore: bestMatchScore
        });
      } else {
        // No match found
        results.push({
          type: 'unmatched_internal',
          internal,
          external: null,
          status: 'UNMATCHED',
          discrepancyAmount: parseFloat(internal.amount),
          discrepancyType: 'MISSING_EXTERNAL'
        });
      }
    }

    // Add unmatched external transactions
    for (let i = 0; i < externalData.length; i++) {
      if (!matchedExternal.has(i)) {
        results.push({
          type: 'unmatched_external',
          internal: null,
          external: externalData[i],
          status: 'UNMATCHED',
          discrepancyAmount: -parseFloat(externalData[i].amount),
          discrepancyType: 'MISSING_INTERNAL'
        });
      }
    }

    return results;
  }

  static calculateMatchScore(internal, external, toleranceAmount) {
    let score = 0;

    // Amount matching (40% weight)
    const amountDiff = Math.abs(parseFloat(internal.amount) - parseFloat(external.amount));
    if (amountDiff === 0) {
      score += 0.4;
    } else if (amountDiff <= toleranceAmount) {
      score += 0.3;
    } else if (amountDiff <= toleranceAmount * 10) {
      score += 0.1;
    }

    // Reference number matching (30% weight)
    if (internal.reference_number && external.reference) {
      if (internal.reference_number === external.reference) {
        score += 0.3;
      } else if (internal.reference_number.includes(external.reference) || 
                 external.reference.includes(internal.reference_number)) {
        score += 0.2;
      }
    }

    // Date matching (20% weight)
    const internalDate = moment(internal.transaction_date);
    const externalDate = moment(external.date);
    const daysDiff = Math.abs(internalDate.diff(externalDate, 'days'));
    
    if (daysDiff === 0) {
      score += 0.2;
    } else if (daysDiff <= 1) {
      score += 0.15;
    } else if (daysDiff <= 3) {
      score += 0.1;
    }

    // Currency matching (10% weight)
    if (internal.currency === external.currency) {
      score += 0.1;
    }

    return score;
  }

  static getDiscrepancyType(discrepancy, toleranceAmount) {
    if (Math.abs(discrepancy) <= toleranceAmount) {
      return null;
    } else if (discrepancy > 0) {
      return 'AMOUNT_HIGHER';
    } else {
      return 'AMOUNT_LOWER';
    }
  }

  static async createReconciliationRecords(batchId, results) {
    const records = [];

    for (const result of results) {
      const record = {
        id: uuidv4(),
        batchId,
        transactionId: result.internal?.id || null,
        externalReference: result.external?.reference || null,
        ourAmount: result.internal?.amount || 0,
        externalAmount: result.external?.amount || 0,
        currency: result.internal?.currency || result.external?.currency,
        status: result.status,
        discrepancyAmount: result.discrepancyAmount,
        discrepancyType: result.discrepancyType,
        matchedAt: result.status === 'MATCHED' ? new Date() : null,
        notes: result.matchScore ? `Match Score: ${result.matchScore.toFixed(3)}` : null
      };

      records.push(record);
    }

    // Bulk insert records
    return await ReconciliationRecord.bulkCreate(records);
  }

  static calculateBatchStats(results) {
    const stats = {
      totalAmount: 0,
      matchedCount: 0,
      unmatchedCount: 0,
      discrepancyCount: 0,
      totalDiscrepancy: 0
    };

    for (const result of results) {
      if (result.internal) {
        stats.totalAmount += parseFloat(result.internal.amount);
      }

      if (result.status === 'MATCHED') {
        stats.matchedCount++;
      } else if (result.status === 'UNMATCHED') {
        stats.unmatchedCount++;
      } else if (result.status === 'DISCREPANCY') {
        stats.discrepancyCount++;
        stats.totalDiscrepancy += Math.abs(result.discrepancyAmount);
      }
    }

    return stats;
  }

  static async autoReconcile(options = {}) {
    try {
      const {
        dateFrom = moment().subtract(1, 'day').startOf('day').toDate(),
        dateTo = moment().subtract(1, 'day').endOf('day').toDate(),
        currency = null
      } = options;

      serviceLogger.info('Starting auto-reconciliation', { dateFrom, dateTo, currency });

      // Create auto batch
      const batch = await this.createBatch({
        batchName: `Auto_Reconciliation_${moment().format('YYYYMMDD')}`,
        batchDate: dateTo
      }, 'system');

      // Get external data (this would typically come from external APIs)
      const externalData = await this.fetchExternalData(dateFrom, dateTo, currency);

      // Process reconciliation
      const result = await this.processReconciliation(batch.id, externalData, {
        dateFrom,
        dateTo,
        currency
      });

      serviceLogger.info('Auto-reconciliation completed', {
        batchId: batch.id,
        stats: result.stats
      });

      return result;

    } catch (error) {
      serviceLogger.error('Auto-reconciliation failed', { error: error.message });
      throw error;
    }
  }

  static async fetchExternalData(dateFrom, dateTo, currency) {
    // This is a placeholder for external data fetching
    // In a real implementation, this would fetch data from bank APIs, payment gateways, etc.
    
    serviceLogger.info('Fetching external data', { dateFrom, dateTo, currency });
    
    // Mock external data for demonstration
    return [
      {
        reference: 'EXT001',
        amount: '1500.00',
        currency: 'USD',
        date: '2025-08-29',
        description: 'Payment from Bank'
      },
      {
        reference: 'EXT002',
        amount: '750.50',
        currency: 'EUR',
        date: '2025-08-29',
        description: 'Card transaction'
      }
    ];
  }

  static async resolveDiscrepancy(recordId, resolution, userId, notes = '') {
    try {
      const record = await ReconciliationRecord.findById(recordId);
      if (!record) {
        throw new Error('Reconciliation record not found');
      }

      const updateData = {
        status: resolution.status,
        notes: notes || record.notes
      };

      if (resolution.status === 'RESOLVED') {
        updateData.matched_at = new Date();
        updateData.discrepancy_amount = 0;
        updateData.discrepancy_type = null;
      }

      const updatedRecord = await ReconciliationRecord.update(recordId, updateData);

      serviceLogger.info('Discrepancy resolved', {
        recordId,
        resolution: resolution.status,
        userId
      });

      return updatedRecord;

    } catch (error) {
      serviceLogger.error('Error resolving discrepancy', {
        recordId,
        error: error.message
      });
      throw error;
    }
  }
}

module.exports = ReconciliationEngine;
