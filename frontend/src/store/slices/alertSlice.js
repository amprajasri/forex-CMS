import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// Async thunks
export const getAlerts = createAsyncThunk(
  'alerts/getAlerts',
  async ({ page = 1, limit = 10, filter } = {}, { rejectWithValue }) => {
    try {
      let url = `/alerts?page=${page}&limit=${limit}`;
      if (filter && filter !== 'all') {
        url += `&${filter === 'unread' ? 'unread=true' : `type=${filter}`}`;
      }
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch alerts');
    }
  }
);

export const markAlertAsRead = createAsyncThunk(
  'alerts/markAsRead',
  async (alertId, { rejectWithValue }) => {
    try {
      const response = await api.patch(`/alerts/${alertId}/read`);
      return { alertId, alert: response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to mark alert as read');
    }
  }
);

export const clearAllAlerts = createAsyncThunk(
  'alerts/clearAll',
  async (_, { rejectWithValue }) => {
    try {
      await api.delete('/alerts');
      return true;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to clear alerts');
    }
  }
);

export const getUnreadCount = createAsyncThunk(
  'alerts/getUnreadCount',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/alerts/unread-count');
      return response.data.count;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get unread count');
    }
  }
);

const initialState = {
  alerts: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
  pagination: null
};

const alertSlice = createSlice({
  name: 'alerts',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    addAlert: (state, action) => {
      state.alerts.unshift(action.payload);
      if (!action.payload.isRead) {
        state.unreadCount += 1;
      }
    },
    decrementUnreadCount: (state) => {
      if (state.unreadCount > 0) {
        state.unreadCount -= 1;
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // Get alerts
      .addCase(getAlerts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getAlerts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.alerts = action.payload.alerts || action.payload;
        state.pagination = action.payload.pagination;
        state.unreadCount = action.payload.unreadCount || 0;
      })
      .addCase(getAlerts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Mark alert as read
      .addCase(markAlertAsRead.pending, (state) => {
        state.error = null;
      })
      .addCase(markAlertAsRead.fulfilled, (state, action) => {
        const { alertId } = action.payload;
        const alertIndex = state.alerts.findIndex(alert => alert.id === alertId);
        if (alertIndex !== -1 && !state.alerts[alertIndex].isRead) {
          state.alerts[alertIndex].isRead = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(markAlertAsRead.rejected, (state, action) => {
        state.error = action.payload;
      })

      // Clear all alerts
      .addCase(clearAllAlerts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(clearAllAlerts.fulfilled, (state) => {
        state.isLoading = false;
        state.alerts = [];
        state.unreadCount = 0;
      })
      .addCase(clearAllAlerts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Get unread count
      .addCase(getUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      });
  }
});

export const { clearError, addAlert, decrementUnreadCount } = alertSlice.actions;
export default alertSlice.reducer;
