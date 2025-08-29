const express = require('express');
const { validation } = require('../../shared');
const CardController = require('../controllers/CardController');

const router = express.Router();

// GET /api/cards - Get all cards for user
router.get('/', CardController.getCards);

// GET /api/cards/:cardId - Get specific card
router.get('/:cardId', CardController.getCardById);

// POST /api/cards - Create new card
router.post('/',
  validation.validateRequest(validation.forexCardSchema),
  CardController.createCard
);

// PUT /api/cards/:cardId - Update card
router.put('/:cardId', CardController.updateCard);

// DELETE /api/cards/:cardId - Deactivate card
router.delete('/:cardId', CardController.deactivateCard);

module.exports = router;
