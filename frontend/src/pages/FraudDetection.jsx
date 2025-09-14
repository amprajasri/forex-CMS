import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import TransactionSubmission from '../components/fraud/TransactionSubmission';
import TransactionHistory from '../components/fraud/TransactionHistory';
import FraudDetectionDashboard from '../components/fraud/FraudDetectionDashboard';
import './FraudDetection.css';

const FraudDetection = () => {
  const [activeTab, setActiveTab] = useState('submit');
  const [user] = useState(() => {
    // Get user from localStorage or context
    const userData = localStorage.getItem('user');
    return userData ? JSON.parse(userData) : { role: 'USER' };
  });

  const tabs = [
    {
      id: 'submit',
      label: '💳 Submit Transaction',
      component: TransactionSubmission,
      description: 'Submit a new transaction for fraud detection analysis'
    },
    {
      id: 'history',
      label: '📊 Transaction History',
      component: TransactionHistory,
      description: 'View your transaction history with risk analysis'
    }
  ];

  // Add admin dashboard tab for admin users
  if (user.role === 'ADMIN') {
    tabs.push({
      id: 'dashboard',
      label: '🛡️ Fraud Dashboard',
      component: FraudDetectionDashboard,
      description: 'Monitor fraud detection statistics and system performance'
    });
  }

  const handleTransactionSubmitted = (transactionData) => {
    // Switch to history tab to show the new transaction
    if (transactionData.verification?.requiresVerification) {
      // Show a notification about email verification
      const notification = document.createElement('div');
      notification.className = 'transaction-notification';
      notification.innerHTML = `
        <div class="notification-content">
          <div class="notification-icon">📧</div>
          <div class="notification-text">
            <strong>Email Verification Required</strong>
            <p>Please check your email to verify this transaction.</p>
          </div>
          <button class="notification-close">✕</button>
        </div>
      `;
      
      document.body.appendChild(notification);
      
      // Auto-remove notification after 10 seconds
      setTimeout(() => {
        if (document.body.contains(notification)) {
          document.body.removeChild(notification);
        }
      }, 10000);
      
      // Add click listener to close button
      notification.querySelector('.notification-close').addEventListener('click', () => {
        if (document.body.contains(notification)) {
          document.body.removeChild(notification);
        }
      });
    }
    
    // Optionally switch to history tab
    setTimeout(() => {
      setActiveTab('history');
    }, 2000);
  };

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component;

  return (
    <div className="fraud-detection-page">
      <div className="page-header">
        <h1>🛡️ Fraud Detection & Transaction Security</h1>
        <p className="page-description">
          Advanced fraud detection system with real-time risk analysis and email verification
        </p>
      </div>

      <div className="page-navigation">
        <div className="nav-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        
        <div className="tab-description">
          {tabs.find(tab => tab.id === activeTab)?.description}
        </div>
      </div>

      <div className="page-content">
        {activeTab === 'submit' && (
          <TransactionSubmission onTransactionSubmitted={handleTransactionSubmitted} />
        )}
        
        {activeTab === 'history' && (
          <TransactionHistory />
        )}
        
        {activeTab === 'dashboard' && user.role === 'ADMIN' && (
          <FraudDetectionDashboard />
        )}
      </div>

      {/* Feature Overview for new users */}
      {activeTab === 'submit' && (
        <div className="feature-overview">
          <Card className="feature-card">
            <CardHeader>
              <CardTitle>🚀 How Our Fraud Detection Works</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="features-grid">
                <div className="feature-item">
                  <div className="feature-icon">🔍</div>
                  <h4>Real-time Analysis</h4>
                  <p>Every transaction is analyzed instantly using multiple fraud detection algorithms</p>
                </div>
                
                <div className="feature-item">
                  <div className="feature-icon">📊</div>
                  <h4>Risk Scoring</h4>
                  <p>Transactions receive a risk score from 1-100 based on various security factors</p>
                </div>
                
                <div className="feature-item">
                  <div className="feature-icon">📧</div>
                  <h4>Email Verification</h4>
                  <p>High-risk transactions require email verification for additional security</p>
                </div>
                
                <div className="feature-item">
                  <div className="feature-icon">🛡️</div>
                  <h4>Multi-layer Protection</h4>
                  <p>Velocity checks, pattern recognition, and behavioral analysis protect your account</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default FraudDetection;