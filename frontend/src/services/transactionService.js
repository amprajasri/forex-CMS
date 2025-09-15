import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_TRANSACTION_SERVICE_URL || 'http://localhost:3002/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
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

const transactionService = {
  // Transactions
  getTransactions: (filters = {}) => {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key] !== null && filters[key] !== undefined) {
        params.append(key, filters[key]);
      }
    });
    return api.get(`/transactions?${params.toString()}`);
  },

  // Get all transactions for authenticated user across all cards
  getUserTransactions: (filters = {}) => {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key] !== null && filters[key] !== undefined) {
        params.append(key, filters[key]);
      }
    });
    return api.get(`/transactions/user?${params.toString()}`);
  },

  // Export user transactions to CSV
  exportUserTransactions: (filters = {}) => {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key] !== null && filters[key] !== undefined) {
        params.append(key, filters[key]);
      }
    });
    return api.get(`/transactions/user/export?${params.toString()}`, {
      responseType: 'blob' // Important for file download
    });
  },
  
  getTransactionById: (id) => api.get(`/transactions/${id}`),
  
  createTransaction: (transactionData) => api.post('/transactions', transactionData),
  
  updateTransaction: (id, updateData) => api.put(`/transactions/${id}`, updateData),
  
  deleteTransaction: (id) => api.delete(`/transactions/${id}`),

  // Get transactions by card ID
  getTransactionsByCard: (cardId, filters = {}) => {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key] !== null && filters[key] !== undefined) {
        params.append(key, filters[key]);
      }
    });
    return api.get(`/transactions/card/${cardId}?${params.toString()}`);
  },

  // Get transaction statistics for a card
  getCardTransactionStats: (cardId, filters = {}) => {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key] !== null && filters[key] !== undefined) {
        params.append(key, filters[key]);
      }
    });
    return api.get(`/transactions/card/${cardId}/stats?${params.toString()}`);
  },
  
  getTransactionSummary: (filters = {}) => {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key] !== null && filters[key] !== undefined) {
        params.append(key, filters[key]);
      }
    });
    return api.get(`/transactions/summary?${params.toString()}`);
  },
  
  // Forex Cards
  getCards: () => api.get('/cards'),
  
  getCardById: (id) => api.get(`/cards/${id}`),
  
  createCard: (cardData) => api.post('/cards', cardData),
  
  updateCard: (id, updateData) => api.put(`/cards/${id}`, updateData),
  
  deactivateCard: (id) => api.delete(`/cards/${id}`),
  
  // Card Balances
  getCardBalances: (cardId) => api.get(`/balances/card/${cardId}`),
  
  getAllBalances: () => api.get('/balances'),
  
  updateBalance: (cardId, currencyId, amount, operation) => 
    api.put(`/balances/card/${cardId}/currency/${currencyId}`, {
      amount,
      operation
    }),
};

export default transactionService;
