const express = require('express');
const ExchangeRateService = require('../services/ExchangeRateService');
const { logger } = require('../../shared');

const router = express.Router();
const serviceLogger = logger.createLogger('exchange-rate-service');

// GET /api/exchange-rates/current - Get current exchange rates
router.get('/current', async (req, res) => {
  try {
    const rates = await ExchangeRateService.getCurrentRates();
    
    res.json({
      success: true,
      data: {
        rates,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    serviceLogger.error('Get current rates error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch current exchange rates'
    });
  }
});

// POST /api/exchange-rates/convert - Convert currency
router.post('/convert', async (req, res) => {
  try {
    const { amount, fromCurrency, toCurrency } = req.body;

    if (!amount || !fromCurrency || !toCurrency) {
      return res.status(400).json({
        success: false,
        message: 'Amount, fromCurrency, and toCurrency are required'
      });
    }

    const conversion = await ExchangeRateService.convertCurrency(
      parseFloat(amount),
      fromCurrency.toUpperCase(),
      toCurrency.toUpperCase()
    );

    res.json({
      success: true,
      data: { conversion }
    });
  } catch (error) {
    serviceLogger.error('Currency conversion error', { error: error.message });
    res.status(500).json({
      success: false,
      message: error.message || 'Currency conversion failed'
    });
  }
});

// GET /api/exchange-rates/history/:fromCurrency/:toCurrency - Get rate history
router.get('/history/:fromCurrency/:toCurrency', async (req, res) => {
  try {
    const { fromCurrency, toCurrency } = req.params;
    const { days = 30 } = req.query;

    const history = await ExchangeRateService.getRateHistory(
      fromCurrency.toUpperCase(),
      toCurrency.toUpperCase(),
      parseInt(days)
    );

    res.json({
      success: true,
      data: { history }
    });
  } catch (error) {
    serviceLogger.error('Get rate history error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch rate history'
    });
  }
});

// POST /api/exchange-rates/refresh - Manual rate refresh (admin only)
router.post('/refresh', async (req, res) => {
  try {
    await ExchangeRateService.updateAllRates();
    
    res.json({
      success: true,
      message: 'Exchange rates refreshed successfully'
    });
  } catch (error) {
    serviceLogger.error('Manual rate refresh error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Failed to refresh exchange rates'
    });
  }
});

module.exports = router;
