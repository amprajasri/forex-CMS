import axios from 'axios';

// Create a dedicated axios instance for report service
const reportApi = axios.create({
  baseURL: process.env.REACT_APP_REPORT_SERVICE_URL || 'http://localhost:3004/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
reportApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

const REPORT_API_BASE_URL = '/reports';

const reportService = {
  // Dashboard Analytics
  getDashboardData: async (period = '30 days') => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/dashboard`, {
        params: { period }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to fetch dashboard data';
    }
  },

  getTransactionTrends: async (period = '30 days') => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/trends/transactions`, {
        params: { period }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to fetch transaction trends';
    }
  },

  getCurrencyDistribution: async () => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/distribution/currency`);
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to fetch currency distribution';
    }
  },

  getSpendingAnalysis: async (period = '30 days') => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/analysis/spending`, {
        params: { period }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to fetch spending analysis';
    }
  },

  getMonthlyComparison: async () => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/comparison/monthly`);
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to fetch monthly comparison';
    }
  },

  // User Profile Reports
  getUserProfileReport: async () => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/profile`);
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to fetch user profile report';
    }
  },

  getTransactionHistory: async (params = {}) => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/transactions/history`, {
        params
      });
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to fetch transaction history';
    }
  },

  // PDF Generation
  generatePDFReport: async (reportType, period = '30 days') => {
    try {
      const response = await reportApi.post(`${REPORT_API_BASE_URL}/generate/pdf`, {
        type: reportType, // Changed from reportType to type to match backend
        period
      }, {
        responseType: 'blob' // Get the file directly as a blob
      });
      
      // Create blob link to download immediately
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const fileName = `${reportType}-report-${new Date().toISOString().split('T')[0]}.txt`;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return { success: true, fileName };
    } catch (error) {
      throw error.response?.data?.message || 'Failed to generate PDF report';
    }
  },

  downloadReport: async (fileName) => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/download/${fileName}`, {
        responseType: 'blob'
      });
      
      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to download report';
    }
  },

  // Email Reports
  sendEmailReport: async (reportType, period, emailOptions = {}) => {
    try {
      const response = await reportApi.post(`${REPORT_API_BASE_URL}/email/send`, {
        reportType,
        period,
        ...emailOptions
      });
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to send email report';
    }
  },

  // Exchange Rate Analytics
  getExchangeRateAnalysis: async (period = '30 days', currencies = []) => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/exchange-rates/analysis`, {
        params: { period, currencies: currencies.join(',') }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to fetch exchange rate analysis';
    }
  },

  // Admin Analytics
  getSystemAnalytics: async () => {
    try {
      const response = await reportApi.get(`${REPORT_API_BASE_URL}/admin/system-analytics`);
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to fetch system analytics';
    }
  },

  // Excel/CSV Report Generation
  generateExcelReport: async (reportType, period = '30 days') => {
    try {
      const response = await reportApi.post(`${REPORT_API_BASE_URL}/excel`, {
        type: reportType,
        period: period
      }, {
        responseType: 'blob'
      });

      // Create blob and download
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Generate filename
      const timestamp = new Date().toISOString().split('T')[0];
      link.download = `${reportType}-report-${timestamp}.csv`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      return { success: true };
    } catch (error) {
      console.error('Excel generation error:', error);
      throw error.response?.data?.message || 'Failed to generate Excel report';
    }
  }
};

export default reportService;