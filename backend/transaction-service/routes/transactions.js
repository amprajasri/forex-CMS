const express = require('express');
const { validation } = require('../../shared');
const TransactionController = require('../controllers/TransactionController');

const router = express.Router();

// GET /api/transactions - Get all transactions for user
router.get('/', TransactionController.getTransactions);

// GET /api/transactions/summary - Get transaction summary
router.get('/summary', TransactionController.getTransactionSummary);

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

module.exports = router;
