import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import exchangeService from '../../services/exchangeService';

// Async thunks
export const fetchExchangeRates = createAsyncThunk(
  'exchange/fetchExchangeRates',
  async (_, { rejectWithValue }) => {
    try {
      const response = await exchangeService.getCurrentRates();
      // The API returns { success: true, data: { rates: [...], lastUpdated: ... } }
      // We need to return { rates: [...], lastUpdated: ... }
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch exchange rates');
    }
  }
);

export const convertCurrency = createAsyncThunk(
  'exchange/convertCurrency',
  async ({ amount, fromCurrency, toCurrency }, { rejectWithValue }) => {
    try {
      const response = await exchangeService.convertCurrency(amount, fromCurrency, toCurrency);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to convert currency');
    }
  }
);

export const fetchCurrencies = createAsyncThunk(
  'exchange/fetchCurrencies',
  async (_, { rejectWithValue }) => {
    try {
      const response = await exchangeService.getCurrencies();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch currencies');
    }
  }
);

const initialState = {
  rates: {},
  currencies: [],
  lastUpdated: null,
  conversion: {
    amount: 0,
    convertedAmount: 0,
    fromCurrency: 'USD',
    toCurrency: 'EUR',
    rate: 0,
  },
  isLoading: false,
  isConverting: false,
  error: null,
};

const exchangeSlice = createSlice({
  name: 'exchange',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setConversionParams: (state, action) => {
      state.conversion = { ...state.conversion, ...action.payload };
    },
    clearConversion: (state) => {
      state.conversion = {
        amount: 0,
        convertedAmount: 0,
        fromCurrency: 'USD',
        toCurrency: 'EUR',
        rate: 0,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch exchange rates
      .addCase(fetchExchangeRates.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchExchangeRates.fulfilled, (state, action) => {
        state.isLoading = false;
        state.rates = action.payload.rates;
        state.lastUpdated = action.payload.lastUpdated;
        state.error = null;
      })
      .addCase(fetchExchangeRates.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Convert currency
      .addCase(convertCurrency.pending, (state) => {
        state.isConverting = true;
        state.error = null;
      })
      .addCase(convertCurrency.fulfilled, (state, action) => {
        state.isConverting = false;
        state.conversion = {
          ...state.conversion,
          ...action.payload.conversion,
        };
        state.error = null;
      })
      .addCase(convertCurrency.rejected, (state, action) => {
        state.isConverting = false;
        state.error = action.payload;
      })
      
      // Fetch currencies
      .addCase(fetchCurrencies.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchCurrencies.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currencies = action.payload.currencies;
        state.error = null;
      })
      .addCase(fetchCurrencies.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { 
  clearError, 
  setConversionParams, 
  clearConversion 
} = exchangeSlice.actions;

export default exchangeSlice.reducer;
