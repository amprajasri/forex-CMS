/**
 * Production Error Handler and Logger
 * Comprehensive error handling and structured logging for all services
 */

const winston = require('winston');
const path = require('path');

class ProductionErrorHandler {
  constructor(serviceName) {
    this.serviceName = serviceName;
    this.logger = this.createLogger();
  }

  /**
   * Create production-ready Winston logger
   */
  createLogger() {
    const logDir = path.join(__dirname, '..', 'logs');
    
    // Create log format
    const logFormat = winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json(),
      winston.format.printf(({ timestamp, level, message, stack, service, userId, requestId, ...meta }) => {
        const logEntry = {
          timestamp,
          level,
          service: service || this.serviceName,
          message,
          ...(stack && { stack }),
          ...(userId && { userId }),
          ...(requestId && { requestId }),
          ...meta
        };
        return JSON.stringify(logEntry);
      })
    );

    // Create transports
    const transports = [
      // Error logs (only errors and above)
      new winston.transports.File({
        filename: path.join(logDir, `${this.serviceName}-error.log`),
        level: 'error',
        maxsize: 10485760, // 10MB
        maxFiles: 5,
        tailable: true
      }),
      
      // Combined logs (all levels)
      new winston.transports.File({
        filename: path.join(logDir, `${this.serviceName}-combined.log`),
        maxsize: 10485760, // 10MB
        maxFiles: 5,
        tailable: true
      }),
      
      // Console transport for development
      ...(process.env.NODE_ENV !== 'production' ? [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        })
      ] : [])
    ];

    return winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: logFormat,
      transports,
      exitOnError: false
    });
  }

  /**
   * Express error handling middleware
   */
  errorMiddleware() {
    return (err, req, res, next) => {
      // Extract error information
      const errorInfo = {
        message: err.message,
        stack: err.stack,
        status: err.status || err.statusCode || 500,
        path: req.path,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        userId: req.user?.id,
        requestId: req.requestId || req.headers['x-request-id'],
        body: this.sanitizeRequestBody(req.body),
        query: req.query,
        params: req.params
      };

      // Log the error
      this.logger.error('Request error', errorInfo);

      // Send appropriate response
      const isDevelopment = process.env.NODE_ENV !== 'production';
      const response = {
        error: 'Internal Server Error',
        message: isDevelopment ? err.message : 'Something went wrong',
        ...(isDevelopment && { stack: err.stack }),
        requestId: errorInfo.requestId,
        timestamp: new Date().toISOString()
      };

      // Don't send sensitive information in production
      if (!isDevelopment) {
        delete response.stack;
        if (errorInfo.status >= 500) {
          response.message = 'Internal Server Error';
        }
      }

      res.status(errorInfo.status).json(response);
    };
  }

  /**
   * Request logging middleware
   */
  requestMiddleware() {
    return (req, res, next) => {
      // Generate request ID if not present
      req.requestId = req.headers['x-request-id'] || 
                      req.headers['x-correlation-id'] || 
                      this.generateRequestId();

      // Set response header
      res.setHeader('X-Request-ID', req.requestId);

      const startTime = Date.now();

      // Log request
      this.logger.info('Request started', {
        method: req.method,
        path: req.path,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        userId: req.user?.id,
        requestId: req.requestId,
        query: req.query,
        body: this.sanitizeRequestBody(req.body)
      });

      // Override res.end to log response
      const originalEnd = res.end;
      res.end = function(chunk, encoding) {
        const duration = Date.now() - startTime;
        
        // Log response
        this.logger.info('Request completed', {
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          duration,
          requestId: req.requestId,
          userId: req.user?.id
        });

        originalEnd.call(this, chunk, encoding);
      }.bind(this);

      next();
    };
  }

  /**
   * Async error handler wrapper
   */
  asyncHandler(fn) {
    return (req, res, next) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }

  /**
   * Database error handler
   */
  handleDatabaseError(error, context = {}) {
    const dbError = {
      message: error.message,
      code: error.code,
      detail: error.detail,
      constraint: error.constraint,
      table: error.table,
      column: error.column,
      ...context
    };

    // Log database error
    this.logger.error('Database error', dbError);

    // Return user-friendly error
    if (error.code === '23505') { // Unique violation
      return {
        status: 409,
        message: 'Resource already exists',
        code: 'DUPLICATE_RESOURCE'
      };
    }
    
    if (error.code === '23503') { // Foreign key violation
      return {
        status: 400,
        message: 'Invalid reference',
        code: 'INVALID_REFERENCE'
      };
    }
    
    if (error.code === '23514') { // Check violation
      return {
        status: 400,
        message: 'Invalid data',
        code: 'VALIDATION_ERROR'
      };
    }

    // Generic database error
    return {
      status: 500,
      message: 'Database operation failed',
      code: 'DATABASE_ERROR'
    };
  }

  /**
   * Validation error handler
   */
  handleValidationError(errors) {
    const validationError = {
      message: 'Validation failed',
      errors: Array.isArray(errors) ? errors : [errors]
    };

    this.logger.warn('Validation error', validationError);

    return {
      status: 400,
      message: 'Validation failed',
      errors: validationError.errors,
      code: 'VALIDATION_ERROR'
    };
  }

  /**
   * Authentication error handler
   */
  handleAuthError(error) {
    this.logger.warn('Authentication error', {
      message: error.message,
      type: error.name
    });

    if (error.name === 'TokenExpiredError') {
      return {
        status: 401,
        message: 'Token expired',
        code: 'TOKEN_EXPIRED'
      };
    }

    if (error.name === 'JsonWebTokenError') {
      return {
        status: 401,
        message: 'Invalid token',
        code: 'INVALID_TOKEN'
      };
    }

    return {
      status: 401,
      message: 'Authentication failed',
      code: 'AUTH_ERROR'
    };
  }

  /**
   * Rate limit error handler
   */
  handleRateLimitError() {
    this.logger.warn('Rate limit exceeded');
    
    return {
      status: 429,
      message: 'Too many requests',
      code: 'RATE_LIMIT_EXCEEDED'
    };
  }

  /**
   * Sanitize request body for logging
   */
  sanitizeRequestBody(body) {
    if (!body || typeof body !== 'object') return body;

    const sensitiveFields = [
      'password',
      'password_hash',
      'token',
      'secret',
      'cvv',
      'pin',
      'ssn',
      'card_number'
    ];

    const sanitized = { ...body };
    
    const sanitizeObject = (obj) => {
      Object.keys(obj).forEach(key => {
        const lowerKey = key.toLowerCase();
        if (sensitiveFields.some(field => lowerKey.includes(field))) {
          obj[key] = '[REDACTED]';
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
          sanitizeObject(obj[key]);
        }
      });
    };

    sanitizeObject(sanitized);
    return sanitized;
  }

  /**
   * Generate unique request ID
   */
  generateRequestId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Health check for logging system
   */
  async healthCheck() {
    try {
      // Test logging
      this.logger.info('Health check', { service: this.serviceName });
      
      return {
        status: 'healthy',
        service: this.serviceName,
        logLevel: this.logger.level,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        service: this.serviceName
      };
    }
  }

  /**
   * Graceful shutdown handler
   */
  setupGracefulShutdown(server) {
    const shutdown = (signal) => {
      this.logger.info(`${signal} received, shutting down gracefully`, {
        service: this.serviceName
      });
      
      server.close(() => {
        this.logger.info('Server closed successfully', {
          service: this.serviceName
        });
        process.exit(0);
      });

      // Force close after 30 seconds
      setTimeout(() => {
        this.logger.error('Force closing server after 30 seconds', {
          service: this.serviceName
        });
        process.exit(1);
      }, 30000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      this.logger.error('Uncaught exception', {
        error: error.message,
        stack: error.stack,
        service: this.serviceName
      });
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      this.logger.error('Unhandled rejection', {
        reason: reason instanceof Error ? reason.message : reason,
        stack: reason instanceof Error ? reason.stack : null,
        service: this.serviceName
      });
      process.exit(1);
    });
  }
}

module.exports = ProductionErrorHandler;