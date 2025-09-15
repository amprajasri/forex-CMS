import React, { useState, useEffect } from 'react';
import FraudDetectionService from '../services/fraudDetectionService';
import './ReconciliationDashboard.css';

const ReconciliationDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [batches, setBatches] = useState([]);
  const [records, setRecords] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [filters, setFilters] = useState({
    status: '',
    dateFrom: '',
    dateTo: '',
    limit: 10,
    offset: 0
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);

    try {
      const [statsResult, batchesResult, recordsResult] = await Promise.all([
        FraudDetectionService.getReconciliationStatistics(),
        FraudDetectionService.getReconciliationBatches({ limit: 10 }),
        FraudDetectionService.getReconciliationRecords({ limit: 10 })
      ]);

      if (statsResult.success) {
        setStats(statsResult.data);
      }

      if (batchesResult.success) {
        setBatches(batchesResult.data.batches || []);
      }

      if (recordsResult.success) {
        setRecords(recordsResult.data.records || []);
      }
    } catch (err) {
      setError('Failed to load dashboard data');
      console.error('Dashboard loading error:', err);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = () => {
    loadDashboardData();
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value,
      offset: 0 // Reset pagination when filters change
    }));
  };

  const loadFilteredData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'batches') {
        const result = await FraudDetectionService.getReconciliationBatches(filters);
        if (result.success) {
          setBatches(result.data.batches || []);
        }
      } else if (activeTab === 'records') {
        const result = await FraudDetectionService.getReconciliationRecords(filters);
        if (result.success) {
          setRecords(result.data.records || []);
        }
      }
    } catch (err) {
      setError('Failed to load filtered data');
    } finally {
      setLoading(false);
    }
  };

  const startAutoReconciliation = async () => {
    try {
      const result = await FraudDetectionService.autoReconcile({
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo
      });

      if (result.success) {
        alert('Auto reconciliation started successfully!');
        refreshData();
      } else {
        alert(`Failed to start auto reconciliation: ${result.error}`);
      }
    } catch (err) {
      alert('Error starting auto reconciliation');
    }
  };

  const deleteBatch = async (batchId) => {
    if (!window.confirm('Are you sure you want to delete this batch?')) {
      return;
    }

    try {
      const result = await FraudDetectionService.deleteBatch(batchId);
      if (result.success) {
        alert('Batch deleted successfully');
        refreshData();
      } else {
        alert(`Failed to delete batch: ${result.error}`);
      }
    } catch (err) {
      alert('Error deleting batch');
    }
  };

  if (loading && !stats) {
    return (
      <div className="reconciliation-dashboard">
        <div className="dashboard-loading">
          <div className="loading-spinner"></div>
          <p>Loading reconciliation dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="reconciliation-dashboard">
        <div className="dashboard-error">
          <h3>Error Loading Dashboard</h3>
          <p>{error}</p>
          <button onClick={refreshData} className="btn btn-primary">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="reconciliation-dashboard">
      <div className="dashboard-header">
        <div className="header-content">
          <h2>📊 Reconciliation Dashboard</h2>
          <p>Monitor and manage transaction reconciliation processes</p>
        </div>
        <div className="header-actions">
          <button onClick={refreshData} className="btn btn-secondary">
            🔄 Refresh
          </button>
          <button onClick={startAutoReconciliation} className="btn btn-primary">
            ⚡ Auto Reconcile
          </button>
        </div>
      </div>

      {/* Statistics Overview */}
      {stats && (
        <div className="stats-overview">
          <div className="stat-card">
            <div className="stat-icon">📈</div>
            <div className="stat-content">
              <h3>{stats.totalBatches || 0}</h3>
              <p>Total Batches</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-content">
              <h3>{stats.matchedRecords || 0}</h3>
              <p>Matched Records</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⚠️</div>
            <div className="stat-content">
              <h3>{stats.discrepancies || 0}</h3>
              <p>Discrepancies</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">❓</div>
            <div className="stat-content">
              <h3>{stats.unmatchedRecords || 0}</h3>
              <p>Unmatched</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-content">
              <h3>{FraudDetectionService.formatCurrency(stats.totalAmount || 0)}</h3>
              <p>Total Amount</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📊</div>
            <div className="stat-content">
              <h3>{Math.round((stats.matchRate || 0) * 100)}%</h3>
              <p>Match Rate</p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="dashboard-navigation">
        <button
          className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📈 Overview
        </button>
        <button
          className={`nav-tab ${activeTab === 'batches' ? 'active' : ''}`}
          onClick={() => setActiveTab('batches')}
        >
          📦 Batches
        </button>
        <button
          className={`nav-tab ${activeTab === 'records' ? 'active' : ''}`}
          onClick={() => setActiveTab('records')}
        >
          📋 Records
        </button>
        <button
          className={`nav-tab ${activeTab === 'discrepancies' ? 'active' : ''}`}
          onClick={() => setActiveTab('discrepancies')}
        >
          ⚠️ Discrepancies
        </button>
      </div>

      {/* Filters */}
      {(activeTab === 'batches' || activeTab === 'records') && (
        <div className="dashboard-filters">
          <div className="filter-group">
            <label>Status:</label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {activeTab === 'batches' ? (
                <>
                  <option value="PENDING">Pending</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="FAILED">Failed</option>
                </>
              ) : (
                <>
                  <option value="MATCHED">Matched</option>
                  <option value="UNMATCHED">Unmatched</option>
                  <option value="DISCREPANCY">Discrepancy</option>
                  <option value="RESOLVED">Resolved</option>
                </>
              )}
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
          <button onClick={loadFilteredData} className="btn btn-primary">
            🔍 Apply Filters
          </button>
        </div>
      )}

      {/* Content Area */}
      <div className="dashboard-content">
        {activeTab === 'overview' && (
          <div className="overview-content">
            <div className="recent-activity">
              <h3>Recent Batches</h3>
              {batches.slice(0, 5).map(batch => (
                <div key={batch.id} className="activity-item">
                  <div className="activity-info">
                    <span className="activity-name">{batch.batchName}</span>
                    <span className="activity-date">
                      {FraudDetectionService.formatDate(batch.createdAt)}
                    </span>
                  </div>
                  <span className={`status-badge ${batch.status.toLowerCase()}`}>
                    {FraudDetectionService.getReconciliationStatusIcon(batch.status)} {batch.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'batches' && (
          <div className="batches-content">
            <div className="content-header">
              <h3>Reconciliation Batches</h3>
              <button className="btn btn-primary">
                ➕ New Batch
              </button>
            </div>
            <div className="batches-list">
              {batches.map(batch => (
                <div key={batch.id} className="batch-card">
                  <div className="batch-header">
                    <h4>{batch.batchName}</h4>
                    <span className={`status-badge ${batch.status.toLowerCase()}`}>
                      {FraudDetectionService.getReconciliationStatusIcon(batch.status)} {batch.status}
                    </span>
                  </div>
                  <div className="batch-details">
                    <div className="detail-item">
                      <strong>Created:</strong> {FraudDetectionService.formatDate(batch.createdAt)}
                    </div>
                    <div className="detail-item">
                      <strong>Records:</strong> {batch.totalRecords || 0}
                    </div>
                    <div className="detail-item">
                      <strong>Matched:</strong> {batch.matchedRecords || 0}
                    </div>
                    <div className="detail-item">
                      <strong>Tolerance:</strong> {FraudDetectionService.formatCurrency(batch.toleranceAmount || 0)}
                    </div>
                  </div>
                  <div className="batch-actions">
                    <button className="btn btn-sm btn-secondary">
                      👁️ View
                    </button>
                    <button className="btn btn-sm btn-primary">
                      ⚙️ Process
                    </button>
                    <button 
                      className="btn btn-sm btn-danger"
                      onClick={() => deleteBatch(batch.id)}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'records' && (
          <div className="records-content">
            <h3>Reconciliation Records</h3>
            <div className="records-table">
              <table>
                <thead>
                  <tr>
                    <th>Transaction ID</th>
                    <th>Internal Amount</th>
                    <th>External Amount</th>
                    <th>Currency</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(record => (
                    <tr key={record.id}>
                      <td>{record.transactionId}</td>
                      <td>{FraudDetectionService.formatCurrency(record.internalAmount)}</td>
                      <td>{FraudDetectionService.formatCurrency(record.externalAmount)}</td>
                      <td>{record.currency}</td>
                      <td>
                        <span className={`status-badge ${record.status.toLowerCase()}`}>
                          {FraudDetectionService.getReconciliationStatusIcon(record.status)} {record.status}
                        </span>
                      </td>
                      <td>{FraudDetectionService.formatDate(record.transactionDate)}</td>
                      <td>
                        <button className="btn btn-sm btn-secondary">
                          👁️ View
                        </button>
                        {record.status === 'DISCREPANCY' && (
                          <button className="btn btn-sm btn-warning">
                            🔧 Resolve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'discrepancies' && (
          <div className="discrepancies-content">
            <h3>Reconciliation Discrepancies</h3>
            <p>View and resolve transaction discrepancies here.</p>
            {/* This would show filtered records with status === 'DISCREPANCY' */}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReconciliationDashboard;