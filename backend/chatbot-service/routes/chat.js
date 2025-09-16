const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const auth = require('../../shared/auth');
const ChatController = require('../controllers/ChatController');
const logger = require('../services/logger');
const database = require('../../shared/database');

const router = express.Router();

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    logger.warn('Validation failed', { errors: errors.array(), path: req.path });
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// Apply authentication middleware to all routes
router.use(auth.authenticateToken);

// Start new chat session
router.post('/session',
  [
    body('sessionName')
      .optional()
      .isLength({ min: 1, max: 255 })
      .withMessage('Session name must be between 1 and 255 characters')
  ],
  validateRequest,
  ChatController.startSession
);

// Send message
router.post('/message',
  [
    body('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID'),
    body('message')
      .isLength({ min: 1, max: 2000 })
      .withMessage('Message must be between 1 and 2000 characters')
      .trim()
  ],
  validateRequest,
  ChatController.sendMessage
);

// Get chat history
router.get('/session/:sessionId/messages',
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100')
  ],
  validateRequest,
  ChatController.getChatHistory
);

// Get user's chat sessions
router.get('/sessions',
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Limit must be between 1 and 50')
  ],
  validateRequest,
  ChatController.getUserSessions
);

// Get session details
router.get('/session/:sessionId',
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { sessionId } = req.params;
      const userId = req.user.userId;
      const pool = database.getPool();

      // Get session details
      const sessionQuery = `
        SELECT id, user_id, session_name, created_at, updated_at
        FROM chat_sessions 
        WHERE id = $1 AND user_id = $2
      `;

      const sessionResult = await pool.query(sessionQuery, [sessionId, userId]);

      if (sessionResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Session not found'
        });
      }

      res.json({
        success: true,
        data: {
          session: sessionResult.rows[0]
        }
      });
    } catch (error) {
      logger.error('Error getting session details', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get session details'
      });
    }
  }
);

// Update session name
router.put('/session/:sessionId',
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID'),
    body('sessionName')
      .isLength({ min: 1, max: 255 })
      .withMessage('Session name must be between 1 and 255 characters')
      .trim()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { sessionName } = req.body;
      const userId = req.user.userId;
      const pool = database.getPool();

      // Update session name
      const updateQuery = `
        UPDATE chat_sessions 
        SET session_name = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2 AND user_id = $3
        RETURNING *
      `;

      const result = await pool.query(updateQuery, [sessionName, sessionId, userId]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Session not found'
        });
      }

      logger.info('Session updated', { sessionId, userId, sessionName });

      res.json({
        success: true,
        message: 'Session updated successfully',
        data: {
          session: result.rows[0]
        }
      });
    } catch (error) {
      logger.error('Error updating session', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update session'
      });
    }
  }
);

// Rate message
router.post('/message/:messageId/rate',
  [
    param('messageId')
      .isUUID()
      .withMessage('Message ID must be a valid UUID'),
    body('isHelpful')
      .isBoolean()
      .withMessage('isHelpful must be a boolean value')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { messageId } = req.params;
      const { isHelpful } = req.body;
      const userId = req.user.userId;
      const pool = database.getPool();

      // Verify the message belongs to user's session
      const verifyQuery = `
        SELECT cm.id 
        FROM chat_messages cm
        JOIN chat_sessions cs ON cm.session_id = cs.id
        WHERE cm.id = $1 AND cs.user_id = $2 AND cm.sender = 'bot'
      `;

      const verifyResult = await pool.query(verifyQuery, [messageId, userId]);

      if (verifyResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Message not found or access denied'
        });
      }

      // Update message rating
      const updateQuery = `
        UPDATE chat_messages 
        SET is_helpful = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *
      `;

      const result = await pool.query(updateQuery, [isHelpful, messageId]);

      logger.info('Message rated', { messageId, isHelpful, userId });

      res.json({
        success: true,
        message: 'Thank you for your feedback!',
        data: result.rows[0]
      });
    } catch (error) {
      logger.error('Error rating message', error);
      res.status(500).json({
        success: false,
        message: 'Failed to rate message'
      });
    }
  }
);

module.exports = router;