import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

// Components
import Navigation from './components/Navigation';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import Dashboard from './pages/Dashboard_Simple';
import Transactions from './pages/Transactions';
import Profile from './pages/Profile';
import Cards from './pages/Cards';
import Alerts from './pages/Alerts';
import Reports from './pages/Reports';

// Store actions
import { checkAuthStatus } from './store/slices/authSlice';
import { getUnreadCount } from './store/slices/alertSlice';

// Styles
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, isLoading } = useSelector((state) => state.auth);
  const isResetPasswordPage = window.location.pathname === '/reset-password';

  // Always call useEffect, but conditionally dispatch
  useEffect(() => {
    if (!isResetPasswordPage) {
      dispatch(checkAuthStatus());
    }
  }, [dispatch, isResetPasswordPage]);

  useEffect(() => {
    if (isAuthenticated && !isResetPasswordPage) {
      dispatch(getUnreadCount());
    }
  }, [dispatch, isAuthenticated, isResetPasswordPage]);

  // Early return for reset password page - completely bypass all auth logic
  if (isResetPasswordPage) {
    return (
      <div className="App">
        <main>
          <ResetPasswordPage />
        </main>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="App">
        {isAuthenticated && <Navigation />}
        <main className={isAuthenticated ? 'py-4' : ''}>
          <Routes>
            {/* Reset Password - No auth checks */}
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            
            {/* Public Routes */}
            <Route
              path="/login"
              element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" />}
            />
            <Route
              path="/register"
              element={!isAuthenticated ? <Register /> : <Navigate to="/dashboard" />}
            />
            <Route
              path="/forgot-password"
              element={!isAuthenticated ? <ForgotPasswordPage /> : <Navigate to="/dashboard" />}
            />

            {/* Dashboard Route */}
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Protected Routes */}
            <Route path="/" element={<ProtectedRoute />}>
              <Route index element={<Navigate to="/dashboard" />} />
              <Route path="transactions" element={<Transactions />} />
              <Route path="cards" element={<Cards />} />
              <Route path="reports" element={<Reports />} />
              <Route path="alerts" element={<Alerts />} />
              <Route path="profile" element={<Profile />} />
            </Route>

            {/* Catch all */}
            <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
