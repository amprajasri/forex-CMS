const puppeteer = require('puppeteer');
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

  // PDF Report Generation using Puppeteer
  async generatePDFReport(userId, reportType, data, options = {}) {
    try {
      // Ensure directories exist
      await this.ensureDirectories();

      const fileName = `${reportType}-report-${userId}-${Date.now()}.pdf`;
      const filePath = path.join(this.generatedDir, fileName);

      // Generate HTML content
      const htmlContent = this.generateReportHTML(reportType, data, options);

      // Launch Puppeteer and generate PDF
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();

      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

      await page.pdf({
        path: filePath,
        format: 'A4',
        margin: {
          top: '1cm',
          right: '1cm',
          bottom: '1cm',
          left: '1cm'
        },
        printBackground: true
      });

      await browser.close();

      logger.info(`PDF report generated: ${fileName}`);
      return { fileName, filePath };

    } catch (error) {
      logger.error('Error generating PDF report:', error);
      throw error;
    }
  }

  // Generate HTML content for reports
  generateReportHTML(reportType, data, options = {}) {
    const reportTitle = this.getReportTitle(reportType);
    const timestamp = moment().format('MMMM DD, YYYY [at] HH:mm');
    const dateRange = options.startDate && options.endDate ?
      `Period: ${moment(options.startDate).format('MMM DD, YYYY')} - ${moment(options.endDate).format('MMM DD, YYYY')}` : '';

    let content = '';

    // Add content based on report type
    switch (reportType) {
      case 'weekly':
        content = this.generateWeeklyReportHTML(data);
        break;
      case 'monthly':
        content = this.generateMonthlyReportHTML(data);
        break;
      case 'user-profile':
        content = this.generateUserProfileReportHTML(data);
        break;
      default:
        content = this.generateGenericReportHTML(data);
    }

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${reportTitle}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            color: #2C3E50;
            background-color: #ffffff;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #ECF0F1;
            padding-bottom: 20px;
          }
          .header h1 {
            color: #2C3E50;
            font-size: 32px;
            margin: 0;
          }
          .header h2 {
            color: #7F8C8D;
            font-size: 20px;
            font-weight: normal;
            margin: 10px 0;
          }
          .header .meta {
            color: #95A5A6;
            font-size: 14px;
            margin-top: 10px;
          }
          .section {
            margin-bottom: 30px;
          }
          .section h3 {
            color: #2C3E50;
            font-size: 18px;
            border-bottom: 1px solid #ECF0F1;
            padding-bottom: 5px;
          }
          .data-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #F8F9FA;
          }
          .data-row:last-child {
            border-bottom: none;
          }
          .label {
            font-weight: bold;
            color: #34495E;
            min-width: 150px;
          }
          .value {
            color: #2C3E50;
            text-align: right;
            flex: 1;
          }
          .footer {
            position: absolute;
            bottom: 20px;
            left: 20px;
            right: 20px;
            font-size: 10px;
            color: #95A5A6;
            text-align: center;
          }
          pre {
            background-color: #F8F9FA;
            padding: 15px;
            border-radius: 5px;
            overflow-x: auto;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Forex CMS Report</h1>
          <h2>${reportTitle}</h2>
          ${dateRange ? `<div class="meta">${dateRange}</div>` : ''}
          <div class="meta">Generated on: ${timestamp}</div>
        </div>

        ${content}

        <div class="footer">
          Forex CMS - Confidential Report | Page 1
        </div>
      </body>
      </html>
    `;
  }

  generateWeeklyReportHTML(data) {
    const summary = data?.data || data || {};
    const items = [
      { label: 'Total Transactions', value: summary.total_transactions || 0 },
      { label: 'Total Deposits', value: `$${parseFloat(summary.total_deposits || 0).toFixed(2)}` },
      { label: 'Total Withdrawals', value: `$${parseFloat(summary.total_withdrawals || 0).toFixed(2)}` },
      { label: 'Total Exchanges', value: `$${parseFloat(summary.total_exchanges || 0).toFixed(2)}` },
      { label: 'Total Transfers', value: summary.total_transfers || 0 }
    ];

    return `
      <div class="section">
        <h3>Weekly Summary</h3>
        ${items.map(item => `
          <div class="data-row">
            <span class="label">${item.label}:</span>
            <span class="value">${item.value}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  generateMonthlyReportHTML(data) {
    const summary = data?.data || data || {};
    let html = `
      <div class="section">
        <h3>Monthly Summary</h3>
        <div class="data-row">
          <span class="label">Total Transactions:</span>
          <span class="value">${summary.total_transactions || 0}</span>
        </div>
        <div class="data-row">
          <span class="label">Total Deposits:</span>
          <span class="value">$${parseFloat(summary.total_deposits || 0).toFixed(2)}</span>
        </div>
        <div class="data-row">
          <span class="label">Total Withdrawals:</span>
          <span class="value">$${parseFloat(summary.total_withdrawals || 0).toFixed(2)}</span>
        </div>
        <div class="data-row">
          <span class="label">Total Exchanges:</span>
          <span class="value">$${parseFloat(summary.total_exchanges || 0).toFixed(2)}</span>
        </div>
        <div class="data-row">
          <span class="label">Total Transfers:</span>
          <span class="value">${summary.total_transfers || 0}</span>
        </div>
      </div>
    `;

    if (summary.currency_breakdown && summary.currency_breakdown.length > 0) {
      html += `
        <div class="section">
          <h3>Currency Balances</h3>
          ${summary.currency_breakdown.map(curr => `
            <div class="data-row">
              <span class="label">${curr.currency}:</span>
              <span class="value">${parseFloat(curr.balance || 0).toFixed(2)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    return html;
  }

  generateUserProfileReportHTML(data) {
    const profile = data?.data || data || {};
    const items = [
      { label: 'Name', value: `${profile.first_name || 'N/A'} ${profile.last_name || ''}` },
      { label: 'Email', value: profile.email || 'N/A' },
      { label: 'Member Since', value: profile.member_since ? moment(profile.member_since).format('MMMM DD, YYYY') : 'N/A' },
      { label: 'Total Cards', value: profile.total_cards || 0 },
      { label: 'Currencies Used', value: profile.currencies_used || 0 },
      { label: 'Total Balance', value: `$${parseFloat(profile.total_balance || 0).toFixed(2)}` },
      { label: 'Total Transactions', value: profile.total_transactions || 0 },
      { label: 'Last Transaction', value: profile.last_transaction_date ? moment(profile.last_transaction_date).format('MMMM DD, YYYY') : 'None' }
    ];

    return `
      <div class="section">
        <h3>Profile Information</h3>
        ${items.map(item => `
          <div class="data-row">
            <span class="label">${item.label}:</span>
            <span class="value">${item.value}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  generateGenericReportHTML(data) {
    return `
      <div class="section">
        <h3>Report Data</h3>
        <pre>${JSON.stringify(data, null, 2)}</pre>
      </div>
    `;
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

  // PDF Report Generation - Simplified Text-based approach
  async generatePDFReport(userId, type, options = {}) {
    try {
      await this.ensureDirectories();
      
      const timestamp = Date.now();
      const filename = `${type}-report-${userId}-${timestamp}.txt`;
      const filePath = path.join(this.generatedDir, filename);
      
      let reportData;
      let content = '';
      
      switch (type) {
        case 'weekly':
          reportData = await ReportModel.getWeeklyReport(userId, options.period || '7 days');
          content = this.formatWeeklyReport(reportData, userId);
          break;
          
        case 'monthly':
          // If year and month are provided, use them; otherwise use current month
          const year = options.year || new Date().getFullYear();
          const month = options.month || (new Date().getMonth() + 1);
          reportData = await ReportModel.getMonthlyReport(userId, year, month);
          content = this.formatMonthlyReport(reportData, userId);
          break;
          
        case 'comprehensive':
          reportData = await ReportModel.getCustomReport(userId, options.period || '365 days');
          content = this.formatComprehensiveReport(reportData, userId);
          break;
          
        case 'user-profile':
          reportData = await ReportModel.getUserProfileData(userId, options.period || '30 days');
          content = this.formatProfileReport(reportData, userId);
          break;
          
        default:
          throw new Error(`Unsupported report type: ${type}`);
      }
      
      await fsPromises.writeFile(filePath, content, 'utf8');
      
      return {
        success: true,
        filePath: filePath,
        filename: filename,
        type: 'text/plain'
      };
      
    } catch (error) {
      logger.error('Error generating PDF report:', error);
      throw error;
    }
  }

  formatWeeklyReport(data, userId) {
    const { trends = [], currencies = [], spending = [], period, generated_at } = data;
    const periodStr = typeof period === 'string' ? period : '7 days';
    
    return `
WEEKLY FOREX TRADING REPORT
==========================
User ID: ${userId}
Period: ${periodStr}
Generated: ${moment(generated_at).format('YYYY-MM-DD HH:mm:ss')}

TRANSACTION TRENDS
-----------------
${trends.length > 0 ? trends.map(t => `${t.date}: ${t.total_transactions || 0} transactions, $${t.total_amount || 0}`).join('\n') : 'No transaction data available'}

CURRENCY DISTRIBUTION
--------------------
${currencies.length > 0 ? currencies.map(c => `${c.currency || c.currency_code}: $${c.total_balance || 0} (${c.transaction_count || 0} transactions)`).join('\n') : 'No currency data available'}

TOP SPENDING CATEGORIES
----------------------
${spending.length > 0 ? spending.slice(0, 5).map(s => `${s.category}: $${s.total_amount || 0} (${s.transaction_count || 0} transactions)`).join('\n') : 'No spending data available'}

Report generated by Forex CMS - ${moment().format('YYYY-MM-DD HH:mm:ss')}
    `.trim();
  }

  formatMonthlyReport(data, userId) {
    const { trends = [], currencies = [], spending = [], period, generated_at } = data;
    const periodStr = typeof period === 'string' ? period : '30 days';
    
    return `
MONTHLY FOREX TRADING REPORT
============================
User ID: ${userId}
Period: ${periodStr}
Generated: ${moment(generated_at).format('YYYY-MM-DD HH:mm:ss')}

MONTHLY TRANSACTION SUMMARY
--------------------------
${trends.length > 0 ? trends.map(t => `${t.date}: ${t.total_transactions || 0} transactions, $${t.total_amount || 0}`).join('\n') : 'No transaction data available'}

CURRENCY BREAKDOWN
-----------------
${currencies.length > 0 ? currencies.map(c => `${c.currency || c.currency_code}: $${c.total_balance || 0} (${c.transaction_count || 0} transactions)`).join('\n') : 'No currency data available'}

SPENDING ANALYSIS
----------------
${spending.length > 0 ? spending.map(s => `${s.category}: $${s.total_amount || 0} (${s.transaction_count || 0} transactions, avg: $${s.avg_amount || 0})`).join('\n') : 'No spending data available'}

Report generated by Forex CMS - ${moment().format('YYYY-MM-DD HH:mm:ss')}
    `.trim();
  }

  formatComprehensiveReport(data, userId) {
    const { trends = [], currencies = [], spending = [], period, generated_at } = data;
    const periodStr = typeof period === 'string' ? period : '365 days';
    
    return `
COMPREHENSIVE FOREX TRADING REPORT
==================================
User ID: ${userId}
Period: ${periodStr}
Generated: ${moment(generated_at).format('YYYY-MM-DD HH:mm:ss')}

ANNUAL OVERVIEW
--------------
Total Transactions: ${trends.reduce((sum, t) => sum + (t.total_transactions || 0), 0)}
Total Volume: $${trends.reduce((sum, t) => sum + (t.total_amount || 0), 0)}

DETAILED TRANSACTION TRENDS
--------------------------
${trends.length > 0 ? trends.map(t => `${t.date}: ${t.total_transactions || 0} transactions, $${t.total_amount || 0}`).join('\n') : 'No transaction data available'}

COMPLETE CURRENCY ANALYSIS
-------------------------
${currencies.length > 0 ? currencies.map(c => `${c.currency || c.currency_code}: $${c.total_balance || 0} (${c.transaction_count || 0} transactions)`).join('\n') : 'No currency data available'}

COMPREHENSIVE SPENDING BREAKDOWN
-------------------------------
${spending.length > 0 ? spending.map(s => `${s.category}: $${s.total_amount || 0} (${s.transaction_count || 0} transactions, avg: $${s.avg_amount || 0}, max: $${s.max_amount || 0})`).join('\n') : 'No spending data available'}

Report generated by Forex CMS - ${moment().format('YYYY-MM-DD HH:mm:ss')}
    `.trim();
  }

  formatProfileReport(data, userId) {
    const { user, cards, transaction_summary, recent_transactions, period, generated_at } = data;
    
    return `
USER PROFILE REPORT
==================
Generated: ${moment(generated_at).format('YYYY-MM-DD HH:mm:ss')}

USER INFORMATION
---------------
Name: ${user.first_name} ${user.last_name}
Email: ${user.email}
Phone: ${user.phone || 'Not provided'}
Member Since: ${moment(user.created_at).format('YYYY-MM-DD')}
Status: ${user.status}

REGISTERED CARDS
---------------
${cards.length > 0 ? cards.map(c => `${c.card_type}: **** **** **** ${c.card_number.slice(-4)} (${c.bank_name}) - ${c.status}`).join('\n') : 'No cards registered'}

TRANSACTION SUMMARY (${period})
-----------------------------
Total Transactions: ${transaction_summary.total_transactions || 0}
Deposits: ${transaction_summary.deposits_count || 0} ($${transaction_summary.total_deposits || 0})
Withdrawals: ${transaction_summary.withdrawals_count || 0} ($${transaction_summary.total_withdrawals || 0})
Transfers: ${transaction_summary.transfers_count || 0} ($${transaction_summary.total_transfers || 0})

RECENT TRANSACTIONS
------------------
${recent_transactions.length > 0 ? recent_transactions.map(t => `${moment(t.created_at).format('YYYY-MM-DD')}: ${t.type} $${t.amount} - ${t.merchant_name || 'N/A'}`).join('\n') : 'No recent transactions'}

Report generated by Forex CMS - ${moment().format('YYYY-MM-DD HH:mm:ss')}
    `.trim();
  }

  generateWeeklyTemplate(data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Weekly Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .summary { margin-bottom: 20px; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .table th { background-color: #f4f4f4; }
          .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Weekly Transaction Report</h1>
          <p>Period: Last 7 Days</p>
          <p>Generated: ${new Date().toLocaleDateString()}</p>
        </div>
        
        <div class="summary">
          <h2>Summary</h2>
          <p><strong>Total Transactions:</strong> ${data.summary?.total_transactions || 0}</p>
          <p><strong>Total Deposits:</strong> $${(data.summary?.total_deposits || 0).toFixed(2)}</p>
          <p><strong>Total Withdrawals:</strong> $${(data.summary?.total_withdrawals || 0).toFixed(2)}</p>
        </div>
        
        <div class="footer">
          <p>Forex CMS - Weekly Report</p>
        </div>
      </body>
      </html>
    `;
  }

  generateMonthlyTemplate(data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Monthly Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .summary { margin-bottom: 20px; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .table th { background-color: #f4f4f4; }
          .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Monthly Transaction Report</h1>
          <p>Period: Last 30 Days</p>
          <p>Generated: ${new Date().toLocaleDateString()}</p>
        </div>
        
        <div class="summary">
          <h2>Summary</h2>
          <p><strong>Total Transactions:</strong> ${data.summary?.total_transactions || 0}</p>
          <p><strong>Total Deposits:</strong> $${(data.summary?.total_deposits || 0).toFixed(2)}</p>
          <p><strong>Total Withdrawals:</strong> $${(data.summary?.total_withdrawals || 0).toFixed(2)}</p>
        </div>
        
        <div class="footer">
          <p>Forex CMS - Monthly Report</p>
        </div>
      </body>
      </html>
    `;
  }

  generateComprehensiveTemplate(data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Comprehensive Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .summary { margin-bottom: 20px; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .table th { background-color: #f4f4f4; }
          .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Comprehensive Transaction Report</h1>
          <p>Period: Full Year Analysis</p>
          <p>Generated: ${new Date().toLocaleDateString()}</p>
        </div>
        
        <div class="summary">
          <h2>Summary</h2>
          <p><strong>Total Transactions:</strong> ${data.summary?.total_transactions || 0}</p>
          <p><strong>Total Deposits:</strong> $${(data.summary?.total_deposits || 0).toFixed(2)}</p>
          <p><strong>Total Withdrawals:</strong> $${(data.summary?.total_withdrawals || 0).toFixed(2)}</p>
        </div>
        
        <div class="footer">
          <p>Forex CMS - Comprehensive Report</p>
        </div>
      </body>
      </html>
    `;
  }

  generateProfileTemplate(data) {
    const user = data.user || {};
    const summary = data.transaction_summary || {};
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Profile Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .section { margin-bottom: 30px; }
          .user-info { background-color: #f8f9fa; padding: 15px; border-radius: 5px; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .table th { background-color: #f4f4f4; }
          .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>User Profile Report</h1>
          <p>Generated: ${new Date().toLocaleDateString()}</p>
        </div>
        
        <div class="section user-info">
          <h2>User Information</h2>
          <p><strong>Name:</strong> ${user.first_name || ''} ${user.last_name || ''}</p>
          <p><strong>Email:</strong> ${user.email || ''}</p>
          <p><strong>Phone:</strong> ${user.phone || 'Not provided'}</p>
          <p><strong>Account Created:</strong> ${user.created_at ? new Date(user.created_at).toLocaleDateString() : ''}</p>
          <p><strong>Status:</strong> ${user.status || 'Active'}</p>
        </div>
        
        <div class="section">
          <h2>Transaction Summary (${data.period})</h2>
          <p><strong>Total Transactions:</strong> ${summary.total_transactions || 0}</p>
          <p><strong>Deposits:</strong> ${summary.deposits_count || 0} (Total: $${(summary.total_deposits || 0).toFixed(2)})</p>
          <p><strong>Withdrawals:</strong> ${summary.withdrawals_count || 0} (Total: $${(summary.total_withdrawals || 0).toFixed(2)})</p>
          <p><strong>Transfers:</strong> ${summary.transfers_count || 0} (Total: $${(summary.total_transfers || 0).toFixed(2)})</p>
        </div>
        
        <div class="section">
          <h2>Cards (${data.cards?.length || 0})</h2>
          ${data.cards?.length > 0 ? `
            <table class="table">
              <thead>
                <tr>
                  <th>Card Number</th>
                  <th>Type</th>
                  <th>Bank</th>
                  <th>Currency</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${data.cards.map(card => `
                  <tr>
                    <td>****${card.card_number?.slice(-4) || ''}</td>
                    <td>${card.card_type || ''}</td>
                    <td>${card.bank_name || ''}</td>
                    <td>${card.currency_code || ''}</td>
                    <td>${card.status || ''}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<p>No cards registered</p>'}
        </div>
        
        <div class="footer">
          <p>Forex CMS - Profile Report</p>
        </div>
      </body>
      </html>
    `;
  }

  formatProfileReport(data, userId) {
    const { user, cards, transaction_summary, recent_transactions, period, generated_at } = data;
    
    return `
USER PROFILE REPORT
==================
Generated: ${moment(generated_at).format('YYYY-MM-DD HH:mm:ss')}

USER INFORMATION
---------------
Name: ${user.first_name} ${user.last_name}
Email: ${user.email}
Phone: ${user.phone || 'Not provided'}
Member Since: ${moment(user.created_at).format('YYYY-MM-DD')}
Account ID: ${user.id}

REGISTERED CARDS
---------------
${cards.length > 0 ? cards.map(c => `${c.card_type}: **** **** **** ${c.card_number.slice(-4)} (${c.bank_name}) - ${c.status}`).join('\n') : 'No cards registered'}

TRANSACTION SUMMARY (${period})
-----------------------------
Total Transactions: ${transaction_summary.total_transactions || 0}
Deposits: ${transaction_summary.deposits_count || 0} ($${transaction_summary.total_deposits || 0})
Withdrawals: ${transaction_summary.withdrawals_count || 0} ($${transaction_summary.total_withdrawals || 0})
Transfers: ${transaction_summary.transfers_count || 0} ($${transaction_summary.total_transfers || 0})

RECENT TRANSACTIONS
------------------
${recent_transactions.length > 0 ? recent_transactions.map(t => `${moment(t.created_at).format('YYYY-MM-DD')}: ${t.type} $${t.amount} - ${t.merchant_name || 'N/A'}`).join('\n') : 'No recent transactions'}

Report generated by Forex CMS - ${moment().format('YYYY-MM-DD HH:mm:ss')}
    `.trim();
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

  formatProfileReport(data, userId) {
    const { user, cards, transaction_summary, recent_transactions, period, generated_at } = data;
    
    return `
USER PROFILE REPORT
==================
Generated: ${moment(generated_at).format('YYYY-MM-DD HH:mm:ss')}

USER INFORMATION
---------------
Name: ${user.first_name} ${user.last_name}
Email: ${user.email}
Phone: ${user.phone || 'Not provided'}
Member Since: ${moment(user.created_at).format('YYYY-MM-DD')}
Account ID: ${user.id}

REGISTERED CARDS
---------------
${cards.length > 0 ? cards.map(c => `${c.card_type}: **** **** **** ${c.card_number.slice(-4)} (${c.bank_name || 'N/A'}) - ${c.is_active ? 'Active' : 'Inactive'} - Expires: ${moment(c.expiry_date).format('MM/YY')}`).join('\n') : 'No cards registered'}

TRANSACTION SUMMARY (${period})
-----------------------------
Total Transactions: ${transaction_summary.total_transactions || 0}
Deposits: ${transaction_summary.deposits_count || 0} ($${transaction_summary.total_deposits || 0})
Withdrawals: ${transaction_summary.withdrawals_count || 0} ($${transaction_summary.total_withdrawals || 0})
Transfers: ${transaction_summary.transfers_count || 0} ($${transaction_summary.total_transfers || 0})

RECENT TRANSACTIONS
------------------
${recent_transactions.length > 0 ? recent_transactions.map(t => `${moment(t.created_at).format('YYYY-MM-DD')}: ${t.type} $${t.amount} - ${t.merchant_name || 'N/A'}`).join('\n') : 'No recent transactions'}

Report generated by Forex CMS - ${moment().format('YYYY-MM-DD HH:mm:ss')}
    `.trim();
  }
}

module.exports = new ReportService();
