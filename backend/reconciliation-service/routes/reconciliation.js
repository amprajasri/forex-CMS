const express = require('express');
const { body, query, param } = require('express-validator');
const ReconciliationController = require('../controllers/ReconciliationController');
const { auth } = require('../../shared');

const router = express.Router();

// Middleware to authenticate all reconciliation routes
router.use(auth.authenticateToken);

// GET /api/reconciliation/batches - Get all reconciliation batches
router.get('/batches',
  [
    query('status').optional().isIn(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']),
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 })
  ],
  ReconciliationController.getBatches
);

// POST /api/reconciliation/batches - Create a new reconciliation batch
router.post('/batches',
  [
    body('batchName').optional().isLength({ min: 1, max: 100 }),
    body('batchDate').optional().isISO8601(),
    body('toleranceAmount').optional().isFloat({ min: 0 })
  ],
  ReconciliationController.createBatch
);

// GET /api/reconciliation/batches/:id - Get specific batch details
router.get('/batches/:id',
  [
    param('id').isUUID()
  ],
  ReconciliationController.getBatchById
);

// PUT /api/reconciliation/batches/:id - Update batch
router.put('/batches/:id',
  [
    param('id').isUUID(),
    body('status').optional().isIn(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']),
    body('notes').optional().isLength({ max: 500 })
  ],
  ReconciliationController.updateBatch
);

// DELETE /api/reconciliation/batches/:id - Delete batch
router.delete('/batches/:id',
  [
    param('id').isUUID()
  ],
  ReconciliationController.deleteBatch
);

// POST /api/reconciliation/batches/:id/process - Process reconciliation for a batch
router.post('/batches/:id/process',
  [
    param('id').isUUID(),
    body('externalData').isArray(),
    body('options.dateFrom').optional().isISO8601(),
    body('options.dateTo').optional().isISO8601(),
    body('options.currency').optional().isLength({ min: 3, max: 3 }),
    body('options.toleranceAmount').optional().isFloat({ min: 0 })
  ],
  ReconciliationController.processReconciliation
);

// GET /api/reconciliation/batches/:id/records - Get reconciliation records for a batch
router.get('/batches/:id/records',
  [
    param('id').isUUID(),
    query('status').optional().isIn(['MATCHED', 'UNMATCHED', 'DISCREPANCY']),
    query('discrepancyType').optional().isIn(['AMOUNT_HIGHER', 'AMOUNT_LOWER', 'MISSING_INTERNAL', 'MISSING_EXTERNAL']),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 })
  ],
  ReconciliationController.getBatchRecords
);

// GET /api/reconciliation/records - Get all reconciliation records
router.get('/records',
  [
    query('status').optional().isIn(['MATCHED', 'UNMATCHED', 'DISCREPANCY']),
    query('currency').optional().isLength({ min: 3, max: 3 }),
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('minAmount').optional().isFloat({ min: 0 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 })
  ],
  ReconciliationController.getRecords
);

// GET /api/reconciliation/records/:id - Get specific record details
router.get('/records/:id',
  [
    param('id').isUUID()
  ],
  ReconciliationController.getRecordById
);

// PUT /api/reconciliation/records/:id - Update reconciliation record
router.put('/records/:id',
  [
    param('id').isUUID(),
    body('status').optional().isIn(['MATCHED', 'UNMATCHED', 'DISCREPANCY', 'RESOLVED']),
    body('notes').optional().isLength({ max: 500 })
  ],
  ReconciliationController.updateRecord
);

// POST /api/reconciliation/records/:id/resolve - Resolve discrepancy
router.post('/records/:id/resolve',
  [
    param('id').isUUID(),
    body('resolution.status').isIn(['RESOLVED', 'ACCEPTED', 'REJECTED']),
    body('notes').optional().isLength({ max: 500 })
  ],
  ReconciliationController.resolveDiscrepancy
);

// GET /api/reconciliation/unmatched - Get unmatched transactions
router.get('/unmatched',
  [
    query('currency').optional().isLength({ min: 3, max: 3 }),
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('minAmount').optional().isFloat({ min: 0 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  ReconciliationController.getUnmatchedRecords
);

// POST /api/reconciliation/auto-reconcile - Start auto reconciliation
router.post('/auto-reconcile',
  [
    body('dateFrom').optional().isISO8601(),
    body('dateTo').optional().isISO8601(),
    body('currency').optional().isLength({ min: 3, max: 3 })
  ],
  ReconciliationController.autoReconcile
);

// GET /api/reconciliation/statistics - Get reconciliation statistics
router.get('/statistics',
  [
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601()
  ],
  ReconciliationController.getStatistics
);

// GET /api/reconciliation/unrenconciled-transactions - Get unreconciled transactions
router.get('/unreconciled-transactions',
  [
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
    query('currency').optional().isLength({ min: 3, max: 3 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  ReconciliationController.getUnreconciledTransactions
);

module.exports = router;
