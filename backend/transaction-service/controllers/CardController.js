const { logger } = require('../../shared');
const ForexCard = require('../models/ForexCard');

const serviceLogger = logger.createLogger('transaction-service');

class CardController {
  static async createCard(req, res) {
    try {
      const userId = req.user.id;
      const cardData = { ...req.body, userId };

      // Check if card number already exists
      const existingCard = await ForexCard.findByCardNumber(cardData.cardNumber);
      if (existingCard) {
        return res.status(409).json({
          success: false,
          message: 'Card number already exists'
        });
      }

      const card = await ForexCard.create(cardData);

      serviceLogger.info('Forex card created successfully', { 
        cardId: card.id, 
        userId 
      });

      res.status(201).json({
        success: true,
        message: 'Forex card created successfully',
        data: { card }
      });

    } catch (error) {
      serviceLogger.error('Create card error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to create forex card',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getCards(req, res) {
    try {
      const userId = req.user.id;
      const cards = await ForexCard.findByUserId(userId);

      res.json({
        success: true,
        data: { cards }
      });

    } catch (error) {
      serviceLogger.error('Get cards error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to fetch forex cards',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getCardById(req, res) {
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

      res.json({
        success: true,
        data: { card }
      });

    } catch (error) {
      serviceLogger.error('Get card by ID error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to fetch forex card',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async updateCard(req, res) {
    try {
      const { cardId } = req.params;
      const userId = req.user.id;
      const updateData = req.body;

      const card = await ForexCard.findById(cardId);

      if (!card || card.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Forex card not found'
        });
      }

      const updatedCard = await ForexCard.update(cardId, updateData);

      serviceLogger.info('Forex card updated successfully', { 
        cardId, 
        userId 
      });

      res.json({
        success: true,
        message: 'Forex card updated successfully',
        data: { card: updatedCard }
      });

    } catch (error) {
      serviceLogger.error('Update card error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to update forex card',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async deactivateCard(req, res) {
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

      await ForexCard.deactivate(cardId);

      serviceLogger.info('Forex card deactivated successfully', { 
        cardId, 
        userId 
      });

      res.json({
        success: true,
        message: 'Forex card deactivated successfully'
      });

    } catch (error) {
      serviceLogger.error('Deactivate card error', { error: error.message, userId: req.user?.id });
      res.status(500).json({
        success: false,
        message: 'Failed to deactivate forex card',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = CardController;
