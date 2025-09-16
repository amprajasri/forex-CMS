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

function AppContent() {
  console.log('🔴 AppContent rendering...');
  const dispatch = useDispatch();
  const { isAuthenticated, isLoading, user, token } = useSelector((state) => state.auth);
  
  console.log('🔴 App.jsx - Auth state:', { isAuthenticated, user: !!user, token: !!token });
  
  const isResetPasswordPage = window.location.pathname === '/reset-password';
  const isLoginPage = window.location.pathname === '/login';
  const isRegisterPage = window.location.pathname === '/register';
  const isForgotPasswordPage = window.location.pathname === '/forgot-password';
  
  const isPublicPage = isResetPasswordPage || isLoginPage || isRegisterPage || isForgotPasswordPage;

  // Always call useEffect, but conditionally dispatch
  useEffect(() => {
    if (!isPublicPage) {
      console.log('App - Checking auth status for protected page');
      console.log('App - Current auth state:', { isAuthenticated, user: !!user, token: !!token });
      
      // Call checkAuthStatus if we have a token but no user data
      if (token && !user) {
        console.log('App - Token exists but no user data, calling checkAuthStatus');
        dispatch(checkAuthStatus());
      } else if (!token) {
        console.log('App - No token, calling checkAuthStatus anyway');
        dispatch(checkAuthStatus());
      } else {
        console.log('App - User data already exists, skipping checkAuthStatus');
      }
    } else {
      console.log('App - Skipping auth check for public page:', window.location.pathname);
    }
  }, [dispatch, isPublicPage, token, user, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && !isPublicPage) {
      dispatch(getUnreadCount());
    }
  }, [dispatch, isAuthenticated, isPublicPage]);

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
        
        {/* Chatbot - Only show when user is authenticated */}
        {console.log('🔴 App.jsx - About to render chatbot, isAuthenticated:', isAuthenticated)}
        {isAuthenticated && (
          <div style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            width: '60px',
            height: '60px',
            backgroundColor: '#2c3e50',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '24px',
            cursor: 'pointer',
            zIndex: 1000
          }}>
            💬
          </div>
        )}
      </div>
    </Router>
  );
}

function App() {
  console.log('🔴 App rendering...');
  return <AppContent />;
}

export default App;
