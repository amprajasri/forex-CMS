const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const { database, logger } = require('../shared');

// Create service logger
const serviceLogger = logger.createLogger('reconciliation-service');

const app = express();
const PORT = process.env.PORT || 3006;

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  serviceLogger.info('Incoming request', {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  next();
});

// Import routes
const reconciliationRoutes = require('./routes/reconciliation');
const enhancedReconciliationRoutes = require('./routes/enhanced-reconciliation');
const reportRoutes = require('./routes/reports');
const fileRoutes = require('./routes/files');
const verificationRoutes = require('./routes/verification');
const transactionVerificationRoutes = require('./routes/transaction-verification');

// API routes
app.use('/api/reconciliation', reconciliationRoutes);
app.use('/api/enhanced-reconciliation', enhancedReconciliationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/transaction-verification', transactionVerificationRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'reconciliation-service',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  serviceLogger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method
  });

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Initialize database connection
const initializeServices = async () => {
  try {
    database.initializeDatabase();
    serviceLogger.info('Database connected successfully');

    // Initialize EmailVerificationService
    const EmailVerificationService = require('./services/EmailVerificationService');
    EmailVerificationService.initialize();
    serviceLogger.info('Email verification service initialized');

    // Initialize TransactionVerificationService
    const TransactionVerificationService = require('./services/TransactionVerificationService');
    TransactionVerificationService.initialize();
    serviceLogger.info('Transaction verification service initialized');

    // Import and initialize reconciliation jobs
    const ReconciliationScheduler = require('./services/ReconciliationScheduler');
    ReconciliationScheduler.start();
    serviceLogger.info('Reconciliation scheduler started');

    // Initialize verification scheduler
    const VerificationScheduler = require('./services/VerificationScheduler');
    VerificationScheduler.start();
    serviceLogger.info('Verification scheduler started');

  } catch (error) {
    serviceLogger.error('Failed to initialize services', { error: error.message });
    process.exit(1);
  }
};

// Start server
app.listen(PORT, async () => {
  serviceLogger.info(`Reconciliation service running on port ${PORT}`);
  await initializeServices();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  serviceLogger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  serviceLogger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;
