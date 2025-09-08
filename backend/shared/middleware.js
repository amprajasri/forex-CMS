const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');

// In-memory store for failed login attempts
const failedLoginAttempts = new Map();

// Rate limiting configuration
const createRateLimiter = (windowMs = 15 * 60 * 1000, max = 100) => {
  return rateLimit({
    windowMs, // 15 minutes by default
    max, // limit each IP to max requests per windowMs
    message: {
      success: false,
      message: 'Too many requests from this IP, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// Smart rate limiter that only counts failed login attempts
const createFailedLoginLimiter = () => {
  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    const windowMs = 15 * 60 * 1000; // 15 minutes
    const maxAttempts = 5;

    // Clean up old entries
    if (failedLoginAttempts.has(ip)) {
      const attempts = failedLoginAttempts.get(ip).filter(
        timestamp => now - timestamp < windowMs
      );
      failedLoginAttempts.set(ip, attempts);
    }

    // Check if IP is blocked
    const currentAttempts = failedLoginAttempts.get(ip) || [];
    if (currentAttempts.length >= maxAttempts) {
      return res.status(429).json({
        success: false,
        message: 'Too many failed login attempts. Please try again later.',
        retryAfter: Math.ceil((currentAttempts[0] + windowMs - now) / 1000)
      });
    }

    next();
  };
};

// Middleware to record failed login attempts
const recordFailedLogin = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  
  if (!failedLoginAttempts.has(ip)) {
    failedLoginAttempts.set(ip, []);
  }
  
  const attempts = failedLoginAttempts.get(ip);
  attempts.push(now);
  failedLoginAttempts.set(ip, attempts);
  
  next();
};

// Middleware to clear failed attempts on successful login
const clearFailedAttempts = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  failedLoginAttempts.delete(ip);
  next();
};

// Original auth rate limiter (kept for backward compatibility)
const authRateLimiter = createRateLimiter(15 * 60 * 1000, 50); // Increased for successful logins

// Standard rate limiter for API endpoints
const apiRateLimiter = createRateLimiter(15 * 60 * 1000, 100); // 100 requests per 15 minutes

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:3000', // React dev server
      'http://localhost:3001', // React production server
      'https://forex-cms.azurewebsites.net', // Production domain
      ...(process.env.CORS_ALLOWED_ORIGINS?.split(',') || [])
    ];
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true
};

// Helmet security configuration
const helmetConfig = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"]
    }
  },
  crossOriginEmbedderPolicy: false
};

// Error handling middleware
const errorHandler = (err, req, res, next) => {
  // Default error status
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(val => val.message).join(', ');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  // PostgreSQL errors
  if (err.code === '23505') {
    statusCode = 409;
    message = 'Resource already exists';
  }

  if (err.code === '23503') {
    statusCode = 400;
    message = 'Invalid reference';
  }

  // CORS errors
  if (err.message === 'Not allowed by CORS') {
    statusCode = 403;
    message = 'CORS policy violation';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

// 404 handler
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
};

// Health check endpoint
const healthCheck = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Service is healthy',
    timestamp: new Date().toISOString(),
    service: process.env.SERVICE_NAME || 'unknown'
  });
};

module.exports = {
  createRateLimiter,
  authRateLimiter,
  createFailedLoginLimiter,
  recordFailedLogin,
  clearFailedAttempts,
  apiRateLimiter,
  corsOptions,
  helmetConfig,
  errorHandler,
  notFoundHandler,
  healthCheck,
  helmet: helmet(helmetConfig),
  cors: cors(corsOptions)
};
