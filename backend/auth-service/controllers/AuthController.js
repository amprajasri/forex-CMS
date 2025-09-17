const { auth, logger } = require('../../shared');
const User = require('../models/User');
const crypto = require('crypto');

const serviceLogger = logger.createLogger('auth-service');

class AuthController {
  // User registration
  static async register(req, res) {
    try {
      const { email, password, firstName, lastName, phone } = req.body;

      // Check if user already exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'User with this email already exists'
        });
      }

      // Hash password
      const passwordHash = await auth.hashPassword(password);

      // Generate verification token
      const verificationToken = auth.generateVerificationToken();

      // Create user with verification token
      const user = await User.create({
        email,
        passwordHash,
        firstName,
        lastName,
        phone,
        role: 'USER',
        verification_token: verificationToken,
        email_verified: false
      });

      try {
        // Send verification email
        const { sendVerificationEmail } = require('../../shared/smtpService');
        await sendVerificationEmail(user.email, verificationToken, user.firstName);
        serviceLogger.info('Verification email sent', { userId: user.id, email: user.email });
      } catch (emailError) {
        serviceLogger.error('Failed to send verification email', {
          userId: user.id,
          error: emailError.message,
          stack: emailError.stack
        });
        // Don't fail registration if email sending fails - just log the error
        serviceLogger.warn('Registration completed without email verification', { userId: user.id });
      }
      const tokenPayload = {
        id: user.id,
        email: user.email,
        role: user.role
      };

      const accessToken = auth.generateToken(tokenPayload);
      const refreshToken = auth.generateRefreshToken(tokenPayload);


      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            phone: user.phone,
            role: user.role
          },
          tokens: {
            accessToken,
            refreshToken
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Registration error', {
        error: error.message,
        stack: error.stack,
        email: req.body.email
      });
      res.status(500).json({
        success: false,
        message: 'Failed to register user',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // User login
  static async login(req, res, next) {
    try {
      const { email, password } = req.body;

      // Find user
      const user = await User.findByEmail(email);
      if (!user) {
        // Record failed login attempt
        const { recordFailedLogin } = require('../../shared/middleware');
        return recordFailedLogin(req, res, () => {
          res.status(401).json({
            success: false,
            message: 'Email is not registered. Please sign up first.'
          });
        });
      }

      // Verify password
      const isValidPassword = await auth.comparePasswords(password, user.password_hash);
      if (!isValidPassword) {
        // Record failed login attempt
        const { recordFailedLogin } = require('../../shared/middleware');
        return recordFailedLogin(req, res, () => {
          res.status(401).json({
            success: false,
            message: 'Invalid email or password'
          });
        });
      }

      // Check if email is verified
      if (!user.email_verified) {
        logger.warn(`Login attempt with unverified email: ${email}`);
        return res.status(403).json({
          success: false,
          message: 'Please verify your email address before logging in. Check your email for the verification link.',
          error: 'EMAIL_NOT_VERIFIED'
        });
      }

      // Clear failed attempts on successful login
      const { clearFailedAttempts } = require('../../shared/middleware');
      clearFailedAttempts(req, res, () => { });

      // Generate tokens
      const tokenPayload = {
        id: user.id,
        email: user.email,
        role: user.role
      };

      const accessToken = auth.generateToken(tokenPayload);
      const refreshToken = auth.generateRefreshToken(tokenPayload);

      serviceLogger.info('User logged in successfully', { userId: user.id, email: user.email });

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            phone: user.phone,
            role: user.role
          },
          tokens: {
            accessToken,
            refreshToken
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Login error', { error: error.message, stack: error.stack });
      res.status(500).json({
        success: false,
        message: 'Login failed',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
  // Refresh token
  static async refreshToken(req, res) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          message: 'Refresh token is required'
        });
      }

      const tokens = await auth.refreshToken(refreshToken);
      res.json({
        success: true,
        ...tokens
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }
  }

  // Verify token (for other services)
  static async verifyToken(req, res) {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({
          success: false,
          message: 'Token is required'
        });
      }

      const decoded = await auth.verifyToken(token);

      // Check if user still exists
      const user = await User.findById(decoded.id);
      if (!user) {
        return res.json({ 
          success: false, 
          message: 'User not found' 
        });
      }

      res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            role: user.role
          }
        }
      });
    } catch (error) {
      res.json({
        success: false,
        message: 'Invalid token'
      });
    }
  }

  // Change password
  static async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.user.id;

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Verify current password
      const passwordToCheck = user.passwordHash || user.password_hash;
      if (!passwordToCheck) {
        console.error('No password hash found in user object');
        return res.status(500).json({
          success: false,
          message: 'Internal server error: User password data is missing'
        });
      }

      const isMatch = await auth.comparePasswords(currentPassword, passwordToCheck);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }

      // Update password
      const hashedPassword = await auth.hashPassword(newPassword);
      await User.updatePassword(userId, hashedPassword);

      serviceLogger.info('Password changed successfully', { userId });

      res.json({
        success: true,
        message: 'Password changed successfully'
      });

    } catch (error) {
      serviceLogger.error('Change password error', {
        error: error.message,
        userId: req.user?.id
      });
      res.status(500).json({
        success: false,
        message: 'Failed to change password',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Request password reset email
  static async requestPasswordReset(req, res) {
    try {
      const { email } = req.body;

      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Generate reset token (valid for 1 hour)
      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetTokenExpiry = Date.now() + 3600000; // 1 hour from now

      // Update user with reset token
      await User.update(user.id, {
        reset_token: resetToken,
        reset_token_expiry: new Date(resetTokenExpiry)
      });

      // Send reset email
      const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password.html?token=${resetToken}`;
      
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4ecdc4;">Password Reset Request</h2>
          <p>Hello,</p>
          <p>You have requested to reset your password for your Forex CMS account.</p>
          <p>Please click the button below to reset your password. This link will expire in 1 hour.</p>
          <div style="margin: 25px 0; text-align: center;">
            <a href="${resetLink}" style="background-color: #4ecdc4; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a>
          </div>
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="word-break: break-all;"><a href="${resetLink}">${resetLink}</a></p>
          <p>If you didn't request this password reset, please ignore this email.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">This is an automated email from Forex CMS. Please do not reply to this email.</p>
        </div>
      `;

      await require('../../shared/smtpService').sendEmail(
        user.email,
        'Password Reset Request - Forex CMS',
        emailHtml
      );

      serviceLogger.info('Password reset email sent', { userId: user.id });

      res.json({
        success: true,
        message: 'Password reset email sent successfully'
      });

    } catch (error) {
      serviceLogger.error('Request password reset error', {
        error: error.message,
        stack: error.stack
      });
      res.status(500).json({
        success: false,
        message: 'Failed to process password reset request'
      });
    }
  }

  // Reset password with token
  static async resetPassword(req, res) {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({
          success: false,
          message: 'Token and new password are required'
        });
      }

      // Find user by reset token
      const user = await User.findByResetToken(token);

      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired token'
        });
      }

      // Check if token is expired
      if (new Date(user.reset_token_expiry) < new Date()) {
        return res.status(400).json({
          success: false,
          message: 'Password reset token has expired'
        });
      }

      // Hash the new password
      const hashedPassword = await auth.hashPassword(newPassword);

      // Update user password and clear reset token
      await User.update(user.id, {
        password_hash: hashedPassword,
        reset_token: null,
        reset_token_expiry: null
      });

      serviceLogger.info('Password reset successful', { userId: user.id });

      res.json({
        success: true,
        message: 'Password has been reset successfully'
      });

    } catch (error) {
      serviceLogger.error('Reset password error', {
        error: error.message,
        stack: error.stack
      });
      res.status(500).json({
        success: false,
        message: 'Failed to reset password'
      });
    }
  }

  // Update user profile
  static async updateProfile(req, res) {
    try {
      const userId = req.user.id;
      const { firstName, lastName, email, phone } = req.body;

      // Validate required fields
      if (!firstName && !lastName && !email && !phone) {
        return res.status(400).json({
          success: false,
          message: 'At least one field is required to update'
        });
      }

      // If email is being updated, check if it's already taken
      if (email) {
        const existingUser = await User.findByEmail(email);
        if (existingUser && existingUser.id !== userId) {
          return res.status(409).json({
            success: false,
            message: 'Email is already in use by another account'
          });
        }
      }

      // Prepare update data
      const updateData = {};
      if (firstName) updateData.first_name = firstName;
      if (lastName) updateData.last_name = lastName;
      if (email) updateData.email = email;
      if (phone) updateData.phone = phone;

      // Update user profile
      const updatedUser = await User.update(userId, updateData);

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Remove sensitive data before sending response
      const { password_hash, verification_token, reset_token, ...userProfile } = updatedUser;

      serviceLogger.info('Profile updated successfully', { 
        userId: userId,
        updatedFields: Object.keys(updateData)
      });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: userProfile
      });

    } catch (error) {
      serviceLogger.error('Update profile error', {
        userId: req.user?.id,
        error: error.message,
        stack: error.stack
      });
      res.status(500).json({
        success: false,
        message: 'Failed to update profile'
      });
    }
  }
}

module.exports = AuthController;
