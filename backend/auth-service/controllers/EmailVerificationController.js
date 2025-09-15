const User = require('../models/User');
const { sendVerificationEmail } = require('../../shared/smtpService');
const { generateVerificationToken } = require('../../shared/auth');
const { createLogger } = require('../../shared/logger');
const logger = createLogger('email-verification');

class EmailVerificationController {
  // Send verification email
  static async sendVerificationEmail(req, res) {
    try {
      const { email } = req.body;

      // Find user
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Check if already verified
      if (user.email_verified) {
        return res.status(400).json({
          success: false,
          message: 'Email already verified'
        });
      }

      // Generate and save new verification token
      const verificationToken = generateVerificationToken();
      await User.updateVerificationStatus(user.id, {
        verification_token: verificationToken
      });

      // Send verification email
      await sendVerificationEmail(user.email, verificationToken, user.first_name);

      logger.info('Verification email sent', { userId: user.id, email: user.email });

      res.json({
        success: true,
        message: 'Verification email sent successfully'
      });

    } catch (error) {
      logger.error('Send verification email error', {
        error: error.message,
        stack: error.stack
      });
      res.status(500).json({
        success: false,
        message: 'Failed to send verification email',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Verify email with token
  static async verifyEmail(req, res) {
    try {
      const { token } = req.params;

      // Find user by verification token
      const user = await User.findByVerificationToken(token);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired verification link'
        });
      }

      // Mark email as verified and clear token
      await User.updateVerificationStatus(user.id, {
        email_verified: true,
        verification_token: null
      });

      logger.info('Email verified', { userId: user.id, email: user.email });

      // Redirect to standalone email verified page or return success response
      if (req.accepts('html')) {
        return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/email-verified.html`);
      }

      res.json({
        success: true,
        message: 'Email verified successfully'
      });

    } catch (error) {
      logger.error('Email verification error', {
        error: error.message,
        stack: error.stack
      });
      res.status(500).json({
        success: false,
        message: 'Email verification failed',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Check email verification status
  static async checkVerificationStatus(req, res) {
    try {
      const { email } = req.params;

      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: {
          email: user.email,
          email_verified: user.email_verified || false
        }
      });

    } catch (error) {
      logger.error('Check verification status error', {
        error: error.message,
        stack: error.stack
      });
      res.status(500).json({
        success: false,
        message: 'Failed to check verification status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = EmailVerificationController;
