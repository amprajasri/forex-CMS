const { auth, logger } = require('../../shared');
const User = require('../models/User');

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

      // Create user
      const user = await User.create({
        email,
        passwordHash,
        firstName,
        lastName,
        phone,
        role: 'USER'
      });

      // Generate tokens
      const tokenPayload = {
        id: user.id,
        email: user.email,
        role: user.role
      };

      const accessToken = auth.generateToken(tokenPayload);
      const refreshToken = auth.generateRefreshToken(tokenPayload);

      serviceLogger.info('User registered successfully', { userId: user.id, email: user.email });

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
      serviceLogger.error('Registration error', { error: error.message, stack: error.stack });
      res.status(500).json({
        success: false,
        message: 'Registration failed',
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
            message: 'Invalid email or password'
          });
        });
      }

      // Verify password
      const isValidPassword = await auth.comparePassword(password, user.password_hash);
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
        return res.status(401).json({
          success: false,
          message: 'Refresh token required'
        });
      }

      // Verify refresh token
      const decoded = auth.verifyToken(refreshToken);

      // Find user to ensure they still exist and are active
      const user = await User.findById(decoded.id);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid refresh token'
        });
      }

      // Generate new tokens
      const tokenPayload = {
        id: user.id,
        email: user.email,
        role: user.role
      };

      const accessToken = auth.generateToken(tokenPayload);
      const newRefreshToken = auth.generateRefreshToken(tokenPayload);

      res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: {
          tokens: {
            accessToken,
            refreshToken: newRefreshToken
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Refresh token error', { error: error.message });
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
          message: 'Token required'
        });
      }

      const decoded = auth.verifyToken(token);

      // Find user to ensure they still exist and are active
      const user = await User.findById(decoded.id);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid token - user not found'
        });
      }

      res.json({
        success: true,
        message: 'Token is valid',
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            role: user.role
          }
        }
      });

    } catch (error) {
      res.status(401).json({
        success: false,
        message: error.message
      });
    }
  }

  // Change password
  static async changePassword(req, res) {
    try {
      console.log('Raw request body:', req.body);
      console.log('Request user:', req.user);
      
      const { currentPassword, newPassword } = req.body;
      const userId = req.user.id;

      console.log('Change password debug:', {
        hasCurrentPassword: !!currentPassword,
        hasNewPassword: !!newPassword,
        currentPasswordType: typeof currentPassword,
        currentPasswordValue: currentPassword,
        userId,
        userEmail: req.user.email
      });

      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required'
        });
      }

      if (!newPassword) {
        return res.status(400).json({
          success: false,
          message: 'New password is required'
        });
      }

      // Get user with password hash
      const user = await User.findByEmail(req.user.email);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      console.log('User lookup debug:', {
        userFound: !!user,
        hasPasswordHash: !!user.password_hash,
        passwordHashType: typeof user.password_hash
      });

      // Verify current password
      if (!currentPassword || typeof currentPassword !== 'string') {
        console.error('Invalid currentPassword:', { currentPassword, type: typeof currentPassword });
        return res.status(400).json({
          success: false,
          message: 'Invalid current password format'
        });
      }

      if (!user.password_hash || typeof user.password_hash !== 'string') {
        console.error('Invalid password_hash from DB:', { password_hash: user.password_hash, type: typeof user.password_hash });
        return res.status(500).json({
          success: false,
          message: 'Database password hash error'
        });
      }

      const isValidPassword = await auth.comparePassword(currentPassword, user.password_hash);
      if (!isValidPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }

      // Hash new password
      const newPasswordHash = await auth.hashPassword(newPassword);

      // Update password
      await User.updatePassword(userId, newPasswordHash);

      serviceLogger.info('Password changed successfully', { userId });

      res.json({
        success: true,
        message: 'Password changed successfully'
      });

    } catch (error) {
      serviceLogger.error('Change password error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to change password',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = AuthController;
