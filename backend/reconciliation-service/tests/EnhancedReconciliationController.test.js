const ReconciliationController = require('../controllers/ReconciliationController');
const ReconciliationBatch = require('../models/ReconciliationBatch');
const ReconciliationRecord = require('../models/ReconciliationRecord');
const ReconciliationEngine = require('../services/ReconciliationEngine');

// ----------------- MOCKS -----------------
jest.mock('../models/ReconciliationBatch', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  getStatistics: jest.fn()
}));

jest.mock('../models/ReconciliationRecord', () => ({
  findByBatchId: jest.fn(),
  findUnmatched: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  getStatsByBatch: jest.fn()
}));

jest.mock('../services/ReconciliationEngine', () => ({
  createBatch: jest.fn(),
  processReconciliation: jest.fn(),
  resolveDiscrepancy: jest.fn(),
  autoReconcile: jest.fn()
}));

jest.mock('../services/TransactionService', () => ({
  getUnreconciledTransactions: jest.fn()
}));

jest.mock('../../shared', () => ({
  logger: {
    createLogger: jest.fn().mockReturnValue({
      info: jest.fn(),
      error: jest.fn()
    })
  }
}));

// --------------- HELPER FUNCTIONS ----------------
const mockRequest = (body = {}, query = {}, params = {}, user = { id: 1, role: 'ADMIN' }) => ({
  body,
  query,
  params,
  user
});

const mockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// ----------------- TEST CASES -----------------
describe('ReconciliationController', () => {

  it('should get all batches', async () => {
    const req = mockRequest({}, { limit: '10', offset: '0' });
    const res = mockResponse();
    ReconciliationBatch.findAll.mockResolvedValue([{ id: 1 }]);

    await ReconciliationController.getBatches(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  it('should create a batch', async () => {
    const req = mockRequest({ name: 'Batch1' });
    const res = mockResponse();
    ReconciliationEngine.createBatch.mockResolvedValue({ id: 1 });

    await ReconciliationController.createBatch(req, res);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('should get batch by ID', async () => {
    const req = mockRequest({}, {}, { id: '1' });
    const res = mockResponse();
    ReconciliationBatch.findById.mockResolvedValue({ id: 1, created_by: 1 });
    ReconciliationRecord.getStatsByBatch.mockResolvedValue({ total: 1 });

    await ReconciliationController.getBatchById(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  it('should update a batch', async () => {
    const req = mockRequest({ status: 'COMPLETED' }, {}, { id: '1' });
    const res = mockResponse();
    ReconciliationBatch.findById.mockResolvedValue({ id: 1, created_by: 1 });
    ReconciliationBatch.update.mockResolvedValue({ id: 1 });

    await ReconciliationController.updateBatch(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  it('should delete a pending batch', async () => {
    const req = mockRequest({}, {}, { id: '1' });
    const res = mockResponse();
    ReconciliationBatch.findById.mockResolvedValue({ id: 1, created_by: 1, status: 'PENDING' });
    ReconciliationBatch.delete.mockResolvedValue(true);

    await ReconciliationController.deleteBatch(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  it('should process reconciliation', async () => {
    const req = mockRequest({ externalData: [] }, {}, { id: '1' });
    const res = mockResponse();
    ReconciliationBatch.findById.mockResolvedValue({ id: 1, created_by: 1, status: 'PENDING' });
    ReconciliationEngine.processReconciliation.mockResolvedValue({ stats: {} });

    await ReconciliationController.processReconciliation(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  it('should get batch records', async () => {
    const req = mockRequest({}, { limit: '10', offset: '0' }, { id: '1' });
    const res = mockResponse();
    ReconciliationBatch.findById.mockResolvedValue({ id: 1, created_by: 1 });
    ReconciliationRecord.findByBatchId.mockResolvedValue([{ id: 1 }]);

    await ReconciliationController.getBatchRecords(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

});