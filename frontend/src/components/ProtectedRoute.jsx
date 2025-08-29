import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, token } = useSelector((state) => state.auth);
  
  console.log('ProtectedRoute - Auth Status:', { isAuthenticated, token: !!token });
  
  if (!isAuthenticated && !token) {
    console.log('ProtectedRoute - Redirecting to login');
    return <Navigate to="/login" replace />;
  }
  
  console.log('ProtectedRoute - Access granted');
  return children || <Outlet />;
};

export default ProtectedRoute;
