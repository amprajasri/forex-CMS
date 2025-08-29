const express = require('express');
const multer = require('multer');
const { body, param } = require('express-validator');
const FileController = require('../controllers/FileController');
const { auth } = require('../../shared');

const router = express.Router();

// Middleware to authenticate all file routes
router.use(auth.authenticateToken);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || './uploads');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '.' + file.originalname.split('.').pop());
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  },
  fileFilter: (req, file, cb) => {
    // Accept CSV, Excel, and text files
    const allowedMimes = [
      'text/csv',
      'application/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain'
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV, Excel, and text files are allowed.'), false);
    }
  }
});

// POST /api/files/upload-external-data - Upload external reconciliation data
router.post('/upload-external-data',
  upload.single('file'),
  [
    body('batchId').optional().isUUID(),
    body('dataFormat').optional().isIn(['csv', 'excel', 'txt']),
    body('delimiter').optional().isLength({ min: 1, max: 1 }),
    body('hasHeader').optional().isBoolean(),
    body('columnMapping').optional().isObject()
  ],
  FileController.uploadExternalData
);

// POST /api/files/parse-external-data - Parse uploaded external data
router.post('/parse-external-data',
  [
    body('fileId').isUUID(),
    body('columnMapping').isObject(),
    body('options.hasHeader').optional().isBoolean(),
    body('options.delimiter').optional().isLength({ min: 1, max: 1 }),
    body('options.dateFormat').optional().isString()
  ],
  FileController.parseExternalData
);

// GET /api/files/download-template - Download reconciliation template
router.get('/download-template',
  FileController.downloadTemplate
);

// GET /api/files/export-batch/:batchId - Export batch data
router.get('/export-batch/:batchId',
  [
    param('batchId').isUUID(),
    body('format').optional().isIn(['csv', 'excel', 'pdf'])
  ],
  FileController.exportBatchData
);

// GET /api/files/export-discrepancies - Export discrepancy data
router.get('/export-discrepancies',
  [
    body('dateFrom').optional().isISO8601(),
    body('dateTo').optional().isISO8601(),
    body('currency').optional().isLength({ min: 3, max: 3 }),
    body('format').optional().isIn(['csv', 'excel'])
  ],
  FileController.exportDiscrepancies
);

// GET /api/files/uploads - Get upload history
router.get('/uploads',
  FileController.getUploadHistory
);

// DELETE /api/files/uploads/:id - Delete uploaded file
router.delete('/uploads/:id',
  [
    param('id').isUUID()
  ],
  FileController.deleteUploadedFile
);

module.exports = router;
