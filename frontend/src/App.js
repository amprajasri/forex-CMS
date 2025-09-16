import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store/store';
import { useSelector, useDispatch } from 'react-redux';
import { getUserProfile } from './store/slices/authSlice';

// Bootstrap CSS
import 'bootstrap/dist/css/bootstrap.min.css';
// Font Awesome CSS
import '@fortawesome/fontawesome-free/css/all.min.css';
// React Toastify CSS
import 'react-toastify/dist/ReactToastify.css';

// Pages
import Home from './pages/Home';
import AboutUs from './pages/AboutUs';
import Services from './pages/Services';
import Features from './pages/Features';
import ContactUs from './pages/ContactUs';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Profile from './pages/Profile';
import CardDetails from './pages/CardDetails';
import Reports from './pages/Reports';

// Components
import Navbar from './components/Navbar';
import PublicNavbar from './components/PublicNavbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';
import Footer from './components/Footer';
import Chatbot from './components/Chatbot/Chatbot';
import { ToastContainer } from 'react-toastify';


import './App.css';

function AppContent() {
  const dispatch = useDispatch();
  const { isAuthenticated, token, isLoading } = useSelector((state) => state.auth);

  useEffect(() => {
    // If we have a token, try to get user profile
    if (token && !isAuthenticated) {
      dispatch(getUserProfile());
    }
  }, [dispatch, token, isAuthenticated]);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <Router>
      <div className="App">
        {/* Conditional Navbar rendering */}
        {isAuthenticated ? <Navbar /> : <PublicNavbar />}

        <Routes>
          {/* Public routes */}
          <Route
            path="/"
            element={!isAuthenticated ? <Home /> : <Navigate to="/dashboard" />}
          />
          <Route
            path="/about-us"
            element={!isAuthenticated ? <AboutUs /> : <Navigate to="/dashboard" />}
          />
          <Route
            path="/services"
            element={!isAuthenticated ? <Services /> : <Navigate to="/dashboard" />}
          />
          <Route
            path="/features"
            element={!isAuthenticated ? <Features /> : <Navigate to="/dashboard" />}
          />
          <Route
            path="/contact-us"
            element={!isAuthenticated ? <ContactUs /> : <Navigate to="/dashboard" />}
          />
          {/* Auth routes */}
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to="/dashboard" /> : <Login />}
          />
          <Route
            path="/register"
            element={isAuthenticated ? <Navigate to="/dashboard" /> : <Register />}
          />
          <Route
            path="/forgot-password"
            element={isAuthenticated ? <Navigate to="/dashboard" /> : <ForgotPasswordPage />}
          />

          {/* Protected routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedRoute>
                <Transactions />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cards/:cardId"
            element={
              <ProtectedRoute>
                <CardDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <Reports />
              </ProtectedRoute>
            }
          />

          {/* Catch all route */}
          <Route
            path="*"
            element={
              <Navigate to={isAuthenticated ? "/dashboard" : "/"} />
            }
          />
        </Routes>
        {!isAuthenticated && <Footer />}
        
        {/* Chatbot - Only show when user is authenticated */}
        {isAuthenticated && <Chatbot />}
        
        <ToastContainer 
          position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />
      </div>
    </Router>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export default App;
