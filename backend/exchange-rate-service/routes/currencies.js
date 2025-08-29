const express = require('express');
const { database, logger } = require('../../shared');

const router = express.Router();
const serviceLogger = logger.createLogger('exchange-rate-service');

// GET /api/currencies - Get all currencies
router.get('/', async (req, res) => {
  try {
    const query = `
      SELECT id, code, name, symbol, is_active, created_at
      FROM currencies
      WHERE is_active = true
      ORDER BY code
    `;
    
    const result = await database.query(query);
    
    res.json({
      success: true,
      data: { currencies: result.rows }
    });
  } catch (error) {
    serviceLogger.error('Get currencies error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch currencies'
    });
  }
});

// GET /api/currencies/:id - Get currency by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT id, code, name, symbol, is_active, created_at
      FROM currencies
      WHERE id = $1 AND is_active = true
    `;
    
    const result = await database.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Currency not found'
      });
    }
    
    res.json({
      success: true,
      data: { currency: result.rows[0] }
    });
  } catch (error) {
    serviceLogger.error('Get currency by ID error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch currency'
    });
  }
});

module.exports = router;
