import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import transactionService from '../../services/transactionService';

export const fetchTransactions = createAsyncThunk(
  'transactions/fetchTransactions',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const response = await transactionService.getTransactions(filters);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch transactions');
    }
  }
);

export const fetchUserTransactions = createAsyncThunk(
  'transactions/fetchUserTransactions',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const response = await transactionService.getUserTransactions(filters);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch user transactions');
    }
  }
);

export const exportUserTransactions = createAsyncThunk(
  'transactions/exportUserTransactions',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const response = await transactionService.exportUserTransactions(filters);
      
      // Create blob and download file
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      return { success: true };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to export transactions');
    }
  }
);

export const createTransaction = createAsyncThunk(
  'transactions/createTransaction',
  async (transactionData, { rejectWithValue }) => {
    try {
      const response = await transactionService.createTransaction(transactionData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create transaction');
    }
  }
);

export const fetchTransactionById = createAsyncThunk(
  'transactions/fetchTransactionById',
  async (transactionId, { rejectWithValue }) => {
    try {
      const response = await transactionService.getTransactionById(transactionId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch transaction');
    }
  }
);

export const fetchTransactionSummary = createAsyncThunk(
  'transactions/fetchTransactionSummary',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const response = await transactionService.getTransactionSummary(filters);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch transaction summary');
    }
  }
);

const initialState = {
  transactions: [],
  currentTransaction: null,
  summary: [],
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  },
  filters: {
    cardId: null,
    type: null,
    currencyId: null,
    startDate: null,
    endDate: null,
    status: null,
  },
  isLoading: false,
  isCreating: false,
  error: null,
};

const transactionSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = {
        cardId: null,
        type: null,
        currencyId: null,
        startDate: null,
        endDate: null,
        status: null,
      };
    },
    clearCurrentTransaction: (state) => {
      state.currentTransaction = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch transactions
      .addCase(fetchTransactions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.transactions = action.payload.data?.transactions || [];
        state.pagination = action.payload.data?.pagination || {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0
        };
        state.error = null;
      })
      .addCase(fetchTransactions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Fetch user transactions (across all cards)
      .addCase(fetchUserTransactions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchUserTransactions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.transactions = action.payload.data?.transactions || [];
        const backendPagination = action.payload.data?.pagination || {};
        state.pagination = {
          page: backendPagination.page || 1,
          limit: backendPagination.limit || 20,
          total: backendPagination.total || 0,
          pages: backendPagination.totalPages || 0 // Map totalPages to pages
        };
        state.error = null;
      })
      .addCase(fetchUserTransactions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Create transaction
      .addCase(createTransaction.pending, (state) => {
        state.isCreating = true;
        state.error = null;
      })
      .addCase(createTransaction.fulfilled, (state, action) => {
        state.isCreating = false;
        state.transactions.unshift(action.payload.transaction);
        state.error = null;
      })
      .addCase(createTransaction.rejected, (state, action) => {
        state.isCreating = false;
        state.error = action.payload;
      })
      
      // Fetch transaction by ID
      .addCase(fetchTransactionById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTransactionById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentTransaction = action.payload.transaction;
        state.error = null;
      })
      .addCase(fetchTransactionById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Fetch transaction summary
      .addCase(fetchTransactionSummary.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTransactionSummary.fulfilled, (state, action) => {
        state.isLoading = false;
        state.summary = action.payload.summary;
        state.error = null;
      })
      .addCase(fetchTransactionSummary.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Export user transactions
      .addCase(exportUserTransactions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(exportUserTransactions.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(exportUserTransactions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { 
  clearError, 
  setFilters, 
  clearFilters, 
  clearCurrentTransaction 
} = transactionSlice.actions;

export default transactionSlice.reducer;
