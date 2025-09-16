import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import authService from '../../services/authService';

// Async thunks
export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      console.log('Auth slice - Attempting login with:', credentials.email);
      console.log('Auth slice - Making API call to auth service...');
      const response = await authService.login(credentials);
      console.log('Auth slice - Login response:', response.data);
      localStorage.setItem('token', response.data.data.tokens.accessToken);
      localStorage.setItem('refreshToken', response.data.data.tokens.refreshToken);
      return response.data.data;
    } catch (error) {
      console.error('Auth slice - Login error:', error);
      console.error('Auth slice - Error response:', error.response?.data);
      console.error('Auth slice - Error status:', error.response?.status);
      console.error('Auth slice - Error message:', error.message);
      
      // Handle specific error cases
      if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network Error')) {
        console.log('Auth slice - Network error detected');
        return rejectWithValue('Network connection error. Please check your internet connection.');
      }
      
      if (error.response?.status === 429) {
        console.log('Auth slice - Rate limit error detected');
        return rejectWithValue('Too many login attempts. Please wait 15 minutes before trying again.');
      }
      
      if (error.response?.status === 500) {
        console.log('Auth slice - Server error detected');
        return rejectWithValue('Server error. Please try again in a few moments.');
      }
      
      const errorMessage = error.response?.data?.message || 'Login failed. Please check your credentials.';
      console.log('Auth slice - Returning error message:', errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await authService.register(userData);
      // Don't store tokens - user should login manually after registration
      return response.data.data;
    } catch (error) {
      console.error('Registration error details:', error.response);
      
      // Handle specific error cases
      if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network Error')) {
        return rejectWithValue('Network connection error. Please check your internet connection.');
      }
      
      if (error.response?.status === 429) {
        return rejectWithValue('Too many registration attempts. Please wait before trying again.');
      }
      
      if (error.response?.status === 500) {
        return rejectWithValue('Server error. Please try again in a few moments.');
      }
      
      if (error.response?.data?.errors) {
        // Handle validation errors
        const errorMessages = error.response.data.errors.map(err => err.message).join(', ');
        return rejectWithValue(errorMessages);
      }
      
      return rejectWithValue(error.response?.data?.message || 'Registration failed. Please try again.');
    }
  }
);

export const getUserProfile = createAsyncThunk(
  'auth/getProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.getProfile();
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get profile');
    }
  }
);

export const updateUserProfile = createAsyncThunk(
  'auth/updateProfile',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await authService.updateProfile(userData);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update profile');
    }
  }
);

export const checkAuthStatus = createAsyncThunk(
  'auth/checkStatus',
  async (_, { rejectWithValue }) => {
    try {
      console.log('Auth slice - checkAuthStatus: Starting check...');
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('Auth slice - checkAuthStatus: No token found');
        return rejectWithValue('No token found');
      }
      
      console.log('Auth slice - checkAuthStatus: Token found, calling getProfile...');
      const response = await authService.getProfile();
      console.log('Auth slice - checkAuthStatus: Profile response:', response.data);
      return response.data.data;
    } catch (error) {
      console.error('Auth slice - checkAuthStatus: Error:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      return rejectWithValue(error.response?.data?.message || 'Authentication failed');
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    return {};
  }
);

const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('refreshToken'),
  isLoading: false,
  error: null,
  isAuthenticated: !!localStorage.getItem('token'),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCredentials: (state, action) => {
      const { user, tokens } = action.payload;
      state.user = user;
      state.token = tokens.accessToken;
      state.refreshToken = tokens.refreshToken;
      state.isAuthenticated = true;
      localStorage.setItem('token', tokens.accessToken);
      localStorage.setItem('refreshToken', tokens.refreshToken);
    },
    clearCredentials: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.tokens.accessToken;
        state.refreshToken = action.payload.tokens.refreshToken;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        console.log('Auth slice - Login rejected:', action.payload);
        state.isLoading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        // Clear tokens from localStorage on failed login
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
      })
      
      // Register
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        // Don't set authentication state - user should login manually
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.isAuthenticated = false;
      })
      
      // Get Profile
      .addCase(getUserProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getUserProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.isAuthenticated = true;
      })
      .addCase(getUserProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Update Profile
      .addCase(updateUserProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.error = null;
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      
      // Check Auth Status
      .addCase(checkAuthStatus.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(checkAuthStatus.fulfilled, (state, action) => {
        console.log('Auth slice - checkAuthStatus fulfilled:', action.payload);
        state.isLoading = false;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        state.error = null;
        console.log('Auth slice - User set to:', state.user);
      })
      .addCase(checkAuthStatus.rejected, (state, action) => {
        console.log('Auth slice - checkAuthStatus rejected:', action.payload);
        state.isLoading = false;
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.error = null;
      });
  },
});

export const { clearError, setCredentials, clearCredentials } = authSlice.actions;
export default authSlice.reducer;
