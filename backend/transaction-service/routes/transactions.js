const express = require('express');
const { validation } = require('../../shared');
const TransactionController = require('../controllers/TransactionController');

const router = express.Router();

// User-specific routes (must come before parameterized routes)
// GET /api/transactions/user - Get all transactions for authenticated user across all cards
router.get('/user', TransactionController.getUserTransactions);

// GET /api/transactions/user/export - Export user transactions to CSV
router.get('/user/export', TransactionController.exportUserTransactions);

// GET /api/transactions/:transactionId - Get specific transaction
router.get('/:transactionId', TransactionController.getTransactionById);

// POST /api/transactions - Create new transaction
router.post('/',
  validation.validateRequest(validation.transactionSchema),
  TransactionController.createTransaction
);

// PUT /api/transactions/:transactionId - Update transaction
router.put('/:transactionId', TransactionController.updateTransaction);

// DELETE /api/transactions/:transactionId - Delete transaction
router.delete('/:transactionId', TransactionController.deleteTransaction);

// Card-specific routes
// GET /api/transactions/card/:cardId - Get all transactions for specific card
router.get('/card/:cardId', TransactionController.getTransactionsByCard);

// GET /api/transactions/card/:cardId/summary - Get transaction summary for specific card
router.get('/card/:cardId/summary', TransactionController.getTransactionSummary);

module.exports = router;
