const express = require('express');
const { logger } = require('../../shared');
const ForexCard = require('../models/ForexCard');

const router = express.Router();
const serviceLogger = logger.createLogger('transaction-service');

// GET /api/balances - Get all balances for user
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const cards = await ForexCard.findByUserId(userId);
    
    let allBalances = [];
    for (const card of cards) {
      const balances = await ForexCard.getCardBalances(card.id);
      allBalances = [...allBalances, ...balances.map(b => ({ ...b, card_number: card.card_number }))];
    }

    res.json({
      success: true,
      data: { balances: allBalances }
    });

  } catch (error) {
    serviceLogger.error('Get all balances error', { error: error.message, userId: req.user?.id });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch balances'
    });
  }
});

// GET /api/balances/card/:cardId - Get balances for specific card
router.get('/card/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const userId = req.user.id;

    const card = await ForexCard.findById(cardId);
    if (!card || card.user_id !== userId) {
      return res.status(404).json({
        success: false,
        message: 'Forex card not found'
      });
    }

    const balances = await ForexCard.getCardBalances(cardId);

    res.json({
      success: true,
      data: { balances }
    });

  } catch (error) {
    serviceLogger.error('Get card balances error', { error: error.message, userId: req.user?.id });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch card balances'
    });
  }
});

// PUT /api/balances/card/:cardId/currency/:currencyId - Update balance
router.put('/card/:cardId/currency/:currencyId', async (req, res) => {
  try {
    const { cardId, currencyId } = req.params;
    const { amount, operation } = req.body;
    const userId = req.user.id;

    const card = await ForexCard.findById(cardId);
    if (!card || card.user_id !== userId) {
      return res.status(404).json({
        success: false,
        message: 'Forex card not found'
      });
    }

    const updatedBalance = await ForexCard.updateBalance(cardId, currencyId, amount, operation);

    res.json({
      success: true,
      message: 'Balance updated successfully',
      data: { balance: updatedBalance }
    });

  } catch (error) {
    serviceLogger.error('Update balance error', { error: error.message, userId: req.user?.id });
    res.status(500).json({
      success: false,
      message: 'Failed to update balance'
    });
  }
});

module.exports = router;
