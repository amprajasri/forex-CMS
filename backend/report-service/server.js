require('dotenv').config();
const express = require('express');
const path = require('path');

// Import shared utilities
const { 
  database, 
  logger, 
  middleware 
} = require('../shared');

// Import security configuration
const SecurityConfig = require('../shared/SecurityConfig');

// Import routes
const reportRoutes = require('./routes/reports');

// Import services
const EmailSchedulerService = require('./services/EmailSchedulerService');

const app = express();
const PORT = process.env.PORT || 3007;
const SERVICE_NAME = 'report-service';

// Initialize logger
const serviceLogger = logger.createLogger(SERVICE_NAME);

// Initialize security
const securityConfig = new SecurityConfig({
  serviceName: SERVICE_NAME,
  corsOrigin: process.env.CORS_ORIGIN,
  rateLimitWindow: process.env.RATE_LIMIT_WINDOW,
  rateLimitMax: process.env.RATE_LIMIT_MAX
});

// Apply security middleware
securityConfig.applySecurityMiddleware(app);

// Initialize database
database.initializeDatabase();

// Initialize email scheduler (this will start the cron jobs)
serviceLogger.info('Email scheduler initialized');

// Security middleware
app.use(middleware.helmet);
app.use(middleware.cors);
// Removed rate limiter for report service to allow more requests

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve generated reports
app.use('/generated', express.static(path.join(__dirname, 'generated')));

// Logging middleware
app.use(logger.requestLogger(SERVICE_NAME));

// Health check
app.get('/health', middleware.healthCheck);

// API routes
app.use('/api/reports', reportRoutes);

// Error handling
app.use(logger.errorLogger(SERVICE_NAME));
app.use(middleware.errorHandler);
app.use(middleware.notFoundHandler);

// Graceful shutdown
process.on('SIGTERM', async () => {
  serviceLogger.info('SIGTERM received, shutting down gracefully');
  EmailSchedulerService.stopAllJobs();
  await database.closeDatabase();
  process.exit(0);
});

process.on('SIGINT', async () => {
  serviceLogger.info('SIGINT received, shutting down gracefully');
  EmailSchedulerService.stopAllJobs();
  await database.closeDatabase();
  process.exit(0);
});

app.listen(PORT, () => {
  serviceLogger.info(`Report Service running on port ${PORT}`);
});
