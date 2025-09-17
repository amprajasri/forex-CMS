const request = require('supertest');
const express = require('express');
const currenciesRoute = require('../routes/currencies');

// Mock the database module
jest.mock('../../shared', () => ({
  database: {
    query: jest.fn()
  },
  logger: {
    createLogger: () => ({
      info: jest.fn(),
      error: jest.fn()
    })
  }
}));

const { database } = require('../../shared');

const app = express();
app.use(express.json());
app.use('/api/currencies', currenciesRoute);

describe('Currencies API', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('GET /api/currencies - success', async () => {
    database.query.mockResolvedValueOnce({
      rows: [{ id: 1, code: 'USD', name: 'US Dollar', symbol: '$', is_active: true }]
    });

    const res = await request(app).get('/api/currencies');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.currencies.length).toBe(1);
  });

  it('GET /api/currencies/:id - currency exists', async () => {
    database.query.mockResolvedValueOnce({
      rows: [{ id: 1, code: 'USD', name: 'US Dollar', symbol: '$', is_active: true }]
    });

    const res = await request(app).get('/api/currencies/1');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.currency.code).toBe('USD');
  });

  it('GET /api/currencies/:id - currency not found', async () => {
    database.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).get('/api/currencies/999');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/currencies - database error', async () => {
    database.query.mockRejectedValueOnce(new Error('DB error'));

    const res = await request(app).get('/api/currencies');
    expect(res.statusCode).toBe(500);
    expect(res.body.success).toBe(false);
  });
});