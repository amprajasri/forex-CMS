require('dotenv').config();
const express = require('express');
const axios = require('axios');

// Import shared utilities
const { 
  database, 
  logger, 
  middleware 
} = require('../shared');

// Import routes
const transactionRoutes = require('./routes/transactions');
const cardRoutes = require('./routes/cards');
const balanceRoutes = require('./routes/balances');

// Import services
const AuthService = require('./services/AuthService');

const app = express();
const PORT = process.env.PORT || 3002;
const SERVICE_NAME = 'transaction-service';

// Initialize logger
const serviceLogger = logger.createLogger(SERVICE_NAME);

// Initialize database
database.initializeDatabase();

// Security middleware
app.use(middleware.helmet);
app.use(middleware.cors);

// Rate limiting
app.use('/api', middleware.apiRateLimiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use(logger.requestLogger(SERVICE_NAME));

// Auth middleware for all protected routes
const authenticateRequest = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    // Verify token with auth service
    const user = await AuthService.verifyToken(token);
    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: error.message
    });
  }
};

// Health check
app.get('/health', middleware.healthCheck);

// API routes
app.use('/api/transactions', authenticateRequest, transactionRoutes);
app.use('/api/cards', authenticateRequest, cardRoutes);
app.use('/api/balances', authenticateRequest, balanceRoutes);

// Error handling
app.use(logger.errorLogger(SERVICE_NAME));
app.use(middleware.errorHandler);
app.use(middleware.notFoundHandler);

// Graceful shutdown
process.on('SIGTERM', async () => {
  serviceLogger.info('SIGTERM received, shutting down gracefully');
  await database.closeDatabase();
  process.exit(0);
});

process.on('SIGINT', async () => {
  serviceLogger.info('SIGINT received, shutting down gracefully');
  await database.closeDatabase();
  process.exit(0);
});

app.listen(PORT, () => {
  serviceLogger.info(`Transaction Service running on port ${PORT}`);
});
