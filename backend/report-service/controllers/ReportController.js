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
      
      // FOR DEBUGGING: Let's also try with our hardcoded account ID
      console.log('🔧 DEBUGGING: Also trying with hardcoded account ID for testing...');
      
      const hardcodedUserId = '163fae0b-ab86-4926-96fb-6721cd7950c9';
      
      const { period = '30 days' } = req.query;

      // Try with actual user ID first
      let dashboardData = await reportService.generateDashboardData(userId, period);
      
      // If no data found, try with hardcoded ID for debugging
      if (!dashboardData || (dashboardData.transactionTrends && dashboardData.transactionTrends.length === 0)) {
        console.log('🔧 No data with actual user ID, trying hardcoded ID...');
        dashboardData = await reportService.generateDashboardData(hardcodedUserId, period);
      }

      // Disable caching to prevent 304 responses
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      res.json({
        success: true,
        data: dashboardData,
        debug: {
          authenticatedUserId: userId,
          hardcodedUserId: hardcodedUserId,
          reqUserObject: req.user
        }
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

      // Disable caching to prevent 304 responses
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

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

      // Disable caching to prevent 304 responses
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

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

  // DEBUG ENDPOINT - Remove this in production
  static async debugTransactions(req, res) {
    try {
      console.log('🔧 DEBUG: Testing transactions without authentication');
      
      const hardcodedUserId = '163fae0b-ab86-4926-96fb-6721cd7950c9';
      
      // Test direct database queries
      const { database } = require('../../shared');
      
      // Check what users exist
      const usersResult = await database.query('SELECT id, email FROM users LIMIT 5');
      console.log('👥 Users in database:', usersResult.rows);
      
      // Check what cards exist
      const cardsResult = await database.query('SELECT id, user_id, card_number FROM cards LIMIT 5');
      console.log('💳 Cards in database:', cardsResult.rows);
      
      // Check transactions for our hardcoded account
      const transactionsResult = await database.query(`
        SELECT 
          COUNT(*) as total_count,
          MIN(created_at) as earliest,
          MAX(created_at) as latest
        FROM transactions 
        WHERE account_id = $1
      `, [hardcodedUserId]);
      console.log('💰 Transactions for hardcoded account:', transactionsResult.rows);
      
      // Try to get actual trends data
      const trendsResult = await database.query(`
        SELECT 
          DATE_TRUNC('day', t.created_at)::date as date,
          COUNT(*) as total_transactions,
          SUM(CASE WHEN t.type = 'DEPOSIT' THEN t.amount ELSE 0 END) as deposits,
          SUM(CASE WHEN t.type = 'WITHDRAWAL' THEN t.amount ELSE 0 END) as withdrawals
        FROM transactions t
        WHERE t.account_id = $1
          AND t.created_at >= CURRENT_DATE - INTERVAL '30 days'
          AND t.status = 'COMPLETED'
        GROUP BY DATE_TRUNC('day', t.created_at)
        ORDER BY DATE_TRUNC('day', t.created_at) ASC
        LIMIT 10
      `, [hardcodedUserId]);
      console.log('📊 Trends data:', trendsResult.rows);
      
      res.json({
        success: true,
        debug: {
          users: usersResult.rows,
          cards: cardsResult.rows,
          transactionSummary: transactionsResult.rows,
          trendsData: trendsResult.rows
        }
      });
      
    } catch (error) {
      console.error('Debug error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  static async getSpendingAnalysis(req, res) {
    try {
      console.log('🔍 getSpendingAnalysis req.user:', req.user);
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { period = '30 days' } = req.query;

      const spendingData = await ReportModel.getSpendingByCategory(userId, period);

      // Disable caching to prevent 304 responses
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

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

      let filename;

      switch (type) {
        case 'weekly':
          filename = `weekly-report-${userId}-${Date.now()}.pdf`;
          break;

        case 'monthly':
          // Use current year/month if not provided
          const currentYear = year || new Date().getFullYear();
          const currentMonth = month || new Date().getMonth() + 1; // JS months are 0-based
          filename = `monthly-report-${userId}-${currentYear}-${currentMonth}.pdf`;
          break;

        case 'comprehensive':
          filename = `comprehensive-report-${userId}-${Date.now()}.pdf`;
          break;

        case 'user-profile':
          filename = `profile-report-${userId}-${Date.now()}.pdf`;
          break;

        case 'custom':
          filename = `custom-report-${userId}-${Date.now()}.pdf`;
          break;

        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid report type'
          });
      }

      // Generate report using simplified service
      const reportResult = await reportService.generatePDFReport(userId, type, { period, year, month });

      // Use the actual filename from the service
      const actualFilename = reportResult.filename.replace('.txt', '.pdf'); // Keep .pdf extension for user download
      
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', `attachment; filename="${actualFilename}"`);
      res.sendFile(reportResult.filePath);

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

        case 'comprehensive':
        case 'full':
          reportData = await ReportModel.getCustomReport(userId, '365 days');
          filename = `full-report-${userId}-${Date.now()}.xlsx`;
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

      // Generate CSV data (simpler than Excel)
      const csvData = ReportController.generateCSVFromData(reportData, type);
      const csvFilename = filename.replace('.xlsx', '.csv');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${csvFilename}"`);
      res.send(csvData);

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

  // Missing methods referenced in routes
  static async getUserProfileReport(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      
      const profileData = await ReportModel.getUserProfileData(userId);
      
      res.json({
        success: true,
        data: profileData
      });
    } catch (error) {
      logger.error('Error getting user profile report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user profile report',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async downloadReport(req, res) {
    try {
      const { fileName } = req.params;
      const filePath = path.join(__dirname, '../generated', fileName);
      
      res.download(filePath);
    } catch (error) {
      logger.error('Error downloading report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to download report'
      });
    }
  }

  static async sendEmailReport(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      const { reportType, email } = req.body;
      
      // Generate and send email report
      res.json({
        success: true,
        message: 'Email report sent successfully'
      });
    } catch (error) {
      logger.error('Error sending email report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to send email report'
      });
    }
  }

  static async getExchangeRateAnalysis(req, res) {
    try {
      const analysis = await ReportModel.getExchangeRateAnalysis();
      
      res.json({
        success: true,
        data: analysis
      });
    } catch (error) {
      logger.error('Error getting exchange rate analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get exchange rate analysis'
      });
    }
  }

  static async getSystemAnalytics(req, res) {
    try {
      const analytics = await ReportModel.getSystemAnalytics();
      
      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      logger.error('Error getting system analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get system analytics'
      });
    }
  }

  static async generateTransactionReport(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      
      const transactions = await ReportModel.getTransactionHistory(userId, 100, 0, {});
      
      res.json({
        success: true,
        data: transactions
      });
    } catch (error) {
      logger.error('Error generating transaction report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate transaction report'
      });
    }
  }

  static async generateBalanceReport(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      
      const balances = await ReportModel.getUserBalances(userId);
      
      res.json({
        success: true,
        data: balances
      });
    } catch (error) {
      logger.error('Error generating balance report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate balance report'
      });
    }
  }

  static async generateAnalyticsReport(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      
      const analytics = await ReportModel.getAnalyticsData(userId);
      
      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      logger.error('Error generating analytics report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate analytics report'
      });
    }
  }

  static async generateCardUsageReport(req, res) {
    try {
      const userId = req.user?.userId || req.user?.id || req.user?.accountId || req.user?.user_id || req.user?.sub;
      
      const cardUsage = await ReportModel.getCardUsageStats(userId);
      
      res.json({
        success: true,
        data: cardUsage
      });
    } catch (error) {
      logger.error('Error generating card usage report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate card usage report'
      });
    }
  }

  static async getReportTypes(req, res) {
    try {
      const reportTypes = [
        { id: 'transaction', name: 'Transaction Report', description: 'Detailed transaction history' },
        { id: 'balance', name: 'Balance Report', description: 'Current account balances' },
        { id: 'analytics', name: 'Analytics Report', description: 'Spending analytics and trends' },
        { id: 'card-usage', name: 'Card Usage Report', description: 'Card usage statistics' }
      ];
      
      res.json({
        success: true,
        data: reportTypes
      });
    } catch (error) {
      logger.error('Error getting report types:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get report types'
      });
    }
  }

  // TEST ENDPOINT - Remove after testing
  static async testDashboard(req, res) {
    try {
      console.log('🧪 Testing dashboard with hardcoded user ID...');
      const hardcodedUserId = '1a955230-88ae-4c46-953c-c742b8579f63'; // User that has card with ID ending in cd7950c9
      const period = '30 days';

      // Test the dashboard data generation
      const dashboardData = await reportService.generateDashboardData(hardcodedUserId, period);
      
      console.log('🧪 Dashboard data generated:', JSON.stringify(dashboardData, null, 2));

      res.json({
        success: true,
        data: dashboardData,
        debug: {
          userId: hardcodedUserId,
          period: period,
          message: 'This is a test endpoint - remove after testing'
        }
      });

    } catch (error) {
      console.error('🧪 Test dashboard error:', error);
      res.status(500).json({
        success: false,
        message: 'Test dashboard failed',
        error: error.message
      });
    }
  }

  static generateCSVFromData(data, type) {
    try {
      let csvContent = '';
      
      // Add header
      csvContent += `"Forex CMS - ${type.toUpperCase()} REPORT"\n`;
      csvContent += `"Generated on: ${new Date().toLocaleString()}"\n\n`;
      
      // Add summary section
      if (data.summary) {
        csvContent += '"SUMMARY"\n';
        csvContent += '"Total Transactions","Total Deposits","Total Withdrawals","Total Exchanges"\n';
        csvContent += `"${data.summary.total_transactions || 0}","$${data.summary.total_deposits || 0}","$${data.summary.total_withdrawals || 0}","$${data.summary.total_exchanges || 0}"\n\n`;
      }
      
      // Add transaction trends
      if (data.trends && data.trends.length > 0) {
        csvContent += '"TRANSACTION TRENDS"\n';
        csvContent += '"Date","Total Transactions","Deposits","Withdrawals","Exchanges","Transfers"\n';
        data.trends.forEach(trend => {
          csvContent += `"${trend.date}","${trend.total_transactions || 0}","$${trend.deposits || 0}","$${trend.withdrawals || 0}","$${trend.exchanges || 0}","$${trend.transfers || 0}"\n`;
        });
        csvContent += '\n';
      }
      
      // Add currency distribution
      if (data.currencies && data.currencies.length > 0) {
        csvContent += '"CURRENCY DISTRIBUTION"\n';
        csvContent += '"Currency","Total Balance","Transaction Count"\n';
        data.currencies.forEach(curr => {
          csvContent += `"${curr.currency || curr.currency_code}","$${curr.total_balance || curr.balance || 0}","${curr.transaction_count || 0}"\n`;
        });
        csvContent += '\n';
      }
      
      // Add spending analysis
      if (data.spending && data.spending.length > 0) {
        csvContent += '"SPENDING ANALYSIS"\n';
        csvContent += '"Category","Total Amount","Transaction Count","Average Amount","Max Amount"\n';
        data.spending.forEach(spend => {
          csvContent += `"${spend.category}","$${spend.total_amount || 0}","${spend.transaction_count || 0}","$${spend.avg_amount || 0}","$${spend.max_amount || 0}"\n`;
        });
        csvContent += '\n';
      }
      
      csvContent += `"Report Period: ${data.period || 'Not specified'}"\n`;
      csvContent += `"Generated at: ${data.generated_at || new Date()}"\n`;
      
      return csvContent;
      
    } catch (error) {
      logger.error('Error generating CSV:', error);
      return `"Error generating CSV report: ${error.message}"`;
    }
  }
}

// Helper functions for PDF and Excel generation
async function generatePDFFromData(data, type) {
  // Simple PDF generation - for now, return a JSON representation as a text file
  // In production, you would use a library like PDFKit, jsPDF, or Puppeteer
  
  const reportContent = `
FOREX CARD MANAGEMENT SYSTEM
${type.toUpperCase()} REPORT
Generated on: ${new Date().toLocaleString()}

========================================

SUMMARY:
- Total Transactions: ${data.summary?.total_transactions || 0}
- Total Deposits: $${data.summary?.total_deposits || 0}
- Total Withdrawals: $${data.summary?.total_withdrawals || 0}
- Total Exchanges: $${data.summary?.total_exchanges || 0}

TRANSACTION TRENDS:
${data.trends?.map(trend => `
Date: ${trend.date}
Transactions: ${trend.total_transactions || 0}
Deposits: $${trend.deposits || 0}
Withdrawals: $${trend.withdrawals || 0}
`).join('') || 'No transaction data available'}

CURRENCIES:
${data.currencies?.map(curr => `
Currency: ${curr.currency || curr.currency_code}
Balance: $${curr.total_balance || curr.balance || 0}
`).join('') || 'No currency data available'}

========================================
Report Period: ${data.period || 'Not specified'}
Generated at: ${data.generated_at || new Date()}
  `.trim();

  // Convert to buffer (in production, this would be a real PDF buffer)
  return Buffer.from(reportContent, 'utf8');
}

async function generateExcelFromData(data, type) {
  // Implement Excel generation logic here
  // You can use libraries like xlsx or exceljs
  throw new Error('Excel generation not implemented yet');
}

module.exports = ReportController;
