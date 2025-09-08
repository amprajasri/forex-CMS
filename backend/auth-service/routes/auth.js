const express = require('express');
const { validation, middleware } = require('../../shared');
const AuthController = require('../controllers/AuthController');

const router = express.Router();

// Create smart rate limiter instance
const failedLoginLimiter = middleware.createFailedLoginLimiter();

// POST /api/auth/register
router.post('/register', 
  validation.validateRequest(validation.userRegistrationSchema),
  AuthController.register
);

// POST /api/auth/login
router.post('/login',
  failedLoginLimiter, // Check for too many failed attempts
  validation.validateRequest(validation.userLoginSchema),
  AuthController.login
);

// POST /api/auth/refresh-token
router.post('/refresh-token', AuthController.refreshToken);

// POST /api/auth/verify-token (for other services)
router.post('/verify-token', AuthController.verifyToken);

// POST /api/auth/change-password (requires authentication)
const { auth } = require('../../shared');
router.post('/change-password',
  auth.authenticateToken,
  validation.validateRequest(validation.changePasswordSchema),
  AuthController.changePassword
);

module.exports = router;
