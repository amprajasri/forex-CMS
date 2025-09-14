import React, { useState, useEffect } from 'react';
import FraudDetectionService from '../services/fraudDetectionService';
import './DiscrepancyResolver.css';

const DiscrepancyResolver = () => {
  const [discrepancies, setDiscrepancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolutionData, setResolutionData] = useState({
    status: 'RESOLVED',
    notes: ''
  });
  const [filters, setFilters] = useState({
    status: 'DISCREPANCY',
    currency: '',
    dateFrom: '',
    dateTo: '',
    minAmount: '',
    limit: 50,
    offset: 0
  });
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    resolved: 0,
    totalAmount: 0
  });

  useEffect(() => {
    loadDiscrepancies();
    loadStats();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadDiscrepancies = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await FraudDetectionService.getReconciliationRecords({
        ...filters,
        status: 'DISCREPANCY'
      });
      
      if (result.success) {
        setDiscrepancies(result.data.records || []);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to load discrepancies');
      console.error('Discrepancy loading error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const [discrepancyResult, resolvedResult] = await Promise.all([
        FraudDetectionService.getReconciliationRecords({ status: 'DISCREPANCY', limit: 1000 }),
        FraudDetectionService.getReconciliationRecords({ status: 'RESOLVED', limit: 1000 })
      ]);

      const discrepancyRecords = discrepancyResult.success ? discrepancyResult.data.records || [] : [];
      const resolvedRecords = resolvedResult.success ? resolvedResult.data.records || [] : [];

      const totalDiscrepancyAmount = discrepancyRecords.reduce((sum, record) => {
        const diff = Math.abs((record.internalAmount || 0) - (record.externalAmount || 0));
        return sum + diff;
      }, 0);

      setStats({
        total: discrepancyRecords.length + resolvedRecords.length,
        pending: discrepancyRecords.length,
        resolved: resolvedRecords.length,
        totalAmount: totalDiscrepancyAmount
      });
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  const resolveDiscrepancy = async () => {
    if (!selectedRecord || !resolutionData.notes.trim()) {
      alert('Please provide resolution notes');
      return;
    }

    try {
      const result = await FraudDetectionService.resolveDiscrepancy(
        selectedRecord.id,
        {
          resolution: { status: resolutionData.status },
          notes: resolutionData.notes
        }
      );

      if (result.success) {
        alert('Discrepancy resolved successfully!');
        setShowResolveModal(false);
        setSelectedRecord(null);
        setResolutionData({ status: 'RESOLVED', notes: '' });
        loadDiscrepancies();
        loadStats();
      } else {
        alert(`Failed to resolve discrepancy: ${result.error}`);
      }
    } catch (err) {
      alert('Error resolving discrepancy');
      console.error('Resolve discrepancy error:', err);
    }
  };

  const updateRecord = async (recordId, updateData) => {
    try {
      const result = await FraudDetectionService.updateRecord(recordId, updateData);
      if (result.success) {
        alert('Record updated successfully');
        loadDiscrepancies();
        loadStats();
      } else {
        alert(`Failed to update record: ${result.error}`);
      }
    } catch (err) {
      alert('Error updating record');
      console.error('Update record error:', err);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value,
      offset: 0
    }));
  };

  const applyFilters = () => {
    loadDiscrepancies();
  };

  const openResolveModal = (record) => {
    setSelectedRecord(record);
    setShowResolveModal(true);
  };

  const getDiscrepancyType = (record) => {
    const internal = record.internalAmount || 0;
    const external = record.externalAmount || 0;
    
    if (internal > external) {
      return { type: 'AMOUNT_HIGHER', description: 'Internal amount higher than external' };
    } else if (internal < external) {
      return { type: 'AMOUNT_LOWER', description: 'Internal amount lower than external' };
    } else if (internal === 0 && external > 0) {
      return { type: 'MISSING_INTERNAL', description: 'Missing internal transaction' };
    } else if (external === 0 && internal > 0) {
      return { type: 'MISSING_EXTERNAL', description: 'Missing external transaction' };
    }
    return { type: 'OTHER', description: 'Other discrepancy' };
  };

  const getDiscrepancyAmount = (record) => {
    return Math.abs((record.internalAmount || 0) - (record.externalAmount || 0));
  };

  const getDiscrepancySeverity = (record) => {
    const discrepancyAmount = getDiscrepancyAmount(record);
    const maxAmount = Math.max(record.internalAmount || 0, record.externalAmount || 0);
    
    if (maxAmount === 0) return 'HIGH';
    
    const percentage = (discrepancyAmount / maxAmount) * 100;
    
    if (percentage > 50) return 'CRITICAL';
    if (percentage > 20) return 'HIGH';
    if (percentage > 5) return 'MEDIUM';
    return 'LOW';
  };

  if (loading) {
    return (
      <div className="discrepancy-resolver">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading discrepancies...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="discrepancy-resolver">
        <div className="error-container">
          <h3>Error Loading Discrepancies</h3>
          <p>{error}</p>
          <button onClick={loadDiscrepancies} className="btn btn-primary">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="discrepancy-resolver">
      <div className="resolver-header">
        <h2>⚠️ Discrepancy Resolution</h2>
        <p>Review and resolve transaction discrepancies</p>
      </div>

      {/* Statistics */}
      <div className="discrepancy-stats">
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <h3>{stats.total}</h3>
            <p>Total Discrepancies</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⏳</div>
          <div className="stat-content">
            <h3>{stats.pending}</h3>
            <p>Pending Resolution</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <h3>{stats.resolved}</h3>
            <p>Resolved</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-content">
            <h3>{FraudDetectionService.formatCurrency(stats.totalAmount)}</h3>
            <p>Total Variance</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="discrepancy-filters">
        <div className="filter-group">
          <label>Currency:</label>
          <select
            value={filters.currency}
            onChange={(e) => handleFilterChange('currency', e.target.value)}
          >
            <option value="">All Currencies</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
            <option value="JPY">JPY</option>
          </select>
        </div>
        <div className="filter-group">
          <label>From:</label>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label>To:</label>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => handleFilterChange('dateTo', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label>Min Amount:</label>
          <input
            type="number"
            step="0.01"
            value={filters.minAmount}
            onChange={(e) => handleFilterChange('minAmount', e.target.value)}
            placeholder="0.00"
          />
        </div>
        <button onClick={applyFilters} className="btn btn-primary">
          🔍 Apply Filters
        </button>
      </div>

      {/* Discrepancies List */}
      <div className="discrepancies-container">
        {discrepancies.length === 0 ? (
          <div className="empty-state">
            <h3>🎉 No Discrepancies Found</h3>
            <p>All transactions are properly reconciled!</p>
          </div>
        ) : (
          <div className="discrepancies-list">
            <div className="list-header">
              <h3>Discrepancies ({discrepancies.length})</h3>
              <button onClick={loadDiscrepancies} className="btn btn-secondary">
                🔄 Refresh
              </button>
            </div>
            
            {discrepancies.map(record => {
              const discrepancyInfo = getDiscrepancyType(record);
              const discrepancyAmount = getDiscrepancyAmount(record);
              const severity = getDiscrepancySeverity(record);
              
              return (
                <div key={record.id} className="discrepancy-card">
                  <div className="discrepancy-header">
                    <div className="transaction-info">
                      <h4>Transaction ID: {record.transactionId}</h4>
                      <span className={`severity-badge ${severity.toLowerCase()}`}>
                        {severity} SEVERITY
                      </span>
                    </div>
                    <div className="discrepancy-amount">
                      <strong>{FraudDetectionService.formatCurrency(discrepancyAmount, record.currency)}</strong>
                      <span>Variance</span>
                    </div>
                  </div>
                  
                  <div className="discrepancy-details">
                    <div className="amount-comparison">
                      <div className="amount-item">
                        <label>Internal Amount:</label>
                        <span className="amount internal">
                          {FraudDetectionService.formatCurrency(record.internalAmount, record.currency)}
                        </span>
                      </div>
                      <div className="vs-separator">VS</div>
                      <div className="amount-item">
                        <label>External Amount:</label>
                        <span className="amount external">
                          {FraudDetectionService.formatCurrency(record.externalAmount, record.currency)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="discrepancy-info">
                      <div className="info-row">
                        <strong>Type:</strong>
                        <span className="discrepancy-type">{discrepancyInfo.description}</span>
                      </div>
                      <div className="info-row">
                        <strong>Date:</strong>
                        <span>{FraudDetectionService.formatDate(record.transactionDate)}</span>
                      </div>
                      <div className="info-row">
                        <strong>Currency:</strong>
                        <span>{record.currency}</span>
                      </div>
                      {record.merchantName && (
                        <div className="info-row">
                          <strong>Merchant:</strong>
                          <span>{record.merchantName}</span>
                        </div>
                      )}
                      {record.notes && (
                        <div className="info-row">
                          <strong>Notes:</strong>
                          <span>{record.notes}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="discrepancy-actions">
                    <button 
                      onClick={() => openResolveModal(record)}
                      className="btn btn-primary"
                    >
                      🔧 Resolve Discrepancy
                    </button>
                    <button 
                      onClick={() => updateRecord(record.id, { status: 'UNMATCHED', notes: 'Marked as unmatched for review' })}
                      className="btn btn-warning"
                    >
                      ❓ Mark Unmatched
                    </button>
                    <button 
                      onClick={() => alert('View details feature coming soon')}
                      className="btn btn-secondary"
                    >
                      👁️ View Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Resolve Modal */}
      {showResolveModal && selectedRecord && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Resolve Discrepancy</h3>
              <button 
                onClick={() => setShowResolveModal(false)}
                className="modal-close"
              >
                ✕
              </button>
            </div>
            
            <div className="modal-body">
              <div className="resolution-summary">
                <h4>Transaction: {selectedRecord.transactionId}</h4>
                <div className="summary-amounts">
                  <span className="internal-amount">
                    Internal: {FraudDetectionService.formatCurrency(selectedRecord.internalAmount, selectedRecord.currency)}
                  </span>
                  <span className="external-amount">
                    External: {FraudDetectionService.formatCurrency(selectedRecord.externalAmount, selectedRecord.currency)}
                  </span>
                  <span className="variance">
                    Variance: {FraudDetectionService.formatCurrency(getDiscrepancyAmount(selectedRecord), selectedRecord.currency)}
                  </span>
                </div>
              </div>
              
              <div className="form-group">
                <label>Resolution Status *</label>
                <select
                  value={resolutionData.status}
                  onChange={(e) => setResolutionData(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="RESOLVED">Resolved</option>
                  <option value="ACCEPTED">Accepted (External Correct)</option>
                  <option value="REJECTED">Rejected (Internal Correct)</option>
                </select>
              </div>
              
              <div className="form-group">
                <label>Resolution Notes *</label>
                <textarea
                  rows="4"
                  value={resolutionData.notes}
                  onChange={(e) => setResolutionData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Explain how this discrepancy was resolved, including any actions taken..."
                />
                <small>Provide detailed notes about the resolution for audit purposes</small>
              </div>
            </div>
            
            <div className="modal-footer">
              <button 
                onClick={() => setShowResolveModal(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button 
                onClick={resolveDiscrepancy}
                className="btn btn-primary"
              >
                Resolve Discrepancy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DiscrepancyResolver;