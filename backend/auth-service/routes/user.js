const express = require('express');
const { auth, validation } = require('../../shared');
const UserController = require('../controllers/UserController');

const router = express.Router();

// All user routes require authentication
router.use(auth.authenticateToken);

// GET /api/users/profile - Get current user profile
router.get('/profile', UserController.getProfile);

// PUT /api/users/profile - Update current user profile
router.put('/profile',
  validation.validateRequest(validation.userProfileUpdateSchema),
  UserController.updateProfile
);

// DELETE /api/users/account - Deactivate current user account
router.delete('/account', UserController.deactivateAccount);

// Admin only routes
router.use(auth.authorize(['ADMIN']));

// GET /api/users - Get all users (Admin only)
router.get('/', UserController.getAllUsers);

// GET /api/users/:userId - Get user by ID (Admin only)
router.get('/:userId', UserController.getUserById);

// DELETE /api/users/:userId - Deactivate user by ID (Admin only)
router.delete('/:userId', UserController.deactivateUserById);

module.exports = router;
