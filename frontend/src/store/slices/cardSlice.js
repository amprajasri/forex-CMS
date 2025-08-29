import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// Async thunks
export const getUserCards = createAsyncThunk(
  'cards/getUserCards',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/cards');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch cards');
    }
  }
);

export const createCard = createAsyncThunk(
  'cards/createCard',
  async (cardData, { rejectWithValue }) => {
    try {
      const response = await api.post('/cards', cardData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create card');
    }
  }
);

export const updateCardStatus = createAsyncThunk(
  'cards/updateCardStatus',
  async ({ cardId, status }, { rejectWithValue }) => {
    try {
      const response = await api.patch(`/cards/${cardId}/status`, { status });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update card status');
    }
  }
);

export const loadCardBalance = createAsyncThunk(
  'cards/loadCardBalance',
  async ({ cardId, amount, currency }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/cards/${cardId}/load`, { amount, currency });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load card balance');
    }
  }
);

export const getCardTransactions = createAsyncThunk(
  'cards/getCardTransactions',
  async ({ cardId, page = 1, limit = 10 }, { rejectWithValue }) => {
    try {
      const response = await api.get(`/cards/${cardId}/transactions?page=${page}&limit=${limit}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch card transactions');
    }
  }
);

const initialState = {
  cards: [],
  currentCard: null,
  cardTransactions: [],
  isLoading: false,
  error: null,
  pagination: null
};

const cardSlice = createSlice({
  name: 'cards',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentCard: (state, action) => {
      state.currentCard = action.payload;
    },
    clearCurrentCard: (state) => {
      state.currentCard = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Get user cards
      .addCase(getUserCards.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getUserCards.fulfilled, (state, action) => {
        state.isLoading = false;
        state.cards = action.payload.cards || action.payload;
      })
      .addCase(getUserCards.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Create card
      .addCase(createCard.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createCard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.cards.push(action.payload.card || action.payload);
      })
      .addCase(createCard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Update card status
      .addCase(updateCardStatus.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateCardStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedCard = action.payload.card || action.payload;
        const cardIndex = state.cards.findIndex(card => card.id === updatedCard.id);
        if (cardIndex !== -1) {
          state.cards[cardIndex] = updatedCard;
        }
      })
      .addCase(updateCardStatus.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Load card balance
      .addCase(loadCardBalance.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loadCardBalance.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedCard = action.payload.card || action.payload;
        const cardIndex = state.cards.findIndex(card => card.id === updatedCard.id);
        if (cardIndex !== -1) {
          state.cards[cardIndex] = updatedCard;
        }
      })
      .addCase(loadCardBalance.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Get card transactions
      .addCase(getCardTransactions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getCardTransactions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.cardTransactions = action.payload.transactions || action.payload;
        state.pagination = action.payload.pagination;
      })
      .addCase(getCardTransactions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  }
});

export const { clearError, setCurrentCard, clearCurrentCard } = cardSlice.actions;
export default cardSlice.reducer;
