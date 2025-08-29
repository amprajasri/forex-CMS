import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_EXCHANGE_SERVICE_URL || 'http://localhost:3003/api';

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

const exchangeService = {
  // Exchange rates
  getCurrentRates: () => api.get('/exchange-rates/current'),
  
  getHistoricalRates: (fromDate, toDate) => 
    api.get(`/exchange-rates/historical?from=${fromDate}&to=${toDate}`),
  
  getRateHistory: (fromCurrency, toCurrency, days = 30) =>
    api.get(`/exchange-rates/history/${fromCurrency}/${toCurrency}?days=${days}`),
  
  // Currency conversion
  convertCurrency: (amount, fromCurrency, toCurrency) =>
    api.post('/exchange-rates/convert', {
      amount,
      fromCurrency,
      toCurrency
    }),
  
  // Currencies
  getCurrencies: () => api.get('/currencies'),
  
  getCurrencyById: (id) => api.get(`/currencies/${id}`),
  
  // Rate alerts (if implemented)
  createRateAlert: (alertData) => api.post('/rate-alerts', alertData),
  
  getRateAlerts: () => api.get('/rate-alerts'),
  
  deleteRateAlert: (id) => api.delete(`/rate-alerts/${id}`),
};

export default exchangeService;
