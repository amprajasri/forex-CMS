const { logger } = require('../../shared');
const Transaction = require('../models/Transaction');
const ForexCard = require('../models/ForexCard');

const serviceLogger = logger.createLogger('transaction-service');

class TransactionController {
  static async createTransaction(req, res) {
    try {
      const userId = req.user.id;
      const transactionData = { ...req.body, userId };

      // Validate card belongs to user
      const card = await ForexCard.findById(transactionData.cardId);
      if (!card || card.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Forex card not found'
        });
      }

      const transaction = await Transaction.create(transactionData);

      // Update card balance
      if (transactionData.transactionType === 'DEBIT' || transactionData.transactionType === 'WITHDRAWAL') {
        await ForexCard.updateBalance(
          transactionData.cardId,
          transactionData.currencyId,
          parseFloat(transactionData.amount),
          'SUBTRACT'
        );
      } else if (transactionData.transactionType === 'CREDIT' || transactionData.transactionType === 'LOAD') {
        await ForexCard.updateBalance(
          transactionData.cardId,
          transactionData.currencyId,
          parseFloat(transactionData.amount),
          'ADD'
        );
      }

      serviceLogger.info('Transaction created successfully', { 
        transactionId: transaction.id, 
        userId 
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

  static async getTransactions(req, res) {
    try {
      const userId = req.user.id;
      const filters = {
        ...req.query,
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 20
      };

      const result = await Transaction.findByUserId(userId, filters);

      res.json({
        success: true,
        data: result
      });

    } catch (error) {
      serviceLogger.error('Get transactions error', { error: error.message, userId: req.user?.id });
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

  static async getTransactionSummary(req, res) {
    try {
      const userId = req.user.id;
      const filters = req.query;

      const summary = await Transaction.getTransactionSummary(userId, filters);

      res.json({
        success: true,
        data: { summary }
      });

    } catch (error) {
      serviceLogger.error('Get transaction summary error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transaction summary',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = TransactionController;
