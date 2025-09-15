const { auth, logger } = require('../../shared');
const User = require('../models/User');

const serviceLogger = logger.createLogger('auth-service');

class UserController {
  // Get current user profile
  static async getProfile(req, res) {
    try {
      const user = await User.findById(req.user.id);

      if (!user) {
        return res.status(404).json({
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
            firstName: user.first_name,
            lastName: user.last_name,
            phone: user.phone,
            role: user.role,
            email_verified: user.email_verified || false,
            createdAt: user.created_at,
            updatedAt: user.updated_at
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Get profile error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to get user profile',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Update user profile
  static async updateProfile(req, res) {
    try {
      const { firstName, lastName, phone } = req.body;
      const userId = req.user.id;

      const updatedUser = await User.update(userId, {
        firstName,
        lastName,
        phone
      });

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      serviceLogger.info('Profile updated successfully', { userId });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          user: {
            id: updatedUser.id,
            email: updatedUser.email,
            firstName: updatedUser.first_name,
            lastName: updatedUser.last_name,
            phone: updatedUser.phone,
            role: updatedUser.role,
            updatedAt: updatedUser.updated_at
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Update profile error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get all users (Admin only)
  static async getAllUsers(req, res) {
    try {
      const { page = 1, limit = 10, role } = req.query;

      const result = await User.getAllUsers(
        parseInt(page),
        parseInt(limit),
        role
      );

      res.json({
        success: true,
        data: result
      });

    } catch (error) {
      serviceLogger.error('Get all users error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to get users',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get user by ID (Admin only)
  static async getUserById(req, res) {
    try {
      const { userId } = req.params;

      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({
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
            firstName: user.first_name,
            lastName: user.last_name,
            phone: user.phone,
            role: user.role,
            isActive: user.is_active,
            createdAt: user.created_at,
            updatedAt: user.updated_at
          }
        }
      });

    } catch (error) {
      serviceLogger.error('Get user by ID error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to get user',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Deactivate user account
  static async deactivateAccount(req, res) {
    try {
      const userId = req.user.id;

      const deactivatedUser = await User.deactivate(userId);

      if (!deactivatedUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      serviceLogger.info('Account deactivated successfully', { userId });

      res.json({
        success: true,
        message: 'Account deactivated successfully'
      });

    } catch (error) {
      serviceLogger.error('Deactivate account error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to deactivate account',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Deactivate user by ID (Admin only)
  static async deactivateUserById(req, res) {
    try {
      const { userId } = req.params;

      const deactivatedUser = await User.deactivate(userId);

      if (!deactivatedUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      serviceLogger.info('User deactivated by admin', {
        targetUserId: userId,
        adminId: req.user.id
      });

      res.json({
        success: true,
        message: 'User deactivated successfully'
      });

    } catch (error) {
      serviceLogger.error('Admin deactivate user error', {
        error: error.message,
        targetUserId: req.params.userId,
        adminId: req.user?.id
      });
      res.status(500).json({
        success: false,
        message: 'Failed to deactivate user',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = UserController;
