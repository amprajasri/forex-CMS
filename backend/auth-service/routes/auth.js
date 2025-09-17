const express = require('express');
const { validation, middleware } = require('../../shared');
const AuthController = require('../controllers/AuthController');
const EmailVerificationController = require('../controllers/EmailVerificationController');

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

// Email Verification Routes
router.post('/send-verification-email', EmailVerificationController.sendVerificationEmail);
router.get('/verify-email/:token', EmailVerificationController.verifyEmail);
router.get('/check-email-verified/:email', EmailVerificationController.checkVerificationStatus);

// Password Reset Routes
router.post('/request-password-reset', AuthController.requestPasswordReset);
router.post('/reset-password', AuthController.resetPassword);

// POST /api/auth/change-password (requires authentication)
const { auth } = require('../../shared');
router.post('/change-password',
  auth.authenticateToken,
  validation.validateRequest(validation.changePasswordSchema),
  AuthController.changePassword
);

// PUT /api/auth/profile (requires authentication)
router.put('/profile',
  auth.authenticateToken,
  validation.validateRequest(validation.userProfileUpdateSchema),
  AuthController.updateProfile
);

module.exports = router;
