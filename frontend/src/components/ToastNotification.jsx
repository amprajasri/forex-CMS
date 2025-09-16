import React, { useState, useEffect } from 'react';
import { Toast, ToastContainer } from 'react-bootstrap';
import { FaCheckCircle, FaExclamationTriangle, FaInfoCircle } from 'react-icons/fa';

const ToastNotification = ({ show, onClose, type = 'info', title, message, autoHide = true, delay = 5000 }) => {
  console.log('ToastNotification props:', { show, type, title, message, autoHide, delay });
  const [showToast, setShowToast] = useState(show);

  useEffect(() => {
    console.log('ToastNotification useEffect - show changed to:', show);
    setShowToast(show);
  }, [show]);

  const handleClose = () => {
    console.log('ToastNotification handleClose called');
    setShowToast(false);
    if (onClose) onClose();
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <FaCheckCircle className="text-success me-2" />;
      case 'error':
      case 'danger':
        return <FaExclamationTriangle className="text-danger me-2" />;
      case 'warning':
        return <FaExclamationTriangle className="text-warning me-2" />;
      case 'info':
      default:
        return <FaInfoCircle className="text-info me-2" />;
    }
  };

  const getHeaderBg = () => {
    switch (type) {
      case 'success':
        return 'success';
      case 'error':
      case 'danger':
        return 'danger';
      case 'warning':
        return 'warning';
      case 'info':
      default:
        return 'info';
    }
  };

  return (
    <Toast
      show={showToast}
      onClose={handleClose}
      autohide={autoHide}
      delay={delay}
      style={{
        minWidth: '300px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        border: `2px solid var(--bs-${getHeaderBg()})`
      }}
    >
      <Toast.Header
        closeButton={true}
        className={`bg-${getHeaderBg()} text-white border-0`}
      >
        {getIcon()}
        <strong className="me-auto">{title}</strong>
      </Toast.Header>
      <Toast.Body className="bg-white">
        {message}
      </Toast.Body>
    </Toast>
  );
};

// Toast Manager Component
const ToastManager = ({ toasts, removeToast }) => {
  console.log('ToastManager rendering with toasts:', toasts);
  console.log('Number of toasts:', toasts.length);
  
  return (
    <ToastContainer
      position="top-end"
      className="position-fixed"
      style={{ 
        top: '20px', 
        right: '20px', 
        zIndex: 9999
      }}
    >
      {toasts.map((toast) => {
        console.log('Rendering toast:', toast);
        return (
          <ToastNotification
            key={toast.id}
            show={toast.show}
            type={toast.type}
            title={toast.title}
            message={toast.message}
            autoHide={toast.autoHide}
            delay={toast.delay}
            onClose={() => removeToast(toast.id)}
          />
        );
      })}
    </ToastContainer>
  );
};

// Export the ToastManager component
export { ToastManager };

// Custom hook for managing toasts
export const useToast = () => {
  const [toasts, setToasts] = useState([]);

  const addToast = (toast) => {
    const id = Date.now() + Math.random();
    const newToast = {
      id,
      show: true,
      autoHide: true,
      delay: 5000,
      ...toast
    };
    
    setToasts(prev => [...prev, newToast]);
    
    // Auto remove after delay if autoHide is true
    if (newToast.autoHide) {
      setTimeout(() => {
        removeToast(id);
      }, newToast.delay);
    }
    
    return id;
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const showSuccess = (title, message, options = {}) => {
    return addToast({ type: 'success', title, message, ...options });
  };

  const showError = (title, message, options = {}) => {
    return addToast({ type: 'error', title, message, autoHide: false, ...options });
  };

  const showWarning = (title, message, options = {}) => {
    return addToast({ type: 'warning', title, message, ...options });
  };

  const showInfo = (title, message, options = {}) => {
    return addToast({ type: 'info', title, message, ...options });
  };

  const clearAllToasts = () => {
    setToasts([]);
  };

  return {
    toasts,
    addToast,
    removeToast,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    clearAllToasts,
    ToastManager: () => <ToastManager toasts={toasts} removeToast={removeToast} />
  };
};

export default ToastNotification;