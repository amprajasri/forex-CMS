// tests/CardTransactionController.test.js

// 1️⃣ Mock shared logger
jest.mock('../../shared', () => ({
  logger: {
    createLogger: () => ({
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    })
  }
}));

// 2️⃣ Mock ForexCard and Transaction models
jest.mock('../models/ForexCard', () => ({
  findByCardNumber: jest.fn(),
  create: jest.fn(),
  findByUserId: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  deactivate: jest.fn()
}));

jest.mock('../models/Transaction', () => ({
  create: jest.fn(),
  findById: jest.fn(),
  findByCardId: jest.fn(),
  findByUserId: jest.fn(),
  update: jest.fn(),
  delete: jest.fn()
}));

// 3️⃣ Import controllers AFTER mocks
const CardController = require('../controllers/CardController');
const TransactionController = require('../controllers/TransactionController');
const ForexCard = require('../models/ForexCard');
const Transaction = require('../models/Transaction');

describe('CardController', () => {

  it('should create a new card successfully', async () => {
    const req = {
      user: { id: 'user-1' },
      body: {
        cardNumber: '1234567890123456',
        cardType: 'VISA',
        bankName: 'Test Bank',
        expiryDate: '2030-12-31',
        currency: 'USD'
      }
    };
    const res = { status: jest.fn(() => res), json: jest.fn() };

    ForexCard.findByCardNumber.mockResolvedValue(null);
    ForexCard.create.mockResolvedValue({ id: 'card-1', ...req.body });

    await CardController.createCard(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'Card created successfully',
      data: { card: { id: 'card-1', ...req.body } }
    });
  });

  it('should fail if required fields are missing', async () => {
    const req = { user: { id: 'user-1' }, body: {} };
    const res = { status: jest.fn(() => res), json: jest.fn() };

    await CardController.createCard(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  it('should deactivate a card successfully', async () => {
    const req = { user: { id: 'user-1' }, params: { cardId: 'card-1' } };
    const res = { json: jest.fn(), status: jest.fn(() => res) };

    ForexCard.findById.mockResolvedValue({ id: 'card-1', user_id: 'user-1' });
    ForexCard.deactivate.mockResolvedValue(true);

    await CardController.deactivateCard(req, res);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'Forex card deactivated successfully'
    });
  });

  it('should return 404 when deactivating non-existent card', async () => {
    const req = { user: { id: 'user-1' }, params: { cardId: 'card-2' } };
    const res = { json: jest.fn(), status: jest.fn(() => res) };

    ForexCard.findById.mockResolvedValue(null);

    await CardController.deactivateCard(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

});

describe('TransactionController', () => {

  it('should create a transaction successfully', async () => {
    const req = {
      user: { id: 'user-1' },
      body: { cardId: 'card-1', transactionType: 'DEPOSIT', amount: 1000, currencyId: 'USD' }
    };
    const res = { status: jest.fn(() => res), json: jest.fn() };

    ForexCard.findById.mockResolvedValue({ id: 'card-1', user_id: 'user-1', updateBalance: jest.fn() });
    Transaction.create.mockResolvedValue({ id: 'txn-1', ...req.body });

    await TransactionController.createTransaction(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'Transaction created successfully',
      data: { transaction: { id: 'txn-1', ...req.body } }
    });
  });

  it('should return 400 when missing transaction fields', async () => {
    const req = { user: { id: 'user-1' }, body: {} };
    const res = { status: jest.fn(() => res), json: jest.fn() };

    await TransactionController.createTransaction(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  it('should return 404 if card not found during transaction', async () => {
    const req = { user: { id: 'user-1' }, body: { cardId: 'card-2', transactionType: 'DEPOSIT', amount: 500, currencyId: 'USD' } };
    const res = { status: jest.fn(() => res), json: jest.fn() };

    ForexCard.findById.mockResolvedValue(null);

    await TransactionController.createTransaction(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

});