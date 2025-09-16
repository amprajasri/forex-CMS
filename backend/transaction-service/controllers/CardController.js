const { logger } = require('../../shared');
const ForexCard = require('../models/ForexCard');

const serviceLogger = logger.createLogger('transaction-service');

class CardController {
  static async createCard(req, res) {
    try {
      const userId = req.user.id;
      
      // Debug logging
      serviceLogger.info('Card creation request received', { 
        userId, 
        body: req.body,
        headers: req.headers
      });
      
      const { 
        cardNumber, 
        cardType, 
        bankName, 
        expiryDate,
        currency, // Default currency for this card
        dailyLimit,
        monthlyLimit
      } = req.body;

      // Validate required fields
      const missingFields = [];
      if (!cardNumber) missingFields.push('cardNumber');
      if (!cardType) missingFields.push('cardType');
      if (!bankName) missingFields.push('bankName');
      if (!expiryDate) missingFields.push('expiryDate');
      
      if (missingFields.length > 0) {
        serviceLogger.warn('Card creation failed - missing fields', { 
          userId, 
          missingFields, 
          receivedFields: Object.keys(req.body)
        });
        return res.status(400).json({
          success: false,
          message: `Missing required fields: ${missingFields.join(', ')}`,
          receivedFields: Object.keys(req.body)
        });
      }

      // Check if card number already exists
      const existingCard = await ForexCard.findByCardNumber(cardNumber);
      if (existingCard) {
        return res.status(409).json({
          success: false,
          message: 'Card number already exists'
        });
      }

      // Hash CVV if provided
      let cvvHash = null;
      if (req.body.cvv) {
        const bcrypt = require('bcrypt');
        cvvHash = await bcrypt.hash(req.body.cvv, 12);
      }

      const cardData = {
        userId,
        cardNumber,
        cardType,
        bankName,
        expiryDate,
        cvvHash,
        dailyLimit: dailyLimit || 10000,
        monthlyLimit: monthlyLimit || 100000,
        defaultCurrency: currency // Pass currency as defaultCurrency
      };

      const card = await ForexCard.create(cardData);

      serviceLogger.info('Card created successfully', { 
        cardId: card.id, 
        userId,
        cardType 
      });

      res.status(201).json({
        success: true,
        message: 'Card created successfully',
        data: { card }
      });

    } catch (error) {
      serviceLogger.error('Create card error', { error: error.message, userId: req.user?.id });
      
      // Handle specific database constraint errors
      let errorMessage = 'Failed to create forex card';
      let statusCode = 500;
      
      if (error.message) {
        // Check for specific constraint violations
        if (error.message.includes('chk_expiry_future')) {
          errorMessage = 'Card expiry date must be in the future. Please select a date after today.';
          statusCode = 400;
        } else if (error.message.includes('duplicate key value') && error.message.includes('card_number')) {
          errorMessage = 'This card number already exists in the system.';
          statusCode = 409;
        } else if (error.message.includes('invalid input syntax') && error.message.includes('date')) {
          errorMessage = 'Invalid date format. Please use a valid date format.';
          statusCode = 400;
        } else if (error.message.includes('check constraint') && error.message.includes('daily_limit')) {
          errorMessage = 'Daily limit must be a positive number.';
          statusCode = 400;
        } else if (error.message.includes('check constraint') && error.message.includes('monthly_limit')) {
          errorMessage = 'Monthly limit must be a positive number.';
          statusCode = 400;
        } else if (error.message.includes('foreign key constraint')) {
          errorMessage = 'Invalid user or currency reference.';
          statusCode = 400;
        }
      }
      
      res.status(statusCode).json({
        success: false,
        message: errorMessage,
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

  static async addCurrencyToCard(req, res) {
    try {
      const { cardId } = req.params;
      const { currencyCode, initialBalance = 0 } = req.body;
      const userId = req.user.id;

      // Validate card belongs to user
      const card = await ForexCard.findById(cardId);
      if (!card || card.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Card not found or does not belong to user'
        });
      }

      // Add currency to card
      const balance = await card.addCurrency(currencyCode, parseFloat(initialBalance));

      serviceLogger.info('Currency added to card', { 
        cardId, 
        currencyCode,
        initialBalance,
        userId 
      });

      res.status(201).json({
        success: true,
        message: 'Currency added to card successfully',
        data: { balance }
      });

    } catch (error) {
      serviceLogger.error('Add currency to card error', { 
        error: error.message, 
        userId: req.user?.id,
        cardId: req.params?.cardId 
      });
      res.status(500).json({
        success: false,
        message: 'Failed to add currency to card',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async getCardBalances(req, res) {
    try {
      const { cardId } = req.params;
      const userId = req.user.id;

      // Validate card belongs to user
      const card = await ForexCard.findById(cardId);
      if (!card || card.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Card not found or does not belong to user'
        });
      }

      const balances = await card.getBalances();

      res.json({
        success: true,
        data: { balances }
      });

    } catch (error) {
      serviceLogger.error('Get card balances error', { 
        error: error.message, 
        userId: req.user?.id,
        cardId: req.params?.cardId 
      });
      res.status(500).json({
        success: false,
        message: 'Failed to fetch card balances',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  static async loadCardBalance(req, res) {
    try {
      const userId = req.user.id;
      const { cardId } = req.params;
      const { amount, currency } = req.body;

      serviceLogger.info('Card load balance request', { 
        userId, 
        cardId, 
        amount, 
        currency 
      });

      // Validate required fields
      if (!amount || !currency) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: amount, currency'
        });
      }

      // Validate card belongs to user
      const card = await ForexCard.findById(cardId);
      if (!card || card.user_id !== userId) {
        return res.status(404).json({
          success: false,
          message: 'Card not found or does not belong to user'
        });
      }

      // Instead of directly updating balance, create a transaction
      // This will go through the verification middleware if needed
      const TransactionController = require('./TransactionController');
      
      // Modify request to create a deposit transaction
      req.body = {
        cardId: cardId,
        transactionType: 'DEPOSIT',
        amount: parseFloat(amount),
        currencyId: currency,
        merchantName: 'Card Load',
        description: `Card balance load - ${amount} ${currency}`
      };

      // Forward to transaction creation which includes verification middleware
      return await TransactionController.createTransaction(req, res);

    } catch (error) {
      serviceLogger.error('Load card balance error', { 
        error: error.message, 
        userId: req.user?.id,
        cardId: req.params?.cardId 
      });
      res.status(500).json({
        success: false,
        message: 'Failed to load card balance',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = CardController;
