const Report = require('../models/Report');
const ReportGeneratorService = require('../services/ReportGeneratorService');
const DataAggregationService = require('../services/DataAggregationService');
const logger = require('../../shared/utils/logger');
const path = require('path');
const fs = require('fs').promises;

class ReportController {
  // Get user reports with pagination
  static async getUserReports(req, res) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 10, type, status } = req.query;

      const offset = (page - 1) * limit;
      const reports = await Report.getUserReports(userId, {
        limit: parseInt(limit),
        offset,
        type,
        status
      });

      const totalCount = await Report.getUserReportCount(userId, { type, status });

      res.status(200).json({
        reports,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: parseInt(limit)
        }
      });
    } catch (error) {
      logger.error('Error fetching user reports:', error);
      res.status(500).json({ message: 'Failed to fetch reports' });
    }
  }

  // Generate new report
  static async generateReport(req, res) {
    try {
      const userId = req.user.id;
      const { 
        type, 
        format, 
        startDate, 
        endDate, 
        currency,
        cardId,
        filters = {}
      } = req.body;

      // Validate report type
      const validTypes = [
        'TRANSACTION_SUMMARY',
        'BALANCE_STATEMENT',
        'CARD_USAGE',
        'EXCHANGE_RATE',
        'RECONCILIATION'
      ];

      if (!validTypes.includes(type)) {
        return res.status(400).json({ message: 'Invalid report type' });
      }

      // Validate format
      if (!['PDF', 'CSV'].includes(format)) {
        return res.status(400).json({ message: 'Invalid report format' });
      }

      // Create report record
      const reportData = {
        userId,
        type,
        format,
        startDate: startDate || null,
        endDate: endDate || null,
        currency: currency || null,
        cardId: cardId || null,
        filters: JSON.stringify(filters),
        status: 'PENDING'
      };

      const report = await Report.create(reportData);

      // Start report generation asynchronously
      ReportGeneratorService.generateReportAsync(report.id, reportData)
        .catch(error => {
          logger.error('Error in async report generation:', error);
        });

      res.status(201).json({ 
        report,
        message: 'Report generation started. You will be notified when it\'s ready.' 
      });
    } catch (error) {
      logger.error('Error generating report:', error);
      res.status(500).json({ message: 'Failed to generate report' });
    }
  }

  // Get report status
  static async getReportStatus(req, res) {
    try {
      const { reportId } = req.params;
      const userId = req.user.id;

      const report = await Report.findByIdAndUser(reportId, userId);
      if (!report) {
        return res.status(404).json({ message: 'Report not found' });
      }

      res.status(200).json({ report });
    } catch (error) {
      logger.error('Error fetching report status:', error);
      res.status(500).json({ message: 'Failed to fetch report status' });
    }
  }

  // Download report
  static async downloadReport(req, res) {
    try {
      const { reportId } = req.params;
      const userId = req.user.id;

      const report = await Report.findByIdAndUser(reportId, userId);
      if (!report) {
        return res.status(404).json({ message: 'Report not found' });
      }

      if (report.status !== 'COMPLETED') {
        return res.status(400).json({ message: 'Report is not ready for download' });
      }

      if (!report.filePath) {
        return res.status(404).json({ message: 'Report file not found' });
      }

      const filePath = path.join(__dirname, '..', report.filePath);
      
      try {
        await fs.access(filePath);
      } catch (error) {
        return res.status(404).json({ message: 'Report file not found on disk' });
      }

      const filename = report.filename || `report_${reportId}.${report.format.toLowerCase()}`;
      
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', report.format === 'PDF' ? 'application/pdf' : 'text/csv');
      
      res.sendFile(filePath, (err) => {
        if (err) {
          logger.error('Error sending file:', err);
          res.status(500).json({ message: 'Failed to download report' });
        } else {
          // Update download count
          Report.incrementDownloadCount(reportId).catch(error => {
            logger.error('Error updating download count:', error);
          });
        }
      });
    } catch (error) {
      logger.error('Error downloading report:', error);
      res.status(500).json({ message: 'Failed to download report' });
    }
  }

  // Delete report
  static async deleteReport(req, res) {
    try {
      const { reportId } = req.params;
      const userId = req.user.id;

      const report = await Report.findByIdAndUser(reportId, userId);
      if (!report) {
        return res.status(404).json({ message: 'Report not found' });
      }

      // Delete file if it exists
      if (report.filePath) {
        const filePath = path.join(__dirname, '..', report.filePath);
        try {
          await fs.unlink(filePath);
        } catch (error) {
          logger.warn('Could not delete report file:', error);
        }
      }

      await Report.delete(reportId);
      res.status(200).json({ message: 'Report deleted successfully' });
    } catch (error) {
      logger.error('Error deleting report:', error);
      res.status(500).json({ message: 'Failed to delete report' });
    }
  }

  // Get available report types
  static async getReportTypes(req, res) {
    try {
      const reportTypes = [
        {
          type: 'TRANSACTION_SUMMARY',
          name: 'Transaction Summary',
          description: 'Detailed summary of all transactions within a date range',
          fields: ['date_range', 'currency', 'card']
        },
        {
          type: 'BALANCE_STATEMENT',
          name: 'Balance Statement',
          description: 'Current and historical balance information for forex cards',
          fields: ['date_range', 'card']
        },
        {
          type: 'CARD_USAGE',
          name: 'Card Usage Report',
          description: 'Usage patterns and statistics for forex cards',
          fields: ['date_range', 'card']
        },
        {
          type: 'EXCHANGE_RATE',
          name: 'Exchange Rate History',
          description: 'Historical exchange rate data and trends',
          fields: ['date_range', 'currency']
        },
        {
          type: 'RECONCILIATION',
          name: 'Reconciliation Report',
          description: 'Bank reconciliation and settlement reports',
          fields: ['date_range']
        }
      ];

      res.status(200).json({ reportTypes });
    } catch (error) {
      logger.error('Error fetching report types:', error);
      res.status(500).json({ message: 'Failed to fetch report types' });
    }
  }

  // Get report preview (first few rows of data)
  static async getReportPreview(req, res) {
    try {
      const { reportId } = req.params;
      const userId = req.user.id;

      const report = await Report.findByIdAndUser(reportId, userId);
      if (!report) {
        return res.status(404).json({ message: 'Report not found' });
      }

      if (report.status !== 'COMPLETED') {
        return res.status(400).json({ message: 'Report is not ready for preview' });
      }

      // Generate preview data based on report parameters
      const reportParams = {
        type: report.type,
        startDate: report.startDate,
        endDate: report.endDate,
        currency: report.currency,
        cardId: report.cardId,
        userId: report.userId
      };

      const previewData = await DataAggregationService.getReportPreview(reportParams);

      res.status(200).json({ 
        preview: previewData.slice(0, 10), // First 10 rows
        totalRows: previewData.length,
        columns: DataAggregationService.getReportColumns(report.type)
      });
    } catch (error) {
      logger.error('Error fetching report preview:', error);
      res.status(500).json({ message: 'Failed to fetch report preview' });
    }
  }

  // Admin methods for report management
  static async getAllReports(req, res) {
    try {
      // Check if user is admin
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ message: 'Access denied' });
      }

      const { page = 1, limit = 20, status, type } = req.query;
      const offset = (page - 1) * limit;

      const reports = await Report.getAllReports({
        limit: parseInt(limit),
        offset,
        status,
        type
      });

      const totalCount = await Report.getAllReportCount({ status, type });

      res.status(200).json({
        reports,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: parseInt(limit)
        }
      });
    } catch (error) {
      logger.error('Error fetching all reports:', error);
      res.status(500).json({ message: 'Failed to fetch reports' });
    }
  }

  static async getReportStatistics(req, res) {
    try {
      // Check if user is admin
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ message: 'Access denied' });
      }

      const stats = await Report.getStatistics();
      res.status(200).json({ statistics: stats });
    } catch (error) {
      logger.error('Error fetching report statistics:', error);
      res.status(500).json({ message: 'Failed to fetch report statistics' });
    }
  }
}

module.exports = ReportController;
