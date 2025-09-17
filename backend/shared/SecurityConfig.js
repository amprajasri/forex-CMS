const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const xss = require('xss-clean');
const hpp = require('hpp');
const compression = require('compression');
const slowDown = require('express-slow-down');

/**
 * Production Security Middleware
 * Comprehensive security configuration for all services
 */

class SecurityConfig {
  constructor(options = {}) {
    this.options = {
      serviceName: options.serviceName || 'forex-cms-service',
      corsOrigin: options.corsOrigin || process.env.CORS_ORIGIN,
      rateLimitWindow: parseInt(options.rateLimitWindow || process.env.RATE_LIMIT_WINDOW || '15'),
      rateLimitMax: parseInt(options.rateLimitMax || process.env.RATE_LIMIT_MAX || '100'),
      enableSlowDown: options.enableSlowDown !== false,
      enableCompression: options.enableCompression !== false,
      trustProxy: options.trustProxy !== false,
      ...options
    };
  }

  /**
   * Apply all security middleware to Express app
   */
  applySecurityMiddleware(app) {
    // Trust proxy for rate limiting behind reverse proxy
    if (this.options.trustProxy) {
      app.set('trust proxy', 1);
    }

    // Helmet for security headers
    app.use(this.getHelmetConfig());

    // CORS configuration
    app.use(this.getCorsConfig());

    // Rate limiting
    app.use(this.getRateLimitConfig());

    // Slow down repeated requests
    if (this.options.enableSlowDown) {
      app.use(this.getSlowDownConfig());
    }

    // XSS protection
    app.use(xss());

    // HTTP Parameter Pollution protection
    app.use(hpp());

    // Compression
    if (this.options.enableCompression) {
      app.use(compression());
    }

    // Body size limiting
    app.use(this.getBodyLimitConfig());

    return app;
  }

  /**
   * Helmet security headers configuration
   */
  getHelmetConfig() {
    return helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https:"],
          scriptSrc: ["'self'", "https:"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'", "https:"],
          fontSrc: ["'self'", "https:"],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false, // Needed for some APIs
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
      },
      noSniff: true,
      xssFilter: true,
      referrerPolicy: { policy: "strict-origin-when-cross-origin" }
    });
  }

  /**
   * CORS configuration
   */
  getCorsConfig() {
    return cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, etc.)
        if (!origin) return callback(null, true);
        
        const allowedOrigins = this.options.corsOrigin ? 
          this.options.corsOrigin.split(',').map(o => o.trim()) : 
          ['http://localhost:3000'];
        
        if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'Accept',
        'Origin'
      ],
      exposedHeaders: ['X-Total-Count', 'X-Rate-Limit-Remaining'],
      maxAge: 86400 // 24 hours
    });
  }

  /**
   * Rate limiting configuration
   */
  getRateLimitConfig() {
    return rateLimit({
      windowMs: this.options.rateLimitWindow * 60 * 1000, // Convert to milliseconds
      max: this.options.rateLimitMax,
      message: {
        error: 'Too many requests',
        message: `Rate limit exceeded. Try again in ${this.options.rateLimitWindow} minutes.`,
        retryAfter: this.options.rateLimitWindow * 60
      },
      standardHeaders: true,
      legacyHeaders: false,
      // Skip rate limiting for health checks
      skip: (req) => {
        return req.path === '/health' || req.path === '/status';
      },
      // Custom handler for rate limit exceeded
      handler: (req, res) => {
        res.status(429).json({
          error: 'Rate limit exceeded',
          message: `Too many requests from ${req.ip}. Try again later.`,
          retryAfter: this.options.rateLimitWindow * 60
        });
      }
    });
  }

  /**
   * Slow down configuration for progressive delays
   */
  getSlowDownConfig() {
    return slowDown({
      windowMs: 15 * 60 * 1000, // 15 minutes
      delayAfter: 50, // Allow 50 requests per window without delay
      delayMs: () => 500, // Add 500ms delay per request after delayAfter
      maxDelayMs: 20000, // Maximum delay of 20 seconds
      skipFailedRequests: true,
      skipSuccessfulRequests: false,
      validate: { delayMs: false } // Disable deprecation warning
    });
  }

  /**
   * Body size limiting configuration
   */
  getBodyLimitConfig() {
    return (req, res, next) => {
      // Different limits for different endpoints
      const limits = {
        '/upload': '10mb',
        '/import': '5mb',
        default: '1mb'
      };
      
      const limit = limits[req.path] || limits.default;
      req.body_limit = limit;
      next();
    };
  }

  /**
   * Create service-specific rate limiters
   */
  createServiceLimiters() {
    const limiters = {};
    
    // Auth service - stricter limits for sensitive operations
    limiters.auth = {
      login: rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 5, // 5 login attempts per 15 minutes
        message: { error: 'Too many login attempts' },
        skipSuccessfulRequests: true
      }),
      
      register: rateLimit({
        windowMs: 60 * 60 * 1000,
        max: 3, // 3 registrations per hour
        message: { error: 'Too many registration attempts' }
      }),
      
      forgotPassword: rateLimit({
        windowMs: 60 * 60 * 1000,
        max: 3, // 3 password reset requests per hour
        message: { error: 'Too many password reset attempts' }
      })
    };
    
    // Transaction service - moderate limits
    limiters.transaction = {
      create: rateLimit({
        windowMs: 60 * 1000,
        max: 10, // 10 transactions per minute
        message: { error: 'Transaction rate limit exceeded' }
      }),
      
      bulk: rateLimit({
        windowMs: 5 * 60 * 1000,
        max: 2, // 2 bulk operations per 5 minutes
        message: { error: 'Bulk operation rate limit exceeded' }
      })
    };
    
    // Report service - generous limits for viewing
    limiters.report = {
      generate: rateLimit({
        windowMs: 60 * 1000,
        max: 20, // 20 report generations per minute
        message: { error: 'Report generation rate limit exceeded' }
      })
    };
    
    return limiters;
  }

  /**
   * Input validation middleware
   */
  createValidationMiddleware() {
    return {
      // Sanitize user input
      sanitizeInput: (req, res, next) => {
        const sanitizeValue = (value) => {
          if (typeof value === 'string') {
            // Remove potentially dangerous characters
            return value
              .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
              .replace(/javascript:/gi, '')
              .replace(/on\w+\s*=/gi, '')
              .trim();
          }
          return value;
        };
        
        // Recursively sanitize request body
        const sanitizeObject = (obj) => {
          if (obj && typeof obj === 'object') {
            for (const key in obj) {
              if (obj.hasOwnProperty(key)) {
                if (typeof obj[key] === 'object') {
                  sanitizeObject(obj[key]);
                } else {
                  obj[key] = sanitizeValue(obj[key]);
                }
              }
            }
          }
        };
        
        if (req.body) {
          sanitizeObject(req.body);
        }
        
        next();
      },
      
      // Validate content type
      validateContentType: (req, res, next) => {
        if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
          const contentType = req.get('Content-Type');
          if (!contentType || !contentType.includes('application/json')) {
            return res.status(400).json({
              error: 'Invalid content type',
              message: 'Content-Type must be application/json'
            });
          }
        }
        next();
      },
      
      // Validate request size
      validateRequestSize: (req, res, next) => {
        const contentLength = parseInt(req.get('Content-Length') || '0');
        const maxSize = 10 * 1024 * 1024; // 10MB
        
        if (contentLength > maxSize) {
          return res.status(413).json({
            error: 'Request too large',
            message: 'Request size exceeds maximum allowed limit'
          });
        }
        next();
      }
    };
  }

  /**
   * Security monitoring middleware
   */
  createSecurityMonitoring() {
    const suspiciousPatterns = [
      /union.*select/i,
      /script.*src/i,
      /javascript:/i,
      /<script/i,
      /exec\(/i,
      /eval\(/i,
      /__proto__/i,
      /constructor.*prototype/i
    ];
    
    return (req, res, next) => {
      const requestData = JSON.stringify({
        url: req.url,
        body: req.body,
        query: req.query,
        headers: req.headers
      });
      
      // Check for suspicious patterns
      const suspicious = suspiciousPatterns.some(pattern => 
        pattern.test(requestData)
      );
      
      if (suspicious) {
        // Log security incident
        console.warn('🚨 Security Alert:', {
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          url: req.url,
          method: req.method,
          timestamp: new Date().toISOString()
        });
        
        // You could add more sophisticated logging here
        // or integrate with security monitoring services
      }
      
      next();
    };
  }
}

module.exports = SecurityConfig;