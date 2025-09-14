const fs = require('fs').promises;
const path = require('path');
const ReportModel = require('../models/ReportModel');
const reportService = require('../services/ReportService');
const EmailSchedulerService = require('../services/EmailSchedulerService');
const { createLogger } = require('../../shared/logger');

const logger = createLogger('report-controller');

class ReportController {
  // Dashboard Analytics Endpoints
  static async getDashboardData(req, res) {
    try {
      console.log('🔍 Full req.user object:', JSON.stringify(req.user, null, 2));
      console.log('🔍 req.user keys:', req.user ? Object.keys(req.user) : 'req.user is undefined');
      
      // Try all possible user ID properties
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      console.log('🔍 Extracted userId:', userId);
      
      if (!userId) {
        console.log('❌ No user ID found in req.user');
        return res.status(400).json({
          success: false,
          message: 'User ID not found in request'
        });
      }
      
      const { period = '30 days' } = req.query;

      const dashboardData = await reportService.generateDashboardData(userId, period);

      res.json({
        success: true,
        data: dashboardData
      });

    } catch (error) {
      logger.error('Error getting dashboard data:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate dashboard data',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getTransactionTrends(req, res) {
    try {
      console.log('🔍 getTransactionTrends req.user:', req.user);
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { period = '30 days' } = req.query;

      const trends = await ReportModel.getTransactionTrends(userId, period);

      res.json({
        success: true,
        data: trends
      });

    } catch (error) {
      logger.error('Error getting transaction trends:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get transaction trends',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getCurrencyDistribution(req, res) {
    try {
      console.log('🔍 getCurrencyDistribution req.user:', req.user);
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;

      const distribution = await ReportModel.getCurrencyDistribution(userId);

      res.json({
        success: true,
        data: distribution
      });

    } catch (error) {
      logger.error('Error getting currency distribution:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get currency distribution',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getSpendingAnalysis(req, res) {
    try {
      console.log('🔍 getSpendingAnalysis req.user:', req.user);
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { period = '30 days' } = req.query;

      const spendingData = await ReportModel.getSpendingByCategory(userId, period);

      res.json({
        success: true,
        data: spendingData
      });

    } catch (error) {
      logger.error('Error getting spending analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get spending analysis',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getMonthlyComparison(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;

      const comparison = await ReportModel.getMonthlyComparison(userId);

      res.json({
        success: true,
        data: comparison
      });

    } catch (error) {
      logger.error('Error getting monthly comparison:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get monthly comparison',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getTransactionHistory(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { limit = 50, offset = 0, ...filters } = req.query;

      const transactions = await ReportModel.getTransactionHistory(
        userId, 
        parseInt(limit), 
        parseInt(offset), 
        filters
      );

      const totalCount = await ReportModel.getTransactionCount(userId, filters);

      res.json({
        success: true,
        data: {
          transactions,
          pagination: {
            total: totalCount,
            limit: parseInt(limit),
            offset: parseInt(offset),
            hasMore: (parseInt(offset) + parseInt(limit)) < totalCount
          }
        }
      });

    } catch (error) {
      logger.error('Error getting transaction history:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get transaction history',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getRiskAnalytics(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { period = '30 days' } = req.query;

      const riskData = await ReportModel.getRiskAnalytics(userId, period);

      res.json({
        success: true,
        data: riskData
      });

    } catch (error) {
      logger.error('Error getting risk analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get risk analytics',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // PDF and Excel Report Generation
  static async generatePDFReport(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { type = 'monthly', period, year, month } = req.body;

      let reportData;
      let filename;

      switch (type) {
        case 'weekly':
          reportData = await ReportModel.getWeeklyReport(userId, period);
          filename = `weekly-report-${userId}-${Date.now()}.pdf`;
          break;

        case 'monthly':
          reportData = await ReportModel.getMonthlyReport(userId, year, month);
          filename = `monthly-report-${userId}-${year}-${month}.pdf`;
          break;

        case 'custom':
          reportData = await ReportModel.getCustomReport(userId, period);
          filename = `custom-report-${userId}-${Date.now()}.pdf`;
          break;

        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid report type'
          });
      }

      // Generate PDF using a PDF library (you'll need to implement this)
      const pdfBuffer = await generatePDFFromData(reportData, type);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdfBuffer);

    } catch (error) {
      logger.error('Error generating PDF report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate PDF report',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async generateExcelReport(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { type = 'monthly', period, year, month } = req.body;

      let reportData;
      let filename;

      switch (type) {
        case 'weekly':
          reportData = await ReportModel.getWeeklyReport(userId, period);
          filename = `weekly-report-${userId}-${Date.now()}.xlsx`;
          break;

        case 'monthly':
          reportData = await ReportModel.getMonthlyReport(userId, year, month);
          filename = `monthly-report-${userId}-${year}-${month}.xlsx`;
          break;

        case 'custom':
          reportData = await ReportModel.getCustomReport(userId, period);
          filename = `custom-report-${userId}-${Date.now()}.xlsx`;
          break;

        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid report type'
          });
      }

      // Generate Excel using a library like xlsx
      const excelBuffer = await generateExcelFromData(reportData, type);

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(excelBuffer);

    } catch (error) {
      logger.error('Error generating Excel report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate Excel report',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Email Report Scheduling
  static async scheduleEmailReport(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { type, frequency, email, format = 'pdf' } = req.body;

      const scheduleId = await EmailSchedulerService.scheduleReport({
        userId,
        type,
        frequency,
        email,
        format
      });

      res.json({
        success: true,
        data: { scheduleId },
        message: 'Email report scheduled successfully'
      });

    } catch (error) {
      logger.error('Error scheduling email report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to schedule email report',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getEmailSchedules(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;

      const schedules = await EmailSchedulerService.getUserSchedules(userId);

      res.json({
        success: true,
        data: schedules
      });

    } catch (error) {
      logger.error('Error getting email schedules:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get email schedules',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async updateEmailSchedule(req, res) {
    try {
      const { scheduleId } = req.params;
      const { frequency, email, format, isActive } = req.body;

      await EmailSchedulerService.updateSchedule(scheduleId, {
        frequency,
        email,
        format,
        isActive
      });

      res.json({
        success: true,
        message: 'Email schedule updated successfully'
      });

    } catch (error) {
      logger.error('Error updating email schedule:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update email schedule',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async deleteEmailSchedule(req, res) {
    try {
      const { scheduleId } = req.params;

      await EmailSchedulerService.deleteSchedule(scheduleId);

      res.json({
        success: true,
        message: 'Email schedule deleted successfully'
      });

    } catch (error) {
      logger.error('Error deleting email schedule:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete email schedule',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Performance and System Analytics
  static async getPerformanceMetrics(req, res) {
    try {
      const { period = '30 days' } = req.query;

      const metrics = await ReportModel.getPerformanceMetrics(period);

      res.json({
        success: true,
        data: metrics
      });

    } catch (error) {
      logger.error('Error getting performance metrics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get performance metrics',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getExchangeRateTrends(req, res) {
    try {
      const { baseCurrency = 'USD', period = '30 days' } = req.query;

      const trends = await ReportModel.getExchangeRateTrends(baseCurrency, period);

      res.json({
        success: true,
        data: trends
      });

    } catch (error) {
      logger.error('Error getting exchange rate trends:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get exchange rate trends',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Budget and Financial Planning
  static async getBudgetAnalysis(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { period = '30 days' } = req.query;

      const budgetData = await ReportModel.getBudgetAnalysis(userId, period);

      res.json({
        success: true,
        data: budgetData
      });

    } catch (error) {
      logger.error('Error getting budget analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get budget analysis',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getCardUsageStats(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { period = '30 days' } = req.query;

      const cardStats = await ReportModel.getCardUsageStats(userId, period);

      res.json({
        success: true,
        data: cardStats
      });

    } catch (error) {
      logger.error('Error getting card usage stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get card usage stats',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

// Helper functions for PDF and Excel generation (to be implemented)
async function generatePDFFromData(data, type) {
  // Implement PDF generation logic here
  // You can use libraries like puppeteer, jsPDF, or PDFKit
  throw new Error('PDF generation not implemented yet');
}

async function generateExcelFromData(data, type) {
  // Implement Excel generation logic here
  // You can use libraries like xlsx or exceljs
  throw new Error('Excel generation not implemented yet');
}

module.exports = ReportController;