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

const cardService = {
  // Get all cards for the current user
  getCards: () => {
    return api.get('/cards');
  },

  // Get a specific card by ID
  getCard: (cardId) => {
    return api.get(`/cards/${cardId}`);
  },

  // Create a new card
  createCard: (cardData) => {
    return api.post('/cards', cardData);
  },

  // Update a card
  updateCard: (cardId, cardData) => {
    return api.put(`/cards/${cardId}`, cardData);
  },

  // Delete/deactivate a card
  deleteCard: (cardId) => {
    return api.delete(`/cards/${cardId}`);
  },

  // Add currency to card
  addCurrencyToCard: (cardId, currencyData) => {
    return api.post(`/cards/${cardId}/currencies`, currencyData);
  },

  // Get card balances
  getCardBalances: (cardId) => {
    return api.get(`/cards/${cardId}/balances`);
  },

  // Get transactions for a specific card
  getCardTransactions: (cardId, params = {}) => {
    return api.get(`/transactions/card/${cardId}`, { params });
  },

  // Get transaction summary for a specific card
  getCardTransactionSummary: (cardId, params = {}) => {
    return api.get(`/transactions/card/${cardId}/summary`, { params });
  }
};

export default cardService;
