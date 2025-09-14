const fs = require('fs').promises;
const path = require('path');
const ReportModel  static async getSpendingAnalysis(req, res) {
    try {
      console.log('🔍 getSpendingAnalysis req.user:', req.user);
      const userId = req.user?.userId || req.user?.id || req.user?.accountId;
      const { period = '30 days' } = req.query;quire('../models/ReportModel');
const reportService = require('../services/ReportService');
const EmailSchedulerService = require('../services/EmailSchedulerService');
const { createLogger } = require('../../shared/logger');

const logger = createLogger('report-controller');

class ReportController {
  // Dashboard Analytics Endpoints
  static async getDashboardData(req, res) {
    try {
      console.log('🔍 req.user:', req.user);
      console.log('🔍 req.user keys:', req.user ? Object.keys(req.user) : 'req.user is undefined');
      
      // Try different possible property names
      const userId = req.user?.userId || req.user?.id || req.user?.accountId;
      console.log('🔍 Extracted userId:', userId);
      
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
      const userId = req.user?.userId || req.user?.id || req.user?.accountId;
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
      const userId = req.user?.userId || req.user?.id || req.user?.accountId;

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
      const { userId } = req.user;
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
      const { userId } = req.user;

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

  // User Profile Reports
  static async getUserProfileReport(req, res) {
    try {
      const { userId } = req.user;

      const userSummary = await ReportModel.getUserSummary(userId);

      if (!userSummary) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: userSummary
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

  static async getTransactionHistory(req, res) {
    try {
      const { userId } = req.user;
      const { 
        limit = 50, 
        offset = 0, 
        startDate, 
        endDate, 
        type, 
        currency 
      } = req.query;

      const filters = {};
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;
      if (type) filters.type = type;
      if (currency) filters.currency = currency;

      const transactions = await ReportModel.getTransactionHistory(
        userId, 
        parseInt(limit), 
        parseInt(offset), 
        filters
      );

      res.json({
        success: true,
        data: transactions,
        pagination: {
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: transactions.length === parseInt(limit)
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

  // PDF Report Generation
  static async generatePDFReport(req, res) {
    try {
      const { userId } = req.user;
      const { reportType, period } = req.body;

      let reportData;
      let options = {};

      switch (reportType) {
        case 'weekly':
          const weekStart = new Date();
          weekStart.setDate(weekStart.getDate() - 7);
          reportData = await ReportModel.getWeeklyReport(userId, weekStart);
          options = { startDate: weekStart, endDate: new Date() };
          break;

        case 'monthly':
          const monthStart = new Date();
          monthStart.setMonth(monthStart.getMonth() - 1);
          reportData = await ReportModel.getMonthlyReport(userId, monthStart);
          options = { startDate: monthStart, endDate: new Date() };
          break;

        case 'user-profile':
          reportData = await ReportModel.getUserSummary(userId);
          break;

        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid report type'
          });
      }

      const { fileName, filePath } = await reportService.generatePDFReport(
        userId, 
        reportType, 
        reportData, 
        options
      );

      res.json({
        success: true,
        data: {
          fileName,
          downloadUrl: `/api/reports/download/${fileName}`
        }
      });

    } catch (error) {
      logger.error('Error generating PDF report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate PDF report',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async downloadReport(req, res) {
    try {
      const { fileName } = req.params;
      const filePath = path.join(__dirname, '../generated', fileName);

      // Check if file exists
      try {
        await fs.access(filePath);
      } catch {
        return res.status(404).json({
          success: false,
          message: 'Report not found'
        });
      }

      res.download(filePath, fileName, (err) => {
        if (err) {
          logger.error('Error downloading report:', err);
          res.status(500).json({
            success: false,
            message: 'Failed to download report'
          });
        }
      });

    } catch (error) {
      logger.error('Error in download report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to download report',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Email Reports
  static async sendEmailReport(req, res) {
    try {
      const { userId } = req.user;
      const { reportType, email } = req.body;

      // Validate email (should be user's email or admin)
      if (email !== req.user.email && req.user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized to send report to this email'
        });
      }

      const result = await EmailSchedulerService.sendCustomReport(
        userId, 
        email, 
        reportType
      );

      res.json({
        success: true,
        message: 'Report sent successfully',
        data: result
      });

    } catch (error) {
      logger.error('Error sending email report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to send email report',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Exchange Rate Analytics
  static async getExchangeRateAnalysis(req, res) {
    try {
      const { baseCurrency = 'USD', period = '30 days' } = req.query;

      const analysis = await reportService.generateExchangeRateAnalysis(baseCurrency, period);

      res.json({
        success: true,
        data: analysis
      });

    } catch (error) {
      logger.error('Error getting exchange rate analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get exchange rate analysis',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Admin Analytics
  static async getSystemAnalytics(req, res) {
    try {
      // Check if user is admin
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Admin access required'
        });
      }

      const analytics = await reportService.generateSystemAnalytics();

      res.json({
        success: true,
        data: analytics
      });

    } catch (error) {
      logger.error('Error getting system analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get system analytics',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Legacy methods (keeping for backward compatibility)
  static async generateTransactionReport(req, res) {
    try {
      const { userId, format = 'json', startDate, endDate, currency } = req.query;
      
      const query = `
        SELECT 
          t.id,
          t.user_id,
          t.card_id,
          t.amount,
          t.currency,
          t.transaction_type,
          t.description,
          t.merchant_name,
          t.created_at,
          fc.card_number,
          fc.card_type
        FROM transactions t
        LEFT JOIN forex_cards fc ON t.card_id = fc.id
        WHERE t.user_id = $1
        ${startDate ? 'AND t.created_at >= $2' : ''}
        ${endDate ? 'AND t.created_at <= $3' : ''}
        ${currency ? 'AND t.currency = $4' : ''}
        ORDER BY t.created_at DESC
      `;

      const params = [userId];
      if (startDate) params.push(startDate);
      if (endDate) params.push(endDate);
      if (currency) params.push(currency);

      const result = await database.query(query, params);
      const transactions = result.rows;

      if (format === 'pdf') {
        const pdfBuffer = await ReportController.generateTransactionPDF(transactions, { startDate, endDate, currency });
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="transaction-report-${Date.now()}.pdf"`);
        res.send(pdfBuffer);
      } else if (format === 'csv') {
        const csvData = ReportController.generateTransactionCSV(transactions);
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="transaction-report-${Date.now()}.csv"`);
        res.send(csvData);
      } else {
        // Calculate summary
        const summary = {
          totalTransactions: transactions.length,
          totalAmount: transactions.reduce((sum, t) => sum + parseFloat(t.amount), 0),
          currencies: [...new Set(transactions.map(t => t.currency))],
          dateRange: { startDate, endDate }
        };

        res.json({
          success: true,
          data: {
            transactions,
            summary
          }
        });
      }
    } catch (error) {
      serviceLogger.error('Error generating transaction report:', error);
      res.status(500).json({ error: 'Failed to generate transaction report' });
    }
  }

  // Generate balance report
  static async generateBalanceReport(req, res) {
    try {
      const { userId, format = 'json' } = req.query;

      const query = `
        SELECT 
          fc.id,
          fc.card_number,
          fc.card_type,
          fc.currency,
          fc.balance,
          fc.credit_limit,
          fc.status,
          fc.created_at
        FROM forex_cards fc
        WHERE fc.user_id = $1
        ORDER BY fc.created_at DESC
      `;

      const result = await database.query(query, [userId]);
      const cards = result.rows;

      const summary = {
        totalCards: cards.length,
        totalBalance: cards.reduce((sum, card) => sum + parseFloat(card.balance), 0),
        activeCards: cards.filter(card => card.status === 'active').length,
        currencies: [...new Set(cards.map(card => card.currency))]
      };

      if (format === 'pdf') {
        const pdfBuffer = await ReportController.generateBalancePDF(cards, summary);
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="balance-report-${Date.now()}.pdf"`);
        res.send(pdfBuffer);
      } else {
        res.json({
          success: true,
          data: {
            cards,
            summary
          }
        });
      }
    } catch (error) {
      serviceLogger.error('Error generating balance report:', error);
      res.status(500).json({ error: 'Failed to generate balance report' });
    }
  }

  // Generate analytics report
  static async generateAnalyticsReport(req, res) {
    try {
      const { userId, period = '30d' } = req.query;

      const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 365;
      
      const analyticsQuery = `
        WITH transaction_analytics AS (
          SELECT 
            DATE_TRUNC('day', created_at) as date,
            currency,
            transaction_type,
            COUNT(*) as transaction_count,
            SUM(amount) as total_amount
          FROM transactions 
          WHERE user_id = $1 
            AND created_at >= NOW() - INTERVAL '${days} days'
          GROUP BY DATE_TRUNC('day', created_at), currency, transaction_type
          ORDER BY date DESC
        ),
        monthly_summary AS (
          SELECT 
            currency,
            COUNT(*) as total_transactions,
            SUM(amount) as total_spent,
            AVG(amount) as avg_transaction
          FROM transactions 
          WHERE user_id = $1 
            AND created_at >= NOW() - INTERVAL '${days} days'
          GROUP BY currency
        )
        SELECT 
          'daily' as type,
          json_agg(ta.*) as data
        FROM transaction_analytics ta
        UNION ALL
        SELECT 
          'summary' as type,
          json_agg(ms.*) as data
        FROM monthly_summary ms
      `;

      const result = await database.query(analyticsQuery, [userId]);
      const analytics = {};
      
      result.rows.forEach(row => {
        analytics[row.type] = row.data;
      });

      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      serviceLogger.error('Error generating analytics report:', error);
      res.status(500).json({ error: 'Failed to generate analytics report' });
    }
  }

  // Generate card usage report
  static async generateCardUsageReport(req, res) {
    try {
      const { userId } = req.query;

      const query = `
        SELECT 
          fc.card_number,
          fc.card_type,
          fc.currency,
          COUNT(t.id) as transaction_count,
          COALESCE(SUM(t.amount), 0) as total_spent,
          MAX(t.created_at) as last_used,
          fc.status
        FROM forex_cards fc
        LEFT JOIN transactions t ON fc.id = t.card_id
        WHERE fc.user_id = $1
        GROUP BY fc.id, fc.card_number, fc.card_type, fc.currency, fc.status
        ORDER BY total_spent DESC
      `;

      const result = await database.query(query, [userId]);
      const cardUsage = result.rows;

      res.json({
        success: true,
        data: cardUsage
      });
    } catch (error) {
      serviceLogger.error('Error generating card usage report:', error);
      res.status(500).json({ error: 'Failed to generate card usage report' });
    }
  }

  // Get available report types
  static async getReportTypes(req, res) {
    try {
      const reportTypes = [
        {
          type: 'transactions',
          name: 'Transaction Report',
          description: 'Detailed transaction history',
          formats: ['json', 'pdf', 'csv']
        },
        {
          type: 'balances',
          name: 'Balance Report',
          description: 'Current card balances and limits',
          formats: ['json', 'pdf']
        },
        {
          type: 'analytics',
          name: 'Analytics Report',
          description: 'Spending patterns and trends',
          formats: ['json']
        },
        {
          type: 'card-usage',
          name: 'Card Usage Report',
          description: 'Individual card usage statistics',
          formats: ['json', 'pdf']
        }
      ];

      res.json({
        success: true,
        data: reportTypes
      });
    } catch (error) {
      serviceLogger.error('Error getting report types:', error);
      res.status(500).json({ error: 'Failed to get report types' });
    }
  }

  // Helper method to generate PDF
  static async generateTransactionPDF(transactions, options) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument();
        const buffers = [];

        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          resolve(pdfData);
        });

        // Header
        doc.fontSize(20).text('Transaction Report', 50, 50);
        doc.fontSize(12).text(`Generated on: ${new Date().toLocaleDateString()}`, 50, 80);
        
        if (options.startDate || options.endDate) {
          doc.text(`Period: ${options.startDate || 'Start'} to ${options.endDate || 'End'}`, 50, 100);
        }

        // Table headers
        let yPosition = 140;
        doc.fontSize(10)
           .text('Date', 50, yPosition)
           .text('Amount', 150, yPosition)
           .text('Currency', 200, yPosition)
           .text('Type', 250, yPosition)
           .text('Description', 300, yPosition);

        yPosition += 20;

        // Table data
        transactions.forEach((transaction, index) => {
          if (yPosition > 700) {
            doc.addPage();
            yPosition = 50;
          }

          doc.text(new Date(transaction.created_at).toLocaleDateString(), 50, yPosition)
             .text(transaction.amount.toString(), 150, yPosition)
             .text(transaction.currency, 200, yPosition)
             .text(transaction.transaction_type, 250, yPosition)
             .text(transaction.description || 'N/A', 300, yPosition);

          yPosition += 15;
        });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  // Helper method to generate CSV
  static generateTransactionCSV(transactions) {
    const headers = ['Date', 'Amount', 'Currency', 'Type', 'Description', 'Merchant', 'Card Number'];
    const csvRows = [headers.join(',')];

    transactions.forEach(transaction => {
      const row = [
        new Date(transaction.created_at).toLocaleDateString(),
        transaction.amount,
        transaction.currency,
        transaction.transaction_type,
        `"${transaction.description || ''}"`,
        `"${transaction.merchant_name || ''}"`,
        transaction.card_number || ''
      ];
      csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
  }

  // Helper method to generate balance PDF
  static async generateBalancePDF(cards, summary) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument();
        const buffers = [];

        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          resolve(pdfData);
        });

        // Header
        doc.fontSize(20).text('Balance Report', 50, 50);
        doc.fontSize(12).text(`Generated on: ${new Date().toLocaleDateString()}`, 50, 80);

        // Summary
        let yPosition = 120;
        doc.fontSize(14).text('Summary', 50, yPosition);
        yPosition += 20;
        doc.fontSize(10)
           .text(`Total Cards: ${summary.totalCards}`, 50, yPosition)
           .text(`Active Cards: ${summary.activeCards}`, 200, yPosition)
           .text(`Total Balance: ${summary.totalBalance.toFixed(2)}`, 350, yPosition);

        yPosition += 40;

        // Table headers
        doc.fontSize(10)
           .text('Card Number', 50, yPosition)
           .text('Type', 150, yPosition)
           .text('Currency', 200, yPosition)
           .text('Balance', 250, yPosition)
           .text('Credit Limit', 300, yPosition)
           .text('Status', 400, yPosition);

        yPosition += 20;

        // Table data
        cards.forEach((card) => {
          if (yPosition > 700) {
            doc.addPage();
            yPosition = 50;
          }

          doc.text(card.card_number, 50, yPosition)
             .text(card.card_type, 150, yPosition)
             .text(card.currency, 200, yPosition)
             .text(card.balance.toString(), 250, yPosition)
             .text(card.credit_limit ? card.credit_limit.toString() : 'N/A', 300, yPosition)
             .text(card.status, 400, yPosition);

          yPosition += 15;
        });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}

module.exports = ReportController;
