require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const cron = require('node-cron');

// Import shared utilities
const { 
  database, 
  logger, 
  middleware 
} = require('../shared');

// Import routes
const exchangeRateRoutes = require('./routes/exchangeRates');
const currencyRoutes = require('./routes/currencies');

// Import services
const ExchangeRateService = require('./services/ExchangeRateService');

const app = express();
const PORT = process.env.PORT || 3003;
const SERVICE_NAME = 'exchange-rate-service';

// Initialize logger
const serviceLogger = logger.createLogger(SERVICE_NAME);

// Initialize database
database.initializeDatabase();

// Security middleware
app.use(middleware.helmet);
app.use(middleware.cors);
app.use('/api', middleware.apiRateLimiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use(logger.requestLogger(SERVICE_NAME));

// Health check
app.get('/health', middleware.healthCheck);

// API routes
app.use('/api/exchange-rates', exchangeRateRoutes);
app.use('/api/currencies', currencyRoutes);

// Schedule rate updates once daily at 6:00 AM
cron.schedule('0 6 * * *', async () => {
  try {
    serviceLogger.info('Starting scheduled exchange rate update');
    await ExchangeRateService.updateAllRates();
    serviceLogger.info('Scheduled exchange rate update completed');
  } catch (error) {
    serviceLogger.error('Scheduled rate update failed', { error: error.message });
  }
}, {
  timezone: process.env.TIMEZONE || 'UTC'
});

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
  serviceLogger.info(`Exchange Rate Service running on port ${PORT}`);
  
  // Initial rate fetch
  ExchangeRateService.updateAllRates().catch(error => {
    serviceLogger.error('Initial rate fetch failed', { error: error.message });
  });
});
