import React, { createContext, useContext } from 'react';
import { useToast, ToastManager } from '../components/ToastNotification';

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  console.log('ToastProvider initializing...');
  const { showSuccess, showError, showWarning, showInfo, clearAllToasts, toasts, removeToast } = useToast();
  
  console.log('ToastProvider toasts state:', toasts);

  return (
    <ToastContext.Provider value={{ 
      showSuccess, 
      showError, 
      showWarning, 
      showInfo, 
      clearAllToasts 
    }}>
      {/* Render ToastManager directly in the provider */}
      <ToastManager toasts={toasts} removeToast={removeToast} />
      {children}
    </ToastContext.Provider>
  );
};

export const useToastContext = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToastContext must be used within a ToastProvider');
  }
  return context;
};