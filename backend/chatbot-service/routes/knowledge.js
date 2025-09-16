const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const auth = require('../../shared/auth');
const KnowledgeService = require('../services/KnowledgeService');
const logger = require('../services/logger');
const database = require('../../shared/database');

const router = express.Router();

// Initialize pool and knowledge service
const pool = database.getDatabase();
const knowledgeService = new KnowledgeService(pool);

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

// Admin authentication middleware (only for admin routes)
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required'
    });
  }
  next();
};

// Public routes (with authentication)
router.use(auth.verifyToken);

// Search knowledge base (for testing/admin purposes)
router.post('/search',
  [
    body('query')
      .isLength({ min: 1, max: 500 })
      .withMessage('Query must be between 1 and 500 characters')
      .trim()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { query } = req.body;
      
      const result = await knowledgeService.findBestMatch(query);
      
      res.json({
        success: true,
        data: result,
        query: query
      });
    } catch (error) {
      logger.error('Error searching knowledge base', error);
      res.status(500).json({
        success: false,
        message: 'Failed to search knowledge base'
      });
    }
  }
);

// Get knowledge base categories
router.get('/categories', async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT category, COUNT(*) as count
      FROM knowledge_base 
      WHERE is_active = true
      GROUP BY category
      ORDER BY category
    `;
    
    const result = await pool.query(query);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error getting categories', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get categories'
    });
  }
});

// Admin routes
router.use(requireAdmin);

// Get all knowledge base entries
router.get('/',
  [
    query('category').optional().trim(),
    query('active').optional().isBoolean(),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 })
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { category, active, limit = 50, offset = 0 } = req.query;
      
      let whereClause = [];
      let values = [];
      let paramIndex = 1;

      if (category) {
        whereClause.push(`category = $${paramIndex}`);
        values.push(category);
        paramIndex++;
      }

      if (active !== undefined) {
        whereClause.push(`is_active = $${paramIndex}`);
        values.push(active === 'true');
        paramIndex++;
      }

      const whereString = whereClause.length > 0 ? `WHERE ${whereClause.join(' AND ')}` : '';

      const query = `
        SELECT *
        FROM knowledge_base 
        ${whereString}
        ORDER BY priority DESC, category, created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      values.push(limit, offset);

      const result = await pool.query(query, values);
      
      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM knowledge_base 
        ${whereString}
      `;
      
      const countResult = await pool.query(countQuery, values.slice(0, -2));
      
      res.json({
        success: true,
        data: result.rows,
        total: parseInt(countResult.rows[0].total),
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    } catch (error) {
      logger.error('Error getting knowledge base entries', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get knowledge base entries'
      });
    }
  }
);

// Add new knowledge base entry
router.post('/',
  [
    body('category')
      .isLength({ min: 1, max: 100 })
      .withMessage('Category must be between 1 and 100 characters')
      .trim(),
    body('question')
      .isLength({ min: 1, max: 1000 })
      .withMessage('Question must be between 1 and 1000 characters')
      .trim(),
    body('answer')
      .isLength({ min: 1, max: 5000 })
      .withMessage('Answer must be between 1 and 5000 characters')
      .trim(),
    body('keywords')
      .optional()
      .isArray()
      .withMessage('Keywords must be an array'),
    body('keywords.*')
      .optional()
      .isLength({ min: 1, max: 50 })
      .withMessage('Each keyword must be between 1 and 50 characters'),
    body('priority')
      .optional()
      .isInt({ min: 1, max: 10 })
      .withMessage('Priority must be between 1 and 10')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { category, question, answer, keywords = [], priority = 1 } = req.body;
      
      const result = await knowledgeService.addKnowledgeEntry(
        category, 
        question, 
        answer, 
        keywords, 
        priority
      );
      
      logger.info('Knowledge base entry created', { 
        id: result.id, 
        category, 
        adminId: req.user.userId 
      });
      
      res.status(201).json({
        success: true,
        message: 'Knowledge base entry created successfully',
        data: result
      });
    } catch (error) {
      logger.error('Error creating knowledge base entry', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create knowledge base entry'
      });
    }
  }
);

// Update knowledge base entry
router.put('/:id',
  [
    param('id').isUUID().withMessage('ID must be a valid UUID'),
    body('category')
      .optional()
      .isLength({ min: 1, max: 100 })
      .withMessage('Category must be between 1 and 100 characters')
      .trim(),
    body('question')
      .optional()
      .isLength({ min: 1, max: 1000 })
      .withMessage('Question must be between 1 and 1000 characters')
      .trim(),
    body('answer')
      .optional()
      .isLength({ min: 1, max: 5000 })
      .withMessage('Answer must be between 1 and 5000 characters')
      .trim(),
    body('keywords')
      .optional()
      .isArray()
      .withMessage('Keywords must be an array'),
    body('priority')
      .optional()
      .isInt({ min: 1, max: 10 })
      .withMessage('Priority must be between 1 and 10'),
    body('is_active')
      .optional()
      .isBoolean()
      .withMessage('is_active must be a boolean')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const result = await knowledgeService.updateKnowledgeEntry(id, updates);
      
      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Knowledge base entry not found'
        });
      }
      
      logger.info('Knowledge base entry updated', { 
        id, 
        adminId: req.user.userId 
      });
      
      res.json({
        success: true,
        message: 'Knowledge base entry updated successfully',
        data: result
      });
    } catch (error) {
      logger.error('Error updating knowledge base entry', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update knowledge base entry'
      });
    }
  }
);

// Delete (deactivate) knowledge base entry
router.delete('/:id',
  [
    param('id').isUUID().withMessage('ID must be a valid UUID')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { id } = req.params;
      
      const result = await knowledgeService.deleteKnowledgeEntry(id);
      
      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Knowledge base entry not found'
        });
      }
      
      logger.info('Knowledge base entry deleted', { 
        id, 
        adminId: req.user.userId 
      });
      
      res.json({
        success: true,
        message: 'Knowledge base entry deleted successfully'
      });
    } catch (error) {
      logger.error('Error deleting knowledge base entry', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete knowledge base entry'
      });
    }
  }
);

// Get knowledge base analytics
router.get('/analytics', async (req, res) => {
  try {
    const analytics = await knowledgeService.getAnalytics();
    
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    logger.error('Error getting knowledge base analytics', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get analytics'
    });
  }
});

// Bulk import knowledge base entries
router.post('/bulk-import',
  [
    body('entries')
      .isArray({ min: 1 })
      .withMessage('Entries must be a non-empty array'),
    body('entries.*.category')
      .isLength({ min: 1, max: 100 })
      .withMessage('Category must be between 1 and 100 characters'),
    body('entries.*.question')
      .isLength({ min: 1, max: 1000 })
      .withMessage('Question must be between 1 and 1000 characters'),
    body('entries.*.answer')
      .isLength({ min: 1, max: 5000 })
      .withMessage('Answer must be between 1 and 5000 characters')
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { entries } = req.body;
      const results = [];
      const errors = [];

      for (let i = 0; i < entries.length; i++) {
        try {
          const entry = entries[i];
          const result = await knowledgeService.addKnowledgeEntry(
            entry.category,
            entry.question,
            entry.answer,
            entry.keywords || [],
            entry.priority || 1
          );
          results.push(result);
        } catch (error) {
          errors.push({
            index: i,
            entry: entries[i],
            error: error.message
          });
        }
      }

      logger.info('Bulk import completed', { 
        total: entries.length,
        successful: results.length,
        failed: errors.length,
        adminId: req.user.userId 
      });

      res.json({
        success: true,
        message: `Imported ${results.length} of ${entries.length} entries`,
        data: {
          successful: results,
          failed: errors
        }
      });
    } catch (error) {
      logger.error('Error in bulk import', error);
      res.status(500).json({
        success: false,
        message: 'Failed to import entries'
      });
    }
  }
);

module.exports = router;