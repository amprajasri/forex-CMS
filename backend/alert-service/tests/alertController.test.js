const AlertController = require('../controllers/AlertController');

// ✅ Mock the exact module path used in AlertController
jest.mock('../../shared', () => ({
  database: {
    query: jest.fn()
  },
  logger: {
    createLogger: () => ({
      error: jest.fn(),
      info: jest.fn()
    })
  }
}));

const { database } = require('../../shared');

describe('AlertController (Unit Tests)', () => {
  let req, res;

  beforeEach(() => {
    req = { user: { userId: 1 }, query: {}, body: {}, params: {} };
    res = {
      json: jest.fn(),
      status: jest.fn().mockReturnThis()
    };
    jest.clearAllMocks();
  });

  // --------------------------
  // getUserAlerts
  // --------------------------
  test('getUserAlerts returns alerts with pagination', async () => {
    database.query
      .mockResolvedValueOnce({ rows: [{ id: 1, title: 'Test Alert', is_read: false }] }) // alerts query
      .mockResolvedValueOnce({ rows: [{ total: 1 }] }); // count query

    await AlertController.getUserAlerts(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.any(Object)
    }));
  });

  // --------------------------
  // createAlertRule
  // --------------------------
  test('createAlertRule inserts new rule and returns it', async () => {
    const mockRule = { id: 10, name: 'High CPU', type: 'cpu', conditions: '{}', actions: '{}', is_active: true };
    database.query.mockResolvedValueOnce({ rows: [mockRule] });

    req.body = { name: 'High CPU', type: 'cpu', conditions: {}, actions: {} };

    await AlertController.createAlertRule(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: mockRule
    }));
  });

  // --------------------------
  // getAlertRules
  // --------------------------
  test('getAlertRules returns parsed rules', async () => {
    const mockRules = [
      { id: 1, name: 'CPU', type: 'cpu', conditions: '{"limit":80}', actions: '{"email":true}', is_active: true }
    ];
    database.query.mockResolvedValueOnce({ rows: mockRules });

    await AlertController.getAlertRules(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: [
        { id: 1, name: 'CPU', type: 'cpu', conditions: { limit: 80 }, actions: { email: true }, is_active: true }
      ]
    }));
  });

  // --------------------------
  // updateAlertRule
  // --------------------------
  test('updateAlertRule updates and returns rule', async () => {
    const updatedRule = {
      id: 1,
      name: 'CPU Updated',
      type: 'cpu',
      conditions: JSON.stringify({}),
      actions: JSON.stringify({}),
      is_active: false
    };
    database.query.mockResolvedValueOnce({ rows: [updatedRule] });

    req.params = { id: 1 };
    req.body = { name: 'CPU Updated', type: 'cpu', conditions: {}, actions: {}, is_active: false };

    await AlertController.updateAlertRule(req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: {
        id: 1,
        name: 'CPU Updated',
        type: 'cpu',
        conditions: {},
        actions: {},
        is_active: false
      }
    }));
  });

  // --------------------------
  // deleteAlertRule
  // --------------------------
  test('deleteAlertRule deletes rule successfully', async () => {
    database.query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

    req.params = { id: 1 };

    await AlertController.deleteAlertRule(req, res);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'Alert rule deleted successfully'
    });
  });

  // --------------------------
  // markAlertAsRead
  // --------------------------
  test('markAlertAsRead marks alert as read', async () => {
    database.query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

    req.params = { id: 1 };

    await AlertController.markAlertAsRead(req, res);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'Alert marked as read'
    });
  });

  // --------------------------
  // deleteAlert
  // --------------------------
  test('deleteAlert deletes alert successfully', async () => {
    database.query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

    req.params = { id: 1 };

    await AlertController.deleteAlert(req, res);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'Alert deleted successfully'
    });
  });
});