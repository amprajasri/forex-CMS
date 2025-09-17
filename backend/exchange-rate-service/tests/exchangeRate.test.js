const request = require('supertest');
const express = require('express');
const exchangeRatesRoute = require('../routes/exchangeRates');

// Mock the ExchangeRateService and logger
jest.mock('../services/ExchangeRateService', () => ({
  getCurrentRates: jest.fn(),
  convertCurrency: jest.fn(),
  getRateHistory: jest.fn(),
  updateAllRates: jest.fn()
}));

jest.mock('../../shared', () => ({
  logger: { createLogger: () => ({ info: jest.fn(), error: jest.fn() }) }
}));

const ExchangeRateService = require('../services/ExchangeRateService');

const app = express();
app.use(express.json());
app.use('/api/exchange-rates', exchangeRatesRoute);

describe('Exchange Rates API', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('GET /api/exchange-rates/current', async () => {
    ExchangeRateService.getCurrentRates.mockResolvedValueOnce([
      { from_currency: 'INR', to_currency: 'USD', rate: 0.012 }
    ]);

    const res = await request(app).get('/api/exchange-rates/current');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.rates.length).toBe(1);
  });

  it('POST /api/exchange-rates/convert - success', async () => {
    ExchangeRateService.convertCurrency.mockResolvedValueOnce({
      amount: 100,
      convertedAmount: 1.2,
      rate: 0.012,
      fromCurrency: 'INR',
      toCurrency: 'USD'
    });

    const res = await request(app)
      .post('/api/exchange-rates/convert')
      .send({ amount: 100, fromCurrency: 'INR', toCurrency: 'USD' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.conversion.convertedAmount).toBe(1.2);
  });

  it('POST /api/exchange-rates/convert - missing params', async () => {
    const res = await request(app)
      .post('/api/exchange-rates/convert')
      .send({ amount: 100 });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/exchange-rates/history/:from/:to', async () => {
    ExchangeRateService.getRateHistory.mockResolvedValueOnce([
      { rate: 0.012, rate_date: '2025-09-15' }
    ]);

    const res = await request(app).get('/api/exchange-rates/history/INR/USD');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.history.length).toBe(1);
  });

  it('POST /api/exchange-rates/refresh', async () => {
    ExchangeRateService.updateAllRates.mockResolvedValueOnce(true);

    const res = await request(app).post('/api/exchange-rates/refresh');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});