const { validationResult } = require('express-validator');
const { logger } = require('../../shared');

// Import models
const ReconciliationBatch = require('../models/ReconciliationBatch');
const ReconciliationRecord = require('../models/ReconciliationRecord');

const serviceLogger = logger.createLogger('reconciliation-service');

class ReportController {
  // GET /api/reports/reconciliation-summary
  static async getReconciliationSummary(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { dateFrom, dateTo, currency, format = 'json' } = req.query;
      
      // Build date filter
      const dateFilter = {};
      if (dateFrom) dateFilter.gte = new Date(dateFrom);
      if (dateTo) dateFilter.lte = new Date(dateTo);

      // Mock data for now - replace with actual database queries
      const summary = {
        totalBatches: 15,
        totalTransactions: 1250,
        matchedTransactions: 1180,
        unmatchedTransactions: 70,
        matchRate: 94.4,
        totalAmount: 125750.50,
        matchedAmount: 118900.25,
        unmatchedAmount: 6850.25,
        averageProcessingTime: '00:05:23',
        discrepancyTypes: {
          'AMOUNT_HIGHER': 25,
          'AMOUNT_LOWER': 30,
          'MISSING_INTERNAL': 10,
          'MISSING_EXTERNAL': 5
        },
        currencyBreakdown: currency ? {
          [currency]: {
            transactions: 450,
            matched: 425,
            unmatched: 25,
            amount: 45500.00
          }
        } : {
          'USD': { transactions: 500, matched: 485, unmatched: 15, amount: 50000.00 },
          'EUR': { transactions: 400, matched: 380, unmatched: 20, amount: 40000.00 },
          'GBP': { transactions: 350, matched: 315, unmatched: 35, amount: 35750.50 }
        }
      };

      if (format === 'csv') {
        // For CSV format, convert to CSV string
        const csvData = this.convertSummaryToCSV(summary);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=reconciliation-summary.csv');
        return res.send(csvData);
      }

      res.json({
        success: true,
        data: summary,
        metadata: {
          dateRange: { from: dateFrom, to: dateTo },
          currency: currency || 'ALL',
          generatedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      serviceLogger.error('Get reconciliation summary error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to generate reconciliation summary'
      });
    }
  }

  // GET /api/reports/discrepancy-report
  static async getDiscrepancyReport(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { dateFrom, dateTo, currency, minAmount, discrepancyType, format = 'json' } = req.query;

      // Mock discrepancy data
      const discrepancies = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          transactionId: 'TXN-2025-001',
          internalAmount: 1500.00,
          externalAmount: 1520.00,
          discrepancyAmount: -20.00,
          discrepancyType: 'AMOUNT_HIGHER',
          currency: 'USD',
          transactionDate: '2025-09-01T10:30:00Z',
          merchantName: 'Test Merchant',
          status: 'PENDING_REVIEW'
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          transactionId: 'TXN-2025-002',
          internalAmount: 750.50,
          externalAmount: 745.00,
          discrepancyAmount: 5.50,
          discrepancyType: 'AMOUNT_LOWER',
          currency: 'EUR',
          transactionDate: '2025-09-02T14:15:00Z',
          merchantName: 'Another Merchant',
          status: 'RESOLVED'
        }
      ];

      // Apply filters
      let filteredDiscrepancies = discrepancies;
      if (currency) {
        filteredDiscrepancies = filteredDiscrepancies.filter(d => d.currency === currency);
      }
      if (minAmount) {
        filteredDiscrepancies = filteredDiscrepancies.filter(d => 
          Math.abs(d.discrepancyAmount) >= parseFloat(minAmount)
        );
      }
      if (discrepancyType) {
        filteredDiscrepancies = filteredDiscrepancies.filter(d => d.discrepancyType === discrepancyType);
      }

      if (format === 'csv') {
        const csvData = this.convertDiscrepanciesToCSV(filteredDiscrepancies);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=discrepancy-report.csv');
        return res.send(csvData);
      }

      res.json({
        success: true,
        data: {
          discrepancies: filteredDiscrepancies,
          summary: {
            totalDiscrepancies: filteredDiscrepancies.length,
            totalDiscrepancyAmount: filteredDiscrepancies.reduce((sum, d) => sum + Math.abs(d.discrepancyAmount), 0),
            byType: this.groupDiscrepanciesByType(filteredDiscrepancies)
          }
        },
        metadata: {
          filters: { dateFrom, dateTo, currency, minAmount, discrepancyType },
          generatedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      serviceLogger.error('Get discrepancy report error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to generate discrepancy report'
      });
    }
  }

  // GET /api/reports/batch-performance
  static async getBatchPerformanceReport(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { dateFrom, dateTo, format = 'json' } = req.query;

      // Mock batch performance data
      const batchPerformance = [
        {
          batchId: 'BATCH-2025-001',
          processedDate: '2025-09-01',
          totalTransactions: 150,
          matchedTransactions: 145,
          processingTime: '00:03:45',
          matchRate: 96.7,
          status: 'COMPLETED'
        },
        {
          batchId: 'BATCH-2025-002',
          processedDate: '2025-09-02',
          totalTransactions: 200,
          matchedTransactions: 185,
          processingTime: '00:04:20',
          matchRate: 92.5,
          status: 'COMPLETED'
        }
      ];

      res.json({
        success: true,
        data: {
          batches: batchPerformance,
          summary: {
            averageMatchRate: 94.6,
            averageProcessingTime: '00:04:02',
            totalBatches: batchPerformance.length,
            completedBatches: batchPerformance.filter(b => b.status === 'COMPLETED').length
          }
        },
        metadata: {
          dateRange: { from: dateFrom, to: dateTo },
          generatedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      serviceLogger.error('Get batch performance report error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to generate batch performance report'
      });
    }
  }

  // GET /api/reports/trending-analysis
  static async getTrendingAnalysis(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { period = 'daily', dateFrom, dateTo, currency, format = 'json' } = req.query;

      // Mock trending data
      const trendingData = [
        {
          date: '2025-09-01',
          transactions: 150,
          matchRate: 96.7,
          discrepancies: 5,
          averageAmount: 850.50
        },
        {
          date: '2025-09-02',
          transactions: 200,
          matchRate: 92.5,
          discrepancies: 15,
          averageAmount: 920.75
        },
        {
          date: '2025-09-03',
          transactions: 175,
          matchRate: 94.2,
          discrepancies: 10,
          averageAmount: 780.25
        }
      ];

      res.json({
        success: true,
        data: {
          trends: trendingData,
          insights: {
            trend: 'STABLE',
            matchRateTrend: 'DECLINING',
            volumeTrend: 'INCREASING',
            recommendations: [
              'Monitor declining match rate trend',
              'Review processing procedures for improved accuracy'
            ]
          }
        },
        metadata: {
          period,
          dateRange: { from: dateFrom, to: dateTo },
          currency: currency || 'ALL',
          generatedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      serviceLogger.error('Get trending analysis error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to generate trending analysis'
      });
    }
  }

  // GET /api/reports/exception-report
  static async getExceptionReport(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { dateFrom, dateTo, exceptionType, format = 'json' } = req.query;

      // Mock exception data
      const exceptions = [
        {
          id: '123e4567-e89b-12d3-a456-426614174010',
          type: 'HIGH_DISCREPANCY',
          severity: 'HIGH',
          description: 'Transaction amount discrepancy exceeds threshold',
          transactionId: 'TXN-2025-005',
          amount: 5000.00,
          discrepancyAmount: 500.00,
          detectedAt: '2025-09-02T15:30:00Z',
          status: 'PENDING_INVESTIGATION'
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174011',
          type: 'SUSPICIOUS_PATTERN',
          severity: 'MEDIUM',
          description: 'Unusual transaction pattern detected',
          transactionId: 'TXN-2025-006',
          amount: 1200.00,
          pattern: 'Multiple similar amounts in short timeframe',
          detectedAt: '2025-09-03T09:15:00Z',
          status: 'UNDER_REVIEW'
        }
      ];

      // Apply filters
      let filteredExceptions = exceptions;
      if (exceptionType) {
        filteredExceptions = filteredExceptions.filter(e => e.type === exceptionType);
      }

      res.json({
        success: true,
        data: {
          exceptions: filteredExceptions,
          summary: {
            totalExceptions: filteredExceptions.length,
            bySeverity: {
              HIGH: filteredExceptions.filter(e => e.severity === 'HIGH').length,
              MEDIUM: filteredExceptions.filter(e => e.severity === 'MEDIUM').length,
              LOW: filteredExceptions.filter(e => e.severity === 'LOW').length
            },
            byStatus: {
              PENDING_INVESTIGATION: filteredExceptions.filter(e => e.status === 'PENDING_INVESTIGATION').length,
              UNDER_REVIEW: filteredExceptions.filter(e => e.status === 'UNDER_REVIEW').length,
              RESOLVED: filteredExceptions.filter(e => e.status === 'RESOLVED').length
            }
          }
        },
        metadata: {
          filters: { dateFrom, dateTo, exceptionType },
          generatedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      serviceLogger.error('Get exception report error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to generate exception report'
      });
    }
  }

  // GET /api/reports/batch/:id/detailed
  static async getDetailedBatchReport(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const { format = 'json' } = req.query;

      // Mock detailed batch data
      const batchDetails = {
        batchId: id,
        fileName: 'transactions_2025-09-01.csv',
        uploadedBy: 'system@forex.com',
        uploadedAt: '2025-09-01T08:00:00Z',
        processedAt: '2025-09-01T08:05:30Z',
        status: 'COMPLETED',
        summary: {
          totalRecords: 150,
          matchedRecords: 145,
          unmatchedRecords: 5,
          errorRecords: 0,
          processingTime: '00:03:45'
        },
        records: [
          {
            recordId: 'REC-001',
            internalTransactionId: 'TXN-INT-001',
            externalTransactionId: 'TXN-EXT-001',
            amount: 1500.00,
            currency: 'USD',
            status: 'MATCHED',
            matchedAt: '2025-09-01T08:02:15Z'
          },
          {
            recordId: 'REC-002',
            internalTransactionId: 'TXN-INT-002',
            externalTransactionId: null,
            amount: 750.50,
            currency: 'EUR',
            status: 'UNMATCHED',
            reason: 'No corresponding external transaction found'
          }
        ]
      };

      if (format === 'csv') {
        const csvData = this.convertBatchDetailsToCSV(batchDetails);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=batch-${id}-detailed.csv`);
        return res.send(csvData);
      }

      res.json({
        success: true,
        data: batchDetails,
        metadata: {
          generatedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      serviceLogger.error('Get detailed batch report error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to generate detailed batch report'
      });
    }
  }

  // Helper methods for CSV conversion
  static convertSummaryToCSV(summary) {
    let csv = 'Metric,Value\n';
    csv += `Total Batches,${summary.totalBatches}\n`;
    csv += `Total Transactions,${summary.totalTransactions}\n`;
    csv += `Matched Transactions,${summary.matchedTransactions}\n`;
    csv += `Unmatched Transactions,${summary.unmatchedTransactions}\n`;
    csv += `Match Rate,${summary.matchRate}%\n`;
    csv += `Total Amount,${summary.totalAmount}\n`;
    return csv;
  }

  static convertDiscrepanciesToCSV(discrepancies) {
    let csv = 'Transaction ID,Internal Amount,External Amount,Discrepancy Amount,Type,Currency,Date,Status\n';
    discrepancies.forEach(d => {
      csv += `${d.transactionId},${d.internalAmount},${d.externalAmount},${d.discrepancyAmount},${d.discrepancyType},${d.currency},${d.transactionDate},${d.status}\n`;
    });
    return csv;
  }

  static convertBatchDetailsToCSV(batchDetails) {
    let csv = 'Record ID,Internal TXN ID,External TXN ID,Amount,Currency,Status,Reason\n';
    batchDetails.records.forEach(r => {
      csv += `${r.recordId},${r.internalTransactionId},${r.externalTransactionId || ''},${r.amount},${r.currency},${r.status},${r.reason || ''}\n`;
    });
    return csv;
  }

  static groupDiscrepanciesByType(discrepancies) {
    return discrepancies.reduce((groups, d) => {
      groups[d.discrepancyType] = (groups[d.discrepancyType] || 0) + 1;
      return groups;
    }, {});
  }
}

module.exports = ReportController;
