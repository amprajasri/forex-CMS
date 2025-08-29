import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// Async thunks
export const getReports = createAsyncThunk(
  'reports/getReports',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/reports');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch reports');
    }
  }
);

export const generateReport = createAsyncThunk(
  'reports/generateReport',
  async (reportData, { rejectWithValue }) => {
    try {
      const response = await api.post('/reports/generate', reportData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to generate report');
    }
  }
);

export const downloadReport = createAsyncThunk(
  'reports/downloadReport',
  async ({ reportId, filename }, { rejectWithValue }) => {
    try {
      const response = await api.get(`/reports/${reportId}/download`, {
        responseType: 'blob'
      });
      
      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return { reportId, downloaded: true };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to download report');
    }
  }
);

export const getReportStatus = createAsyncThunk(
  'reports/getReportStatus',
  async (reportId, { rejectWithValue }) => {
    try {
      const response = await api.get(`/reports/${reportId}/status`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get report status');
    }
  }
);

export const deleteReport = createAsyncThunk(
  'reports/deleteReport',
  async (reportId, { rejectWithValue }) => {
    try {
      await api.delete(`/reports/${reportId}`);
      return reportId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete report');
    }
  }
);

const initialState = {
  reports: [],
  currentReport: null,
  isLoading: false,
  error: null,
  downloadProgress: {}
};

const reportSlice = createSlice({
  name: 'reports',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentReport: (state, action) => {
      state.currentReport = action.payload;
    },
    clearCurrentReport: (state) => {
      state.currentReport = null;
    },
    updateReportStatus: (state, action) => {
      const { reportId, status } = action.payload;
      const reportIndex = state.reports.findIndex(report => report.id === reportId);
      if (reportIndex !== -1) {
        state.reports[reportIndex].status = status;
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // Get reports
      .addCase(getReports.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getReports.fulfilled, (state, action) => {
        state.isLoading = false;
        state.reports = action.payload.reports || action.payload;
      })
      .addCase(getReports.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Generate report
      .addCase(generateReport.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(generateReport.fulfilled, (state, action) => {
        state.isLoading = false;
        const newReport = action.payload.report || action.payload;
        state.reports.unshift(newReport);
      })
      .addCase(generateReport.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Download report
      .addCase(downloadReport.pending, (state, action) => {
        const reportId = action.meta.arg.reportId;
        state.downloadProgress[reportId] = true;
        state.error = null;
      })
      .addCase(downloadReport.fulfilled, (state, action) => {
        const reportId = action.payload.reportId;
        delete state.downloadProgress[reportId];
      })
      .addCase(downloadReport.rejected, (state, action) => {
        const reportId = action.meta.arg.reportId;
        delete state.downloadProgress[reportId];
        state.error = action.payload;
      })

      // Get report status
      .addCase(getReportStatus.fulfilled, (state, action) => {
        const updatedReport = action.payload;
        const reportIndex = state.reports.findIndex(report => report.id === updatedReport.id);
        if (reportIndex !== -1) {
          state.reports[reportIndex] = { ...state.reports[reportIndex], ...updatedReport };
        }
      })

      // Delete report
      .addCase(deleteReport.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteReport.fulfilled, (state, action) => {
        state.isLoading = false;
        const reportId = action.payload;
        state.reports = state.reports.filter(report => report.id !== reportId);
      })
      .addCase(deleteReport.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  }
});

export const { 
  clearError, 
  setCurrentReport, 
  clearCurrentReport, 
  updateReportStatus 
} = reportSlice.actions;

export default reportSlice.reducer;
