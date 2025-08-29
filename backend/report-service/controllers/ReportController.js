const fs = require('fs').promises;
const path = require('path');
const PDFDocument = require('pdfkit');
const axios = require('axios');
const { database, logger } = require('../../shared');

// Create service logger
const serviceLogger = logger.createLogger('report-service');

class ReportController {
  // Generate transaction report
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

  // Download report (placeholder for future implementation)
  static async downloadReport(req, res) {
    try {
      const { reportId } = req.params;
      
      // This would typically fetch a previously generated report from storage
      res.status(501).json({ error: 'Report download not implemented yet' });
    } catch (error) {
      serviceLogger.error('Error downloading report:', error);
      res.status(500).json({ error: 'Failed to download report' });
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
