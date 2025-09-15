import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Alert, AlertDescription } from '../ui/alert';
import LoadingSpinner from '../LoadingSpinner';
import FraudDetectionService from '../../services/fraudDetectionService';
import './VerificationStatus.css';

const VerificationStatus = ({ verificationId, onStatusUpdate }) => {
  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resendingEmail, setResendingEmail] = useState(false);
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    if (verificationId) {
      loadVerificationStatus();
      // Poll for status updates every 30 seconds
      const interval = setInterval(loadVerificationStatus, 30000);
      return () => clearInterval(interval);
    }
  }, [verificationId]);

  const loadVerificationStatus = async () => {
    try {
      const response = await FraudDetectionService.getVerificationStatus(verificationId);
      
      if (response.success) {
        setVerification(response.data);
        if (onStatusUpdate) {
          onStatusUpdate(response.data);
        }
      } else {
        setError(response.error);
      }
    } catch (err) {
      setError('Failed to load verification status');
      console.error('Verification status error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    setResendingEmail(true);
    try {
      const response = await FraudDetectionService.resendVerificationEmail(verificationId);
      
      if (response.success) {
        alert('Verification email resent successfully!');
      } else {
        alert('Failed to resend email: ' + response.error);
      }
    } catch (err) {
      alert('Failed to resend verification email');
      console.error('Resend email error:', err);
    } finally {
      setResendingEmail(false);
    }
  };

  const handleCancelVerification = async () => {
    if (!window.confirm('Are you sure you want to cancel this verification? This will block the transaction.')) {
      return;
    }

    setCanceling(true);
    try {
      const response = await FraudDetectionService.cancelVerification(verificationId);
      
      if (response.success) {
        alert('Verification cancelled successfully');
        await loadVerificationStatus(); // Refresh status
      } else {
        alert('Failed to cancel verification: ' + response.error);
      }
    } catch (err) {
      alert('Failed to cancel verification');
      console.error('Cancel verification error:', err);
    } finally {
      setCanceling(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      verified: '#10b981',
      denied: '#ef4444',
      expired: '#6b7280',
      cancelled: '#6b7280',
      email_failed: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: '⏳',
      verified: '✅',
      denied: '❌',
      expired: '⏰',
      cancelled: '🚫',
      email_failed: '📧❌'
    };
    return icons[status] || '❓';
  };

  const getStatusText = (status) => {
    const texts = {
      pending: 'Pending Verification',
      verified: 'Verified Successfully',
      denied: 'Verification Denied',
      expired: 'Verification Expired',
      cancelled: 'Verification Cancelled',
      email_failed: 'Email Delivery Failed'
    };
    return texts[status] || 'Unknown Status';
  };

  const isExpired = () => {
    if (!verification?.expiresAt) return false;
    return new Date() > new Date(verification.expiresAt);
  };

  const getTimeRemaining = () => {
    if (!verification?.expiresAt) return null;
    
    const now = new Date();
    const expiry = new Date(verification.expiresAt);
    const diff = expiry - now;
    
    if (diff <= 0) return 'Expired';
    
    const minutes = Math.floor(diff / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    if (minutes > 0) {
      return `${minutes}m ${seconds}s remaining`;
    } else {
      return `${seconds}s remaining`;
    }
  };

  if (loading) {
    return (
      <Card className="verification-card">
        <CardContent className="loading-content">
          <LoadingSpinner />
          <p>Loading verification status...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert className="verification-error">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!verification) {
    return (
      <Alert className="verification-not-found">
        <AlertDescription>Verification not found</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="verification-status">
      <Card className="verification-card">
        <CardHeader>
          <CardTitle className="verification-title">
            🔐 Email Verification Status
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          <div className="verification-overview">
            <div className="status-indicator">
              <div 
                className="status-icon"
                style={{ color: getStatusColor(verification.status) }}
              >
                {getStatusIcon(verification.status)}
              </div>
              <div className="status-text">
                <h3 style={{ color: getStatusColor(verification.status) }}>
                  {getStatusText(verification.status)}
                </h3>
                {verification.status === 'pending' && !isExpired() && (
                  <p className="time-remaining">
                    {getTimeRemaining()}
                  </p>
                )}
                {isExpired() && verification.status === 'pending' && (
                  <p className="expired-text">This verification has expired</p>
                )}
              </div>
            </div>
          </div>

          <div className="verification-details">
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">Verification ID:</span>
                <span className="detail-value">{verification.id}</span>
              </div>
              
              <div className="detail-item">
                <span className="detail-label">Risk Score:</span>
                <span className="detail-value">
                  <span className="risk-score" style={{ 
                    color: FraudDetectionService.getRiskLevelColor(
                      verification.riskScore <= 25 ? 'LOW' :
                      verification.riskScore <= 60 ? 'MEDIUM' :
                      verification.riskScore <= 85 ? 'HIGH' : 'CRITICAL'
                    )
                  }}>
                    {verification.riskScore}/100
                  </span>
                </span>
              </div>
              
              <div className="detail-item">
                <span className="detail-label">Reason:</span>
                <span className="detail-value">{verification.verificationReason}</span>
              </div>
              
              <div className="detail-item">
                <span className="detail-label">Created:</span>
                <span className="detail-value">
                  {FraudDetectionService.formatDate(verification.createdAt)}
                </span>
              </div>

              {verification.verifiedAt && (
                <div className="detail-item">
                  <span className="detail-label">Verified:</span>
                  <span className="detail-value">
                    {FraudDetectionService.formatDate(verification.verifiedAt)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {verification.transaction && (
            <div className="transaction-info">
              <h4>Transaction Details</h4>
              <div className="transaction-grid">
                <div className="transaction-item">
                  <span className="label">Amount:</span>
                  <span className="value">
                    {FraudDetectionService.formatCurrency(
                      verification.transaction.amount,
                      verification.transaction.currency
                    )}
                  </span>
                </div>
                
                <div className="transaction-item">
                  <span className="label">Type:</span>
                  <span className="value">{verification.transaction.type}</span>
                </div>
                
                {verification.transaction.merchantName && (
                  <div className="transaction-item">
                    <span className="label">Merchant:</span>
                    <span className="value">{verification.transaction.merchantName}</span>
                  </div>
                )}
                
                <div className="transaction-item">
                  <span className="label">Status:</span>
                  <span className={`transaction-status ${verification.transaction.status}`}>
                    {verification.transaction.status}
                  </span>
                </div>
              </div>
            </div>
          )}

          {verification.status === 'pending' && !isExpired() && (
            <div className="verification-actions">
              <h4>Need Help?</h4>
              <div className="action-buttons">
                <button
                  onClick={handleResendEmail}
                  disabled={resendingEmail}
                  className="btn btn-secondary"
                >
                  {resendingEmail ? (
                    <>
                      <LoadingSpinner size="small" />
                      Resending...
                    </>
                  ) : (
                    <>
                      📧 Resend Email
                    </>
                  )}
                </button>
                
                <button
                  onClick={handleCancelVerification}
                  disabled={canceling}
                  className="btn btn-danger"
                >
                  {canceling ? (
                    <>
                      <LoadingSpinner size="small" />
                      Canceling...
                    </>
                  ) : (
                    <>
                      🚫 Cancel Verification
                    </>
                  )}
                </button>
              </div>
              
              <div className="help-text">
                <p>
                  <strong>📧 Didn't receive the email?</strong> Check your spam folder or click "Resend Email".
                </p>
                <p>
                  <strong>🚫 Want to cancel?</strong> Canceling will block this transaction for security.
                </p>
              </div>
            </div>
          )}

          {verification.status === 'expired' && (
            <div className="expired-notice">
              <div className="expired-icon">⏰</div>
              <div className="expired-text">
                <h4>Verification Expired</h4>
                <p>This verification link has expired for security reasons. Please initiate a new transaction if needed.</p>
              </div>
            </div>
          )}

          {verification.status === 'email_failed' && (
            <div className="email-failed-notice">
              <div className="failed-icon">📧❌</div>
              <div className="failed-text">
                <h4>Email Delivery Failed</h4>
                <p>We couldn't send the verification email. Please contact support for assistance.</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default VerificationStatus;