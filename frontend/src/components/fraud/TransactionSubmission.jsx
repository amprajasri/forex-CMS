import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Alert, AlertDescription } from '../ui/alert';
import LoadingSpinner from '../LoadingSpinner';
import FraudDetectionService from '../../services/fraudDetectionService';
import './TransactionSubmission.css';

const TransactionSubmission = ({ onTransactionSubmitted }) => {
  const [formData, setFormData] = useState({
    amount: '',
    currency: 'USD',
    merchantName: '',
    merchantId: '',
    type: 'purchase',
    cardNumber: ''
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const currencies = [
    { code: 'USD', name: 'US Dollar' },
    { code: 'EUR', name: 'Euro' },
    { code: 'GBP', name: 'British Pound' },
    { code: 'CAD', name: 'Canadian Dollar' },
    { code: 'AUD', name: 'Australian Dollar' },
    { code: 'JPY', name: 'Japanese Yen' }
  ];

  const transactionTypes = [
    { value: 'purchase', label: 'Purchase' },
    { value: 'withdrawal', label: 'ATM Withdrawal' },
    { value: 'transfer', label: 'Transfer' },
    { value: 'payment', label: 'Payment' }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear previous results when form changes
    if (result || error) {
      setResult(null);
      setError('');
    }
  };

  const validateForm = () => {
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      setError('Please enter a valid amount greater than 0');
      return false;
    }
    
    if (!formData.merchantName.trim()) {
      setError('Please enter a merchant name');
      return false;
    }

    if (formData.cardNumber && formData.cardNumber.length !== 4) {
      setError('Card number should be the last 4 digits only');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const transactionData = {
        ...formData,
        amount: parseFloat(formData.amount),
        cardNumber: formData.cardNumber || undefined
      };

      const response = await FraudDetectionService.validateTransaction(transactionData);

      if (response.success) {
        setResult(response.data);
        if (onTransactionSubmitted) {
          onTransactionSubmitted(response.data);
        }
      } else {
        setError(response.error);
      }
    } catch (err) {
      setError('Failed to process transaction. Please try again.');
      console.error('Transaction submission error:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      amount: '',
      currency: 'USD',
      merchantName: '',
      merchantId: '',
      type: 'purchase',
      cardNumber: ''
    });
    setResult(null);
    setError('');
  };

  const getRiskLevelClass = (riskLevel) => {
    const classes = {
      LOW: 'risk-low',
      MEDIUM: 'risk-medium', 
      HIGH: 'risk-high',
      CRITICAL: 'risk-critical'
    };
    return classes[riskLevel] || '';
  };

  return (
    <div className="transaction-submission">
      <Card className="transaction-form-card">
        <CardHeader>
          <CardTitle className="transaction-form-title">
            💳 Submit Transaction
          </CardTitle>
          <p className="transaction-form-subtitle">
            Enter transaction details for fraud detection analysis
          </p>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="transaction-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="amount">Amount *</label>
                <input
                  type="number"
                  id="amount"
                  name="amount"
                  value={formData.amount}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  step="0.01"
                  min="0.01"
                  required
                  className="form-input"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="currency">Currency *</label>
                <select
                  id="currency"
                  name="currency"
                  value={formData.currency}
                  onChange={handleInputChange}
                  required
                  className="form-select"
                >
                  {currencies.map(currency => (
                    <option key={currency.code} value={currency.code}>
                      {currency.code} - {currency.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="merchantName">Merchant Name *</label>
                <input
                  type="text"
                  id="merchantName"
                  name="merchantName"
                  value={formData.merchantName}
                  onChange={handleInputChange}
                  placeholder="e.g., Amazon, Starbucks, ATM"
                  required
                  className="form-input"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="merchantId">Merchant ID</label>
                <input
                  type="text"
                  id="merchantId"
                  name="merchantId"
                  value={formData.merchantId}
                  onChange={handleInputChange}
                  placeholder="Optional merchant identifier"
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="type">Transaction Type *</label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  required
                  className="form-select"
                >
                  {transactionTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label htmlFor="cardNumber">Card Last 4 Digits</label>
                <input
                  type="text"
                  id="cardNumber"
                  name="cardNumber"
                  value={formData.cardNumber}
                  onChange={handleInputChange}
                  placeholder="1234"
                  maxLength="4"
                  pattern="[0-9]{4}"
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-actions">
              <button
                type="button"
                onClick={resetForm}
                className="btn btn-secondary"
                disabled={loading}
              >
                Reset
              </button>
              
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <LoadingSpinner size="small" />
                    Processing...
                  </>
                ) : (
                  'Submit Transaction'
                )}
              </button>
            </div>
          </form>

          {error && (
            <Alert className="mt-4 alert-error">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {result && (
            <div className="transaction-result mt-4">
              <div className={`result-card ${getRiskLevelClass(result.validation.riskLevel)}`}>
                <div className="result-header">
                  <h3>
                    {FraudDetectionService.getRiskLevelIcon(result.validation.riskLevel)} 
                    Transaction Analysis Complete
                  </h3>
                  <span className="risk-badge">
                    Risk Level: {result.validation.riskLevel}
                  </span>
                </div>

                <div className="result-details">
                  <div className="detail-item">
                    <span className="label">Amount:</span>
                    <span className="value">
                      {FraudDetectionService.formatCurrency(result.transaction.amount, result.transaction.currency)}
                    </span>
                  </div>
                  
                  <div className="detail-item">
                    <span className="label">Risk Score:</span>
                    <span className="value">{result.validation.riskScore}/100</span>
                  </div>
                  
                  <div className="detail-item">
                    <span className="label">Status:</span>
                    <span className={`status ${result.verification?.status}`}>
                      {result.verification?.status || 'processed'}
                    </span>
                  </div>
                </div>

                {result.validation.triggeredRules.length > 0 && (
                  <div className="triggered-rules">
                    <h4>🚨 Security Alerts:</h4>
                    <ul>
                      {result.validation.triggeredRules.map((rule, index) => (
                        <li key={index} className={`rule-item ${rule.severity.toLowerCase()}`}>
                          <strong>{rule.type}:</strong> {rule.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.verification?.requiresVerification && (
                  <div className="verification-notice">
                    <div className="verification-icon">📧</div>
                    <div className="verification-text">
                      <h4>Email Verification Required</h4>
                      <p>{result.verification.message}</p>
                      {result.verification.expiresAt && (
                        <p className="expiry-time">
                          Expires: {FraudDetectionService.formatDate(result.verification.expiresAt)}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {result.validation.isLegitimate && !result.verification?.requiresVerification && (
                  <div className="success-notice">
                    <div className="success-icon">✅</div>
                    <div className="success-text">
                      <h4>Transaction Approved</h4>
                      <p>Your transaction has been approved and processed successfully.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TransactionSubmission;