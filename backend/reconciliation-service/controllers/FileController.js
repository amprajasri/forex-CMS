const fs = require('fs').promises;
const path = require('path');
const csv = require('csv-parser');
const { validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const { logger } = require('../../shared');

const serviceLogger = logger.createLogger('reconciliation-service');

class FileController {
  // POST /api/files/upload-external-data
  static async uploadExternalData(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const { batchId = uuidv4(), dataFormat, delimiter = ',', hasHeader = true } = req.body;
      
      // Create file record
      const fileRecord = {
        id: uuidv4(),
        batchId,
        originalName: req.file.originalname,
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size,
        mimetype: req.file.mimetype,
        uploadedBy: req.user.id,
        uploadedAt: new Date().toISOString(),
        status: 'UPLOADED',
        dataFormat: dataFormat || this.detectFileFormat(req.file.originalname),
        options: {
          delimiter,
          hasHeader: JSON.parse(hasHeader)
        }
      };

      // In a real implementation, save to database
      serviceLogger.info('File uploaded successfully', { 
        fileId: fileRecord.id, 
        batchId, 
        filename: req.file.originalname 
      });

      res.json({
        success: true,
        data: {
          fileId: fileRecord.id,
          batchId: fileRecord.batchId,
          originalName: fileRecord.originalName,
          size: fileRecord.size,
          uploadedAt: fileRecord.uploadedAt,
          status: fileRecord.status
        },
        message: 'File uploaded successfully'
      });

    } catch (error) {
      serviceLogger.error('Upload external data error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to upload file'
      });
    }
  }

  // POST /api/files/parse-external-data
  static async parseExternalData(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { fileId, columnMapping, options = {} } = req.body;
      
      // Mock parsing result - in real implementation, parse the actual file
      const parseResult = {
        fileId,
        totalRows: 150,
        validRows: 145,
        invalidRows: 5,
        parsedAt: new Date().toISOString(),
        status: 'PARSED',
        errors: [
          { row: 23, error: 'Invalid date format' },
          { row: 45, error: 'Missing required field: amount' },
          { row: 67, error: 'Invalid currency code' },
          { row: 89, error: 'Amount exceeds maximum value' },
          { row: 112, error: 'Duplicate transaction ID' }
        ],
        sample: [
          {
            transactionId: 'EXT-TXN-001',
            amount: 1500.00,
            currency: 'USD',
            date: '2025-09-01',
            merchantName: 'Test Merchant',
            reference: 'REF-001'
          },
          {
            transactionId: 'EXT-TXN-002',
            amount: 750.50,
            currency: 'EUR',
            date: '2025-09-01',
            merchantName: 'Another Merchant',
            reference: 'REF-002'
          }
        ]
      };

      serviceLogger.info('File parsed successfully', { 
        fileId, 
        totalRows: parseResult.totalRows,
        validRows: parseResult.validRows 
      });

      res.json({
        success: true,
        data: parseResult,
        message: 'File parsed successfully'
      });

    } catch (error) {
      serviceLogger.error('Parse external data error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to parse file'
      });
    }
  }

  // GET /api/files/download-template
  static async downloadTemplate(req, res) {
    try {
      const templateData = [
        'Transaction ID,Amount,Currency,Date,Merchant Name,Reference,Description',
        'TXN-001,1500.00,USD,2025-09-01,Sample Merchant,REF-001,Sample transaction',
        'TXN-002,750.50,EUR,2025-09-01,Another Merchant,REF-002,Another sample',
        'TXN-003,2250.75,GBP,2025-09-02,Third Merchant,REF-003,Third sample'
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=reconciliation-template.csv');
      res.send(templateData);

    } catch (error) {
      serviceLogger.error('Download template error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to download template'
      });
    }
  }

  // GET /api/files/export-batch/:batchId
  static async exportBatchData(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { batchId } = req.params;
      const { format = 'csv' } = req.query;

      // Mock batch data
      const batchData = [
        {
          recordId: 'REC-001',
          internalTxnId: 'INT-TXN-001',
          externalTxnId: 'EXT-TXN-001',
          amount: 1500.00,
          currency: 'USD',
          status: 'MATCHED',
          matchedAt: '2025-09-01T10:30:00Z'
        },
        {
          recordId: 'REC-002',
          internalTxnId: 'INT-TXN-002',
          externalTxnId: null,
          amount: 750.50,
          currency: 'EUR',
          status: 'UNMATCHED',
          reason: 'No external match found'
        }
      ];

      if (format === 'csv') {
        const csvData = this.convertBatchDataToCSV(batchData);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=batch-${batchId}-export.csv`);
        return res.send(csvData);
      }

      res.json({
        success: true,
        data: {
          batchId,
          records: batchData,
          exportedAt: new Date().toISOString(),
          totalRecords: batchData.length
        }
      });

    } catch (error) {
      serviceLogger.error('Export batch data error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to export batch data'
      });
    }
  }

  // GET /api/files/export-discrepancies
  static async exportDiscrepancies(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { dateFrom, dateTo, currency, format = 'csv' } = req.query;

      // Mock discrepancy data
      const discrepancies = [
        {
          transactionId: 'TXN-001',
          internalAmount: 1500.00,
          externalAmount: 1520.00,
          discrepancyAmount: -20.00,
          discrepancyType: 'AMOUNT_HIGHER',
          currency: 'USD',
          date: '2025-09-01',
          status: 'PENDING_REVIEW'
        },
        {
          transactionId: 'TXN-002',
          internalAmount: 750.50,
          externalAmount: 745.00,
          discrepancyAmount: 5.50,
          discrepancyType: 'AMOUNT_LOWER',
          currency: 'EUR',
          date: '2025-09-02',
          status: 'RESOLVED'
        }
      ];

      // Apply filters
      let filteredDiscrepancies = discrepancies;
      if (currency) {
        filteredDiscrepancies = filteredDiscrepancies.filter(d => d.currency === currency);
      }

      if (format === 'csv') {
        const csvData = this.convertDiscrepanciesToCSV(filteredDiscrepancies);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=discrepancies-export.csv');
        return res.send(csvData);
      }

      res.json({
        success: true,
        data: {
          discrepancies: filteredDiscrepancies,
          filters: { dateFrom, dateTo, currency },
          exportedAt: new Date().toISOString(),
          totalRecords: filteredDiscrepancies.length
        }
      });

    } catch (error) {
      serviceLogger.error('Export discrepancies error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to export discrepancies'
      });
    }
  }

  // GET /api/files/uploads
  static async getUploadHistory(req, res) {
    try {
      // Mock upload history
      const uploads = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          batchId: 'BATCH-2025-001',
          originalName: 'external_transactions_sep01.csv',
          size: 245760,
          uploadedBy: 'admin@forex.com',
          uploadedAt: '2025-09-01T08:00:00Z',
          status: 'PROCESSED',
          recordsProcessed: 150,
          recordsMatched: 145
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          batchId: 'BATCH-2025-002',
          originalName: 'external_transactions_sep02.csv',
          size: 312480,
          uploadedBy: 'admin@forex.com',
          uploadedAt: '2025-09-02T08:15:00Z',
          status: 'PROCESSING',
          recordsProcessed: 75,
          recordsMatched: 70
        }
      ];

      res.json({
        success: true,
        data: {
          uploads,
          pagination: {
            total: uploads.length,
            page: 1,
            limit: 20,
            totalPages: 1
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Get upload history error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to get upload history'
      });
    }
  }

  // DELETE /api/files/uploads/:id
  static async deleteUploadedFile(req, res) {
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

      // Mock deletion - in real implementation, delete from database and filesystem
      serviceLogger.info('File deleted successfully', { fileId: id });

      res.json({
        success: true,
        message: 'File deleted successfully'
      });

    } catch (error) {
      serviceLogger.error('Delete uploaded file error', { error: error.message });
      res.status(500).json({
        success: false,
        message: 'Failed to delete file'
      });
    }
  }

  // Helper methods
  static detectFileFormat(filename) {
    const ext = path.extname(filename).toLowerCase();
    switch (ext) {
      case '.csv':
        return 'csv';
      case '.xlsx':
      case '.xls':
        return 'excel';
      case '.txt':
        return 'txt';
      default:
        return 'unknown';
    }
  }

  static convertBatchDataToCSV(batchData) {
    let csv = 'Record ID,Internal TXN ID,External TXN ID,Amount,Currency,Status,Matched At,Reason\n';
    batchData.forEach(record => {
      csv += `${record.recordId},${record.internalTxnId},${record.externalTxnId || ''},${record.amount},${record.currency},${record.status},${record.matchedAt || ''},${record.reason || ''}\n`;
    });
    return csv;
  }

  static convertDiscrepanciesToCSV(discrepancies) {
    let csv = 'Transaction ID,Internal Amount,External Amount,Discrepancy Amount,Type,Currency,Date,Status\n';
    discrepancies.forEach(d => {
      csv += `${d.transactionId},${d.internalAmount},${d.externalAmount},${d.discrepancyAmount},${d.discrepancyType},${d.currency},${d.date},${d.status}\n`;
    });
    return csv;
  }
}

module.exports = FileController;
