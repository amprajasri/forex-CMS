const { logger } = require('../../shared');
const Transaction = require('../models/Transaction');
const ForexCard = require('../models/ForexCard');

const serviceLogger = logger.createLogger('transaction-service');

class TransactionController {
  static async createTransaction(req, res) {
    try {
      const userId = req.user.id;
      const { 
        cardId, 
        transactionType, 
        amount, 
        currencyId, 
        merchantName, 
        description 
      } = req.body;

      // Validate required fields
      if (!cardId || !transactionType || !amount || !currencyId) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: cardId, transactionType, amount, currencyId'
        });
      }

      // Validate card belongs to user
      const card = await ForexCard.findById(cardId);
      if (!card || card.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Card not found or does not belong to user'
        });
      }

      // Create transaction
      const transactionData = {
        accountId: cardId, // account_id in the transactions table points to card
        type: transactionType,
        amount: parseFloat(amount),
        currencyId,
        merchantName,
        description,
        referenceNumber: `TXN-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`
      };

      const transaction = await Transaction.create(transactionData);

      // Update card balance using the existing card instance
      // Determine operation based on transaction type
      const operation = ['DEPOSIT'].includes(transactionType) ? 'ADD' : 'SUBTRACT';
      await card.updateBalance(currencyId, parseFloat(amount), operation);

      serviceLogger.info('Transaction created successfully', { 
        transactionId: transaction.id, 
        userId,
        cardId,
        transactionType,
        amount
      });

      res.status(201).json({
        success: true,
        message: 'Transaction created successfully',
        data: { transaction }
      });

    } catch (error) {
      serviceLogger.error('Create transaction error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to create transaction',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getTransactionsByCard(req, res) {
    try {
      const userId = req.user.id;
      const { cardId } = req.params;
      
      // Validate card belongs to user
      const card = await ForexCard.findById(cardId);
      if (!card || card.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Card not found or does not belong to user'
        });
      }

      const filters = {
        ...req.query,
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 20
      };

      const result = await Transaction.findByCardId(cardId, filters);

      res.json({
        success: true,
        data: result
      });

    } catch (error) {
      serviceLogger.error('Get transactions by card error', { 
        error: error.message, 
        userId: req.user?.id,
        cardId: req.params?.cardId 
      });
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transactions',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getTransactionById(req, res) {
    try {
      const { transactionId } = req.params;
      const userId = req.user.id;

      const transaction = await Transaction.findById(transactionId);

      if (!transaction || transaction.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found'
        });
      }

      res.json({
        success: true,
        data: { transaction }
      });

    } catch (error) {
      serviceLogger.error('Get transaction by ID error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transaction',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async updateTransaction(req, res) {
    try {
      const { transactionId } = req.params;
      const userId = req.user.id;
      const updateData = req.body;

      const transaction = await Transaction.findById(transactionId);

      if (!transaction || transaction.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found'
        });
      }

      const updatedTransaction = await Transaction.update(transactionId, updateData);

      serviceLogger.info('Transaction updated successfully', { 
        transactionId, 
        userId 
      });

      res.json({
        success: true,
        message: 'Transaction updated successfully',
        data: { transaction: updatedTransaction }
      });

    } catch (error) {
      serviceLogger.error('Update transaction error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to update transaction',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async deleteTransaction(req, res) {
    try {
      const { transactionId } = req.params;
      const userId = req.user.id;

      const transaction = await Transaction.findById(transactionId);

      if (!transaction || transaction.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found'
        });
      }

      await Transaction.delete(transactionId);

      serviceLogger.info('Transaction deleted successfully', { 
        transactionId, 
        userId 
      });

      res.json({
        success: true,
        message: 'Transaction deleted successfully'
      });

    } catch (error) {
      serviceLogger.error('Delete transaction error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to delete transaction',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getUserTransactions(req, res) {
    try {
      const userId = req.user.id;
      
      const filters = {
        ...req.query,
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 20
      };

      const result = await Transaction.findByUserId(userId, filters);

      serviceLogger.info('User transactions fetched successfully', { 
        userId,
        transactionCount: result.transactions.length,
        page: filters.page,
        limit: filters.limit
      });

      res.json({
        success: true,
        data: result
      });

    } catch (error) {
      serviceLogger.error('Get user transactions error', { 
        error: error.message, 
        userId: req.user?.id
      });
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user transactions',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async exportUserTransactions(req, res) {
    try {
      const userId = req.user.id;
      
      // For export, we want all transactions without pagination
      const filters = {
        ...req.query,
        page: 1,
        limit: 10000 // Large limit to get all transactions
      };

      const result = await Transaction.findByUserId(userId, filters);
      const transactions = result.transactions;

      // Create CSV content
      const csvHeaders = [
        'Date',
        'Card Number',
        'Bank',
        'Type',
        'Amount',
        'Currency',
        'Merchant',
        'Description',
        'Status',
        'Reference Number'
      ].join(',');

      const csvRows = transactions.map(transaction => [
        new Date(transaction.created_at).toLocaleDateString(),
        `****${transaction.card_number?.slice(-4) || '****'}`,
        transaction.bank_name || 'N/A',
        transaction.type,
        transaction.amount,
        transaction.currency_code || 'USD',
        transaction.merchant_name || 'N/A',
        `"${(transaction.description || '').replace(/"/g, '""')}"`, // Escape quotes in CSV
        transaction.status,
        transaction.reference_number || 'N/A'
      ].join(','));

      const csvContent = [csvHeaders, ...csvRows].join('\n');

      // Set response headers for CSV download
      const filename = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-cache');

      serviceLogger.info('User transactions exported successfully', { 
        userId,
        transactionCount: transactions.length
      });

      res.send(csvContent);

    } catch (error) {
      serviceLogger.error('Export user transactions error', { 
        error: error.message, 
        userId: req.user?.id
      });
      res.status(500).json({
        success: false,
        message: 'Failed to export transactions',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getTransactionSummary(req, res) {
    try {
      const userId = req.user.id;
      const { cardId } = req.params;
      const filters = req.query;

      // Validate card belongs to user
      const card = await ForexCard.findById(cardId);
      if (!card || card.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Card not found or does not belong to user'
        });
      }

      const summary = await Transaction.getTransactionSummary(cardId, filters);

      res.json({
        success: true,
        data: { summary }
      });

    } catch (error) {
      serviceLogger.error('Get transaction summary error', { 
        error: error.message, 
        userId: req.user?.id,
        cardId: req.params?.cardId 
      });
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transaction summary',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = TransactionController;
