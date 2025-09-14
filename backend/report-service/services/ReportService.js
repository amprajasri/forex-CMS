const PDFDocument = require('pdfkit');
const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');
const moment = require('moment');
const ReportModel = require('../models/ReportModel');
const { createLogger } = require('../../shared/logger');

const logger = createLogger('report-service');

class ReportService {
  constructor() {
    this.generatedDir = path.join(__dirname, '../generated');
    this.templatesDir = path.join(__dirname, '../templates');
    // Don't call async method in constructor
  }

  async ensureDirectories() {
    try {
      await fsPromises.mkdir(this.generatedDir, { recursive: true });
      await fsPromises.mkdir(this.templatesDir, { recursive: true });
    } catch (error) {
      logger.error('Error creating directories:', error);
    }
  }

  // Dashboard Data Generation
  async generateDashboardData(userId, period = '30 days') {
    try {
      const [
        transactionTrends,
        currencyDistribution,
        spendingByCategory,
        monthlyComparison,
        userSummary
      ] = await Promise.all([
        ReportModel.getTransactionTrends(userId, period),
        ReportModel.getCurrencyDistribution(userId),
        ReportModel.getSpendingByCategory(userId, period),
        ReportModel.getMonthlyComparison(userId),
        ReportModel.getUserSummary(userId)
      ]);

      return {
        summary: userSummary,
        charts: {
          transactionTrends: this.formatChartData(transactionTrends, 'date', ['deposits', 'withdrawals', 'exchanges', 'transfers']),
          currencyDistribution: this.formatPieChartData(currencyDistribution, 'currency', 'total_balance'),
          spendingByCategory: this.formatBarChartData(spendingByCategory, 'category', 'total_amount'),
          monthlyComparison: this.formatChartData(monthlyComparison, 'month', ['deposits', 'withdrawals', 'exchanges'])
        },
        statistics: {
          totalTransactions: transactionTrends.reduce((sum, day) => sum + parseInt(day.total_transactions || 0), 0),
          totalDeposits: transactionTrends.reduce((sum, day) => sum + parseFloat(day.deposits || 0), 0),
          totalWithdrawals: transactionTrends.reduce((sum, day) => sum + parseFloat(day.withdrawals || 0), 0),
          totalExchanges: transactionTrends.reduce((sum, day) => sum + parseFloat(day.exchanges || 0), 0),
          activeCurrencies: currencyDistribution.length,
          totalBalance: currencyDistribution.reduce((sum, curr) => sum + parseFloat(curr.total_balance || 0), 0)
        }
      };
    } catch (error) {
      logger.error('Error generating dashboard data:', error);
      throw error;
    }
  }

  // Format data for different chart types
  formatChartData(data, labelField, valueFields) {
    const labels = data.map(item => moment(item[labelField]).format('MMM DD'));
    const datasets = valueFields.map(field => ({
      label: field.charAt(0).toUpperCase() + field.slice(1),
      data: data.map(item => parseFloat(item[field] || 0)),
      field: field
    }));

    return { labels, datasets };
  }

  formatPieChartData(data, labelField, valueField) {
    return {
      labels: data.map(item => item[labelField]),
      data: data.map(item => parseFloat(item[valueField] || 0)),
      colors: this.generateColors(data.length)
    };
  }

  formatBarChartData(data, labelField, valueField) {
    return {
      labels: data.map(item => item[labelField]),
      data: data.map(item => parseFloat(item[valueField] || 0)),
      colors: this.generateColors(data.length)
    };
  }

  generateColors(count) {
    const colors = [
      '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
      '#FF9F40', '#FF6384', '#C9CBCF', '#4BC0C0', '#FF9F40'
    ];
    return Array.from({ length: count }, (_, i) => colors[i % colors.length]);
  }

  // PDF Report Generation
  async generatePDFReport(userId, reportType, data, options = {}) {
    try {
      // Ensure directories exist
      await this.ensureDirectories();
      
      const doc = new PDFDocument({ margin: 50 });
      const fileName = `${reportType}-report-${userId}-${Date.now()}.pdf`;
      const filePath = path.join(this.generatedDir, fileName);

      // Create write stream
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Add header
      await this.addReportHeader(doc, reportType, options);

      // Add content based on report type
      switch (reportType) {
        case 'weekly':
          await this.addWeeklyReportContent(doc, data);
          break;
        case 'monthly':
          await this.addMonthlyReportContent(doc, data);
          break;
        case 'user-profile':
          await this.addUserProfileContent(doc, data);
          break;
        default:
          await this.addGenericReportContent(doc, data);
      }

      // Add footer
      this.addReportFooter(doc);

      // Finalize the PDF
      doc.end();

      // Wait for stream to finish
      await new Promise((resolve, reject) => {
        stream.on('finish', resolve);
        stream.on('error', reject);
      });

      logger.info(`PDF report generated: ${fileName}`);
      return { fileName, filePath };

    } catch (error) {
      logger.error('Error generating PDF report:', error);
      throw error;
    }
  }

  async addReportHeader(doc, reportType, options) {
    // Add logo/title
    doc.fontSize(24)
       .fillColor('#2C3E50')
       .text('Forex CMS Report', 50, 50);

    doc.fontSize(16)
       .fillColor('#7F8C8D')
       .text(this.getReportTitle(reportType), 50, 80);

    // Add date range
    if (options.startDate && options.endDate) {
      doc.fontSize(12)
         .fillColor('#95A5A6')
         .text(`Period: ${moment(options.startDate).format('MMM DD, YYYY')} - ${moment(options.endDate).format('MMM DD, YYYY')}`, 50, 110);
    }

    // Add generation date
    doc.fontSize(10)
       .fillColor('#BDC3C7')
       .text(`Generated on: ${moment().format('MMMM DD, YYYY [at] HH:mm')}`, 50, 130);

    // Add line separator
    doc.moveTo(50, 150)
       .lineTo(550, 150)
       .strokeColor('#ECF0F1')
       .stroke();

    return 170; // Return Y position for next content
  }

  getReportTitle(reportType) {
    const titles = {
      'weekly': 'Weekly Transaction Report',
      'monthly': 'Monthly Transaction Report',
      'user-profile': 'User Profile Report',
      'dashboard': 'Dashboard Analytics Report'
    };
    return titles[reportType] || 'Transaction Report';
  }

  async addWeeklyReportContent(doc, data) {
    let yPos = 180;

    // Add debugging
    logger.info('Weekly report data:', data);

    // Summary section
    doc.fontSize(16)
       .fillColor('#2C3E50')
       .text('Weekly Summary', 50, yPos);

    yPos += 30;

    // Handle different data structures
    const summary = data?.data || data || {};
    const summaryItems = [
      { label: 'Total Transactions', value: summary.total_transactions || 0 },
      { label: 'Total Deposits', value: `$${parseFloat(summary.total_deposits || 0).toFixed(2)}` },
      { label: 'Total Withdrawals', value: `$${parseFloat(summary.total_withdrawals || 0).toFixed(2)}` },
      { label: 'Total Exchanges', value: `$${parseFloat(summary.total_exchanges || 0).toFixed(2)}` },
      { label: 'Total Transfers', value: `$${parseFloat(summary.total_transfers || 0).toFixed(2)}` }
    ];

    summaryItems.forEach(item => {
      doc.fontSize(12)
         .fillColor('#34495E')
         .text(item.label + ':', 70, yPos)
         .text(item.value, 250, yPos);
      yPos += 20;
    });

    return yPos;
  }

  async addMonthlyReportContent(doc, data) {
    console.log('addMonthlyReportContent data:', JSON.stringify(data, null, 2));
    let yPos = 180;

    // Monthly Summary
    doc.fontSize(16)
       .fillColor('#2C3E50')
       .text('Monthly Summary', 50, yPos);

    yPos += 30;

    try {
      const summary = data?.data || data || {};
      const summaryItems = [
        { label: 'Total Transactions', value: summary.total_transactions || 0 },
        { label: 'Total Deposits', value: `$${parseFloat(summary.total_deposits || 0).toFixed(2)}` },
        { label: 'Total Withdrawals', value: `$${parseFloat(summary.total_withdrawals || 0).toFixed(2)}` },
        { label: 'Total Exchanges', value: `$${parseFloat(summary.total_exchanges || 0).toFixed(2)}` },
        { label: 'Total Transfers', value: `$${parseFloat(summary.total_transfers || 0).toFixed(2)}` }
      ];

      summaryItems.forEach(item => {
        doc.fontSize(12)
           .fillColor('#34495E')
           .text(item.label + ':', 70, yPos)
           .text(item.value, 250, yPos);
        yPos += 20;
      });

      // Currency breakdown
      if (summary.currency_breakdown && summary.currency_breakdown.length > 0) {
        yPos += 20;
        doc.fontSize(16)
           .fillColor('#2C3E50')
           .text('Currency Balances', 50, yPos);

        yPos += 30;

        summary.currency_breakdown.forEach(curr => {
          doc.fontSize(12)
             .fillColor('#34495E')
             .text(`${curr.currency}:`, 70, yPos)
             .text(`${parseFloat(curr.balance || 0).toFixed(2)}`, 250, yPos);
          yPos += 20;
        });
      }
    } catch (error) {
      console.error('Error in addMonthlyReportContent:', error);
      doc.fontSize(12)
         .fillColor('#E74C3C')
         .text('Error loading monthly report data', 50, yPos);
      yPos += 20;
    }

    return yPos;
  }

  async addUserProfileContent(doc, data) {
    console.log('addUserProfileContent data:', JSON.stringify(data, null, 2));
    let yPos = 180;

    // User Information
    doc.fontSize(16)
       .fillColor('#2C3E50')
       .text('Profile Information', 50, yPos);

    yPos += 30;

    try {
      const profile = data?.data || data || {};
      const profileItems = [
        { label: 'Name', value: `${profile.first_name || 'N/A'} ${profile.last_name || ''}` },
        { label: 'Email', value: profile.email || 'N/A' },
        { label: 'Member Since', value: profile.member_since ? moment(profile.member_since).format('MMMM DD, YYYY') : 'N/A' },
        { label: 'Total Cards', value: profile.total_cards || 0 },
        { label: 'Currencies Used', value: profile.currencies_used || 0 },
        { label: 'Total Balance', value: `$${parseFloat(profile.total_balance || 0).toFixed(2)}` },
        { label: 'Total Transactions', value: profile.total_transactions || 0 },
        { label: 'Last Transaction', value: profile.last_transaction_date ? moment(profile.last_transaction_date).format('MMMM DD, YYYY') : 'None' }
      ];

      profileItems.forEach(item => {
        doc.fontSize(12)
           .fillColor('#34495E')
           .text(item.label + ':', 70, yPos)
           .text(item.value, 250, yPos);
        yPos += 20;
      });
    } catch (error) {
      console.error('Error in addUserProfileContent:', error);
      doc.fontSize(12)
         .fillColor('#E74C3C')
         .text('Error loading user profile data', 50, yPos);
      yPos += 20;
    }

    return yPos;
  }

  async addGenericReportContent(doc, data) {
    let yPos = 180;

    doc.fontSize(14)
       .fillColor('#2C3E50')
       .text('Report Data', 50, yPos);

    yPos += 30;

    // Add data as JSON (formatted)
    doc.fontSize(10)
       .fillColor('#34495E')
       .text(JSON.stringify(data, null, 2), 50, yPos);

    return yPos;
  }

  addReportFooter(doc) {
    const pageHeight = doc.page.height;
    
    doc.fontSize(10)
       .fillColor('#95A5A6')
       .text('Forex CMS - Confidential Report', 50, pageHeight - 50)
       .text(`Page 1`, 500, pageHeight - 50);
  }

  // Exchange Rate Analysis
  async generateExchangeRateAnalysis(baseCurrency = 'USD', period = '30 days') {
    try {
      const trends = await ReportModel.getExchangeRateTrends(baseCurrency, period);
      
      // Group by currency
      const currencyData = {};
      trends.forEach(trend => {
        if (!currencyData[trend.target_currency]) {
          currencyData[trend.target_currency] = [];
        }
        currencyData[trend.target_currency].push({
          date: trend.date,
          rate: parseFloat(trend.avg_rate),
          min: parseFloat(trend.min_rate),
          max: parseFloat(trend.max_rate)
        });
      });

      return {
        baseCurrency,
        period,
        currencies: Object.keys(currencyData),
        data: currencyData,
        summary: Object.keys(currencyData).map(currency => {
          const rates = currencyData[currency];
          const latest = rates[rates.length - 1];
          const first = rates[0];
          
          return {
            currency,
            currentRate: latest ? latest.rate : 0,
            change: latest && first ? ((latest.rate - first.rate) / first.rate * 100).toFixed(2) : 0,
            trend: latest && first ? (latest.rate > first.rate ? 'up' : 'down') : 'stable'
          };
        })
      };
    } catch (error) {
      logger.error('Error generating exchange rate analysis:', error);
      throw error;
    }
  }

  // System Analytics (for Admin users)
  async generateSystemAnalytics() {
    try {
      const [overview, topUsers] = await Promise.all([
        ReportModel.getSystemOverview(),
        ReportModel.getTopUsers(10)
      ]);

      return {
        overview,
        topUsers,
        insights: {
          avgTransactionsPerUser: overview.active_users > 0 ? 
            (overview.transactions_30d / overview.active_users).toFixed(2) : 0,
          avgBalancePerUser: overview.active_users > 0 ? 
            (overview.total_balance / overview.active_users).toFixed(2) : 0,
          avgCardsPerUser: overview.active_users > 0 ? 
            (overview.active_cards / overview.active_users).toFixed(2) : 0
        }
      };
    } catch (error) {
      logger.error('Error generating system analytics:', error);
      throw error;
    }
  }

  // Cleanup old generated files
  async cleanupOldReports(maxAge = 7) {
    try {
      const files = await fs.readdir(this.generatedDir);
      const cutoffDate = Date.now() - (maxAge * 24 * 60 * 60 * 1000);

      for (const file of files) {
        const filePath = path.join(this.generatedDir, file);
        const stats = await fs.stat(filePath);
        
        if (stats.mtime.getTime() < cutoffDate) {
          await fs.unlink(filePath);
          logger.info(`Cleaned up old report: ${file}`);
        }
      }
    } catch (error) {
      logger.error('Error cleaning up old reports:', error);
    }
  }
}

module.exports = new ReportService();