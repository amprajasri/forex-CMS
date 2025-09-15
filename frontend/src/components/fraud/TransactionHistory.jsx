import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Alert, AlertDescription } from '../ui/alert';
import LoadingSpinner from '../LoadingSpinner';
import FraudDetectionService from '../../services/fraudDetectionService';
import VerificationStatus from './VerificationStatus';
import './TransactionHistory.css';

const TransactionHistory = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    riskLevel: '',
    dateFrom: '',
    dateTo: '',
    limit: 50,
    offset: 0
  });
  const [pagination, setPagination] = useState({
    total: 0,
    hasNext: false
  });
  const [summary, setSummary] = useState(null);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

  const loadTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const response = await FraudDetectionService.getTransactionHistory(filters);
      
      if (response.success) {
        setTransactions(response.data.transactions);
        setPagination(response.data.pagination);
        setSummary(response.data.summary);
        setError('');
      } else {
        setError(response.error);
      }
    } catch (err) {
      setError('Failed to load transaction history');
      console.error('Transaction history error:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  // Auto-refresh every 60 seconds for pending verifications
  useEffect(() => {
    const interval = setInterval(() => {
      if (transactions.some(t => t.status === 'pending_verification')) {
        loadTransactions();
      }
    }, 60000);
    
    return () => clearInterval(interval);
  }, [transactions, loadTransactions]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      offset: 0 // Reset to first page when filtering
    }));
  };

  const handlePageChange = (newOffset) => {
    setFilters(prev => ({
      ...prev,
      offset: newOffset
    }));
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      riskLevel: '',
      dateFrom: '',
      dateTo: '',
      limit: 50,
      offset: 0
    });
  };

  const showVerificationDetails = (transaction) => {
    if (transaction.verification) {
      setSelectedTransaction(transaction);
      setShowVerificationModal(true);
    }
  };

  const getStatusBadgeClass = (status) => {
    const classes = {
      approved: 'status-approved',
      pending_verification: 'status-pending',
      blocked: 'status-blocked',
      cancelled: 'status-cancelled',
      pending: 'status-pending'
    };
    return classes[status] || 'status-unknown';
  };

  const getStatusIcon = (status) => {
    const icons = {
      approved: '✅',
      pending_verification: '⏳',
      blocked: '🛑',
      cancelled: '🚫',
      pending: '⏳'
    };
    return icons[status] || '❓';
  };

  const getRiskLevelBadge = (riskLevel, riskScore) => {
    return (
      <span 
        className={`risk-badge risk-${riskLevel.toLowerCase()}`}
        style={{ color: FraudDetectionService.getRiskLevelColor(riskLevel) }}
      >
        {FraudDetectionService.getRiskLevelIcon(riskLevel)} {riskLevel} ({riskScore})
      </span>
    );
  };

  return (
    <div className="transaction-history">
      <div className="history-header">
        <h1>📊 Transaction History & Risk Analysis</h1>
        <button 
          onClick={loadTransactions}
          className="refresh-button"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="summary-grid">
          <Card className="summary-card">
            <CardContent>
              <div className="summary-metric">
                <div className="metric-value">{summary.totalTransactions}</div>
                <div className="metric-label">Total Transactions</div>
              </div>
            </CardContent>
          </Card>
          
          {summary.riskDistribution.map((risk, index) => (
            <Card key={index} className={`summary-card risk-${risk.riskLevel.toLowerCase()}`}>
              <CardContent>
                <div className="summary-metric">
                  <div className="metric-value">{risk.count}</div>
                  <div className="metric-label">{risk.riskLevel} Risk</div>
                  <div className="metric-secondary">
                    Avg: {FraudDetectionService.formatCurrency(risk.averageAmount)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Filters */}
      <Card className="filters-card">
        <CardHeader>
          <CardTitle>🔍 Filter Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="filters-grid">
            <div className="filter-group">
              <label>Status:</label>
              <select 
                value={filters.status} 
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="filter-select"
              >
                <option value="">All Statuses</option>
                <option value="approved">Approved</option>
                <option value="pending_verification">Pending Verification</option>
                <option value="blocked">Blocked</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Risk Level:</label>
              <select 
                value={filters.riskLevel} 
                onChange={(e) => handleFilterChange('riskLevel', e.target.value)}
                className="filter-select"
              >
                <option value="">All Risk Levels</option>
                <option value="LOW">Low Risk</option>
                <option value="MEDIUM">Medium Risk</option>
                <option value="HIGH">High Risk</option>
                <option value="CRITICAL">Critical Risk</option>
              </select>
            </div>

            <div className="filter-group">
              <label>From Date:</label>
              <input 
                type="date" 
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                className="filter-input"
              />
            </div>

            <div className="filter-group">
              <label>To Date:</label>
              <input 
                type="date" 
                value={filters.dateTo}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                className="filter-input"
              />
            </div>

            <div className="filter-actions">
              <button 
                onClick={clearFilters}
                className="clear-filters-button"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transaction List */}
      <Card className="transactions-card">
        <CardHeader>
          <CardTitle>
            💳 Transactions 
            {pagination.total > 0 && (
              <span className="transaction-count">({pagination.total} total)</span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="loading-container">
              <LoadingSpinner />
              <p>Loading transactions...</p>
            </div>
          ) : error ? (
            <Alert className="error-alert">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : transactions.length === 0 ? (
            <div className="no-transactions">
              <div className="no-transactions-icon">📭</div>
              <h3>No Transactions Found</h3>
              <p>No transactions match your current filters.</p>
            </div>
          ) : (
            <>
              <div className="transactions-list">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="transaction-item">
                    <div className="transaction-main">
                      <div className="transaction-info">
                        <div className="transaction-amount">
                          {FraudDetectionService.formatCurrency(transaction.amount, transaction.currency)}
                        </div>
                        <div className="transaction-details">
                          <span className="merchant-name">{transaction.merchantName}</span>
                          <span className="transaction-type">{transaction.type}</span>
                          <span className="transaction-date">
                            {FraudDetectionService.formatDate(transaction.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="transaction-risk">
                        {getRiskLevelBadge(transaction.riskLevel, transaction.riskScore)}
                      </div>

                      <div className="transaction-status">
                        <span className={`status-badge ${getStatusBadgeClass(transaction.status)}`}>
                          {getStatusIcon(transaction.status)} {transaction.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="transaction-actions">
                        {transaction.verification && (
                          <button
                            onClick={() => showVerificationDetails(transaction)}
                            className="verification-button"
                          >
                            🔍 View Verification
                          </button>
                        )}
                      </div>
                    </div>

                    {transaction.status === 'blocked' && transaction.blockReason && (
                      <div className="block-reason">
                        <strong>Block Reason:</strong> {transaction.blockReason}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Pagination */}
              <div className="pagination">
                <div className="pagination-info">
                  Showing {filters.offset + 1} to {Math.min(filters.offset + filters.limit, pagination.total)} of {pagination.total} transactions
                </div>
                
                <div className="pagination-controls">
                  <button
                    onClick={() => handlePageChange(Math.max(0, filters.offset - filters.limit))}
                    disabled={filters.offset === 0}
                    className="pagination-button"
                  >
                    Previous
                  </button>
                  
                  <span className="page-indicator">
                    Page {Math.floor(filters.offset / filters.limit) + 1} of {Math.ceil(pagination.total / filters.limit)}
                  </span>
                  
                  <button
                    onClick={() => handlePageChange(filters.offset + filters.limit)}
                    disabled={!pagination.hasNext}
                    className="pagination-button"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Verification Modal */}
      {showVerificationModal && selectedTransaction && (
        <div className="modal-overlay" onClick={() => setShowVerificationModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Email Verification Details</h3>
              <button 
                onClick={() => setShowVerificationModal(false)}
                className="modal-close"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <VerificationStatus 
                verificationId={selectedTransaction.verification.id}
                onStatusUpdate={() => {
                  loadTransactions(); // Refresh the list when status updates
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionHistory;