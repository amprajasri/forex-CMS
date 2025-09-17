jest.mock('../../shared/logger', () => ({
  createLogger: () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  }),
  requestLogger: () => (req, res, next) => next(),
  errorLogger: () => (err, req, res, next) => next(err),
}));

jest.mock('../models/ReportModel', () => ({
  getTransactionTrends: jest.fn(),
  getCurrencyDistribution: jest.fn(),
  getSpendingByCategory: jest.fn(),
  getMonthlyComparison: jest.fn(),
  getTransactionHistory: jest.fn(),
  getTransactionCount: jest.fn(),
  getRiskAnalytics: jest.fn(),
  getWeeklyReport: jest.fn(),
  getMonthlyReport: jest.fn(),
  getCustomReport: jest.fn(),
  getPerformanceMetrics: jest.fn(),
  getExchangeRateTrends: jest.fn(),
  getBudgetAnalysis: jest.fn(),
  getCardUsageStats: jest.fn(),
  getUserProfileData: jest.fn(),
  getExchangeRateAnalysis: jest.fn(),
  getSystemAnalytics: jest.fn(),
  getUserBalances: jest.fn(),
  getAnalyticsData: jest.fn()
}));

jest.mock('../services/ReportService', () => ({
  generateDashboardData: jest.fn(),
  generatePDFReport: jest.fn()
}));

jest.mock('../services/EmailSchedulerService', () => ({
  scheduleReport: jest.fn(),
  getUserSchedules: jest.fn(),
  updateSchedule: jest.fn(),
  deleteSchedule: jest.fn()
}));

// 2️⃣ Import the controller AFTER mocking
const ReportController = require('../controllers/ReportController');
const reportService = require('../services/ReportService');
const ReportModel = require('../models/ReportModel');
const EmailSchedulerService = require('../services/EmailSchedulerService');

describe('ReportController Tests', () => {
  
  it('getDashboardData - should return dashboard data', async () => {
    const req = { user: { userId: '123' }, query: { period: '30 days' } };
    const res = { json: jest.fn(), set: jest.fn() };
    const mockData = { totalTransactions: 10, totalAmount: 500 };
    reportService.generateDashboardData.mockResolvedValue(mockData);

    await ReportController.getDashboardData(req, res);

    expect(res.set).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: mockData,
      debug: { authenticatedUserId: '123', reqUserObject: req.user }
    });
  });

  it('getTransactionTrends - should return transaction trends', async () => {
    const req = { user: { userId: '123' }, query: { period: '30 days' } };
    const res = { json: jest.fn(), set: jest.fn() };
    const mockTrends = [{ month: 'Jan', total: 100 }];
    ReportModel.getTransactionTrends.mockResolvedValue(mockTrends);

    await ReportController.getTransactionTrends(req, res);

    expect(res.set).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ success: true, data: mockTrends });
  });

  it('getCurrencyDistribution - should return currency distribution', async () => {
    const req = { user: { userId: '123' } };
    const res = { json: jest.fn(), set: jest.fn() };
    const mockDist = { USD: 60, EUR: 40 };
    ReportModel.getCurrencyDistribution.mockResolvedValue(mockDist);

    await ReportController.getCurrencyDistribution(req, res);

    expect(res.set).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ success: true, data: mockDist });
  });

  it('getSpendingAnalysis - should return spending by category', async () => {
    const req = { user: { userId: '123' }, query: { period: '30 days' } };
    const res = { json: jest.fn(), set: jest.fn() };
    const mockSpending = { food: 200, travel: 100 };
    ReportModel.getSpendingByCategory.mockResolvedValue(mockSpending);

    await ReportController.getSpendingAnalysis(req, res);

    expect(res.set).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ success: true, data: mockSpending });
  });

  it('scheduleEmailReport - should schedule email report', async () => {
    const req = { user: { userId: '123' }, body: { type: 'monthly', frequency: 'daily', email: 'test@example.com' } };
    const res = { json: jest.fn() };
    EmailSchedulerService.scheduleReport.mockResolvedValue('schedule-1');

    await ReportController.scheduleEmailReport(req, res);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { scheduleId: 'schedule-1' },
      message: 'Email report scheduled successfully'
    });
  });
});