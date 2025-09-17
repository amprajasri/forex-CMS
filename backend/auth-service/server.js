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
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');

const app = express();
const PORT = process.env.PORT || 3001;
const SERVICE_NAME = 'auth-service';

// Initialize logger
const serviceLogger = logger.createLogger(SERVICE_NAME);

// Initialize security
const securityConfig = new SecurityConfig({
  serviceName: SERVICE_NAME,
  corsOrigin: process.env.CORS_ORIGIN,
  rateLimitWindow: process.env.RATE_LIMIT_WINDOW,
  rateLimitMax: process.env.RATE_LIMIT_MAX || 50  // Stricter for auth service
});

// Apply security middleware
securityConfig.applySecurityMiddleware(app);

// Initialize database
database.initializeDatabase();

// Security middleware
app.use(middleware.helmet);
app.use(middleware.cors);

// Rate limiting
app.use('/api/auth/register', middleware.authRateLimiter);
// Exclude user profile endpoints from rate limiting for better UX
app.use('/api', (req, res, next) => {
  if (req.path.startsWith('/users/profile')) {
    return next();
  }
  return middleware.apiRateLimiter(req, res, next);
});

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use(logger.requestLogger(SERVICE_NAME));

// Health check
app.get('/health', middleware.healthCheck);

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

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
  serviceLogger.info(`Auth Service running on port ${PORT}`);
});
