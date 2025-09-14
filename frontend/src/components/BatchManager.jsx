import React, { useState, useEffect } from 'react';
import FraudDetectionService from '../services/fraudDetectionService';
import './BatchManager.css';

const BatchManager = () => {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [newBatch, setNewBatch] = useState({
    batchName: '',
    batchDate: '',
    toleranceAmount: 0.01
  });
  const [processData, setProcessData] = useState({
    externalData: '',
    options: {
      dateFrom: '',
      dateTo: '',
      currency: '',
      toleranceAmount: 0.01
    }
  });
  const [filters, setFilters] = useState({
    status: '',
    dateFrom: '',
    dateTo: '',
    limit: 20,
    offset: 0
  });

  useEffect(() => {
    loadBatches();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadBatches = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await FraudDetectionService.getReconciliationBatches(filters);
      if (result.success) {
        setBatches(result.data.batches || []);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to load batches');
      console.error('Batch loading error:', err);
    } finally {
      setLoading(false);
    }
  };

  const createBatch = async () => {
    if (!newBatch.batchName.trim()) {
      alert('Please enter a batch name');
      return;
    }

    try {
      const batchData = {
        ...newBatch,
        batchDate: newBatch.batchDate || new Date().toISOString().split('T')[0]
      };

      const result = await FraudDetectionService.createReconciliationBatch(batchData);
      
      if (result.success) {
        alert('Batch created successfully!');
        setShowCreateModal(false);
        setNewBatch({
          batchName: '',
          batchDate: '',
          toleranceAmount: 0.01
        });
        loadBatches();
      } else {
        alert(`Failed to create batch: ${result.error}`);
      }
    } catch (err) {
      alert('Error creating batch');
      console.error('Create batch error:', err);
    }
  };

  const processBatch = async () => {
    if (!processData.externalData.trim()) {
      alert('Please provide external data for reconciliation');
      return;
    }

    try {
      // Parse external data (assuming JSON format)
      let externalDataArray;
      try {
        externalDataArray = JSON.parse(processData.externalData);
      } catch (e) {
        alert('External data must be valid JSON format');
        return;
      }

      const result = await FraudDetectionService.processReconciliation(
        selectedBatch.id,
        {
          externalData: externalDataArray,
          options: processData.options
        }
      );
      
      if (result.success) {
        alert('Reconciliation processing started!');
        setShowProcessModal(false);
        setProcessData({
          externalData: '',
          options: {
            dateFrom: '',
            dateTo: '',
            currency: '',
            toleranceAmount: 0.01
          }
        });
        loadBatches();
      } else {
        alert(`Failed to process reconciliation: ${result.error}`);
      }
    } catch (err) {
      alert('Error processing reconciliation');
      console.error('Process reconciliation error:', err);
    }
  };

  const deleteBatch = async (batchId) => {
    if (!window.confirm('Are you sure you want to delete this batch? This action cannot be undone.')) {
      return;
    }

    try {
      const result = await FraudDetectionService.deleteBatch(batchId);
      if (result.success) {
        alert('Batch deleted successfully');
        loadBatches();
      } else {
        alert(`Failed to delete batch: ${result.error}`);
      }
    } catch (err) {
      alert('Error deleting batch');
      console.error('Delete batch error:', err);
    }
  };

  const updateBatchStatus = async (batchId, status, notes = '') => {
    try {
      const result = await FraudDetectionService.updateBatch(batchId, { status, notes });
      if (result.success) {
        alert('Batch updated successfully');
        loadBatches();
      } else {
        alert(`Failed to update batch: ${result.error}`);
      }
    } catch (err) {
      alert('Error updating batch');
      console.error('Update batch error:', err);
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
    loadBatches();
  };

  const openProcessModal = (batch) => {
    setSelectedBatch(batch);
    setShowProcessModal(true);
  };

  if (loading) {
    return (
      <div className="batch-manager">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading batches...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="batch-manager">
        <div className="error-container">
          <h3>Error Loading Batches</h3>
          <p>{error}</p>
          <button onClick={loadBatches} className="btn btn-primary">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="batch-manager">
      <div className="batch-header">
        <h2>📦 Batch Management</h2>
        <p>Create, process, and manage reconciliation batches</p>
      </div>

      {/* Actions Bar */}
      <div className="actions-bar">
        <button 
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          ➕ Create New Batch
        </button>
        <button 
          onClick={loadBatches}
          className="btn btn-secondary"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="batch-filters">
        <div className="filter-group">
          <label>Status:</label>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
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
        <button onClick={applyFilters} className="btn btn-primary">
          🔍 Apply Filters
        </button>
      </div>

      {/* Batches List */}
      <div className="batches-container">
        {batches.length === 0 ? (
          <div className="empty-state">
            <h3>No Batches Found</h3>
            <p>Create your first reconciliation batch to get started.</p>
            <button 
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary"
            >
              ➕ Create Batch
            </button>
          </div>
        ) : (
          <div className="batches-grid">
            {batches.map(batch => (
              <div key={batch.id} className="batch-card">
                <div className="batch-card-header">
                  <h3>{batch.batchName}</h3>
                  <span className={`status-badge ${batch.status.toLowerCase()}`}>
                    {FraudDetectionService.getReconciliationStatusIcon(batch.status)} {batch.status}
                  </span>
                </div>
                
                <div className="batch-info">
                  <div className="info-row">
                    <strong>Created:</strong> 
                    <span>{FraudDetectionService.formatDate(batch.createdAt)}</span>
                  </div>
                  <div className="info-row">
                    <strong>Batch Date:</strong> 
                    <span>{batch.batchDate ? new Date(batch.batchDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                  <div className="info-row">
                    <strong>Tolerance:</strong> 
                    <span>{FraudDetectionService.formatCurrency(batch.toleranceAmount || 0)}</span>
                  </div>
                  <div className="info-row">
                    <strong>Records:</strong> 
                    <span>{batch.totalRecords || 0}</span>
                  </div>
                  <div className="info-row">
                    <strong>Matched:</strong> 
                    <span>{batch.matchedRecords || 0}</span>
                  </div>
                  {batch.notes && (
                    <div className="info-row">
                      <strong>Notes:</strong> 
                      <span>{batch.notes}</span>
                    </div>
                  )}
                </div>

                <div className="batch-actions">
                  {batch.status === 'PENDING' && (
                    <button 
                      onClick={() => openProcessModal(batch)}
                      className="btn btn-primary btn-sm"
                    >
                      ⚙️ Process
                    </button>
                  )}
                  
                  {batch.status === 'PROCESSING' && (
                    <button 
                      onClick={() => updateBatchStatus(batch.id, 'FAILED', 'Manually stopped')}
                      className="btn btn-warning btn-sm"
                    >
                      ⏹️ Stop
                    </button>
                  )}

                  <button 
                    onClick={() => alert('View details feature coming soon')}
                    className="btn btn-secondary btn-sm"
                  >
                    👁️ View
                  </button>
                  
                  {batch.status !== 'PROCESSING' && (
                    <button 
                      onClick={() => deleteBatch(batch.id)}
                      className="btn btn-danger btn-sm"
                    >
                      🗑️ Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Batch Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Create New Reconciliation Batch</h3>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="modal-close"
              >
                ✕
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Batch Name *</label>
                <input
                  type="text"
                  value={newBatch.batchName}
                  onChange={(e) => setNewBatch(prev => ({ ...prev, batchName: e.target.value }))}
                  placeholder="Enter batch name"
                />
              </div>
              
              <div className="form-group">
                <label>Batch Date</label>
                <input
                  type="date"
                  value={newBatch.batchDate}
                  onChange={(e) => setNewBatch(prev => ({ ...prev, batchDate: e.target.value }))}
                />
              </div>
              
              <div className="form-group">
                <label>Tolerance Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newBatch.toleranceAmount}
                  onChange={(e) => setNewBatch(prev => ({ ...prev, toleranceAmount: parseFloat(e.target.value) }))}
                  placeholder="0.01"
                />
                <small>Acceptable difference threshold for matching transactions</small>
              </div>
            </div>
            
            <div className="modal-footer">
              <button 
                onClick={() => setShowCreateModal(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button 
                onClick={createBatch}
                className="btn btn-primary"
              >
                Create Batch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Process Batch Modal */}
      {showProcessModal && selectedBatch && (
        <div className="modal-overlay">
          <div className="modal large">
            <div className="modal-header">
              <h3>Process Reconciliation - {selectedBatch.batchName}</h3>
              <button 
                onClick={() => setShowProcessModal(false)}
                className="modal-close"
              >
                ✕
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>External Data (JSON) *</label>
                <textarea
                  rows="8"
                  value={processData.externalData}
                  onChange={(e) => setProcessData(prev => ({ ...prev, externalData: e.target.value }))}
                  placeholder='[{"transactionId": "TXN001", "amount": 100.00, "currency": "USD", "date": "2025-01-01"}]'
                />
                <small>Provide external transaction data in JSON format for reconciliation</small>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Date From</label>
                  <input
                    type="date"
                    value={processData.options.dateFrom}
                    onChange={(e) => setProcessData(prev => ({ 
                      ...prev, 
                      options: { ...prev.options, dateFrom: e.target.value }
                    }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Date To</label>
                  <input
                    type="date"
                    value={processData.options.dateTo}
                    onChange={(e) => setProcessData(prev => ({ 
                      ...prev, 
                      options: { ...prev.options, dateTo: e.target.value }
                    }))}
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Currency</label>
                  <select
                    value={processData.options.currency}
                    onChange={(e) => setProcessData(prev => ({ 
                      ...prev, 
                      options: { ...prev.options, currency: e.target.value }
                    }))}
                  >
                    <option value="">All Currencies</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="JPY">JPY</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Tolerance Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={processData.options.toleranceAmount}
                    onChange={(e) => setProcessData(prev => ({ 
                      ...prev, 
                      options: { ...prev.options, toleranceAmount: parseFloat(e.target.value) }
                    }))}
                  />
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <button 
                onClick={() => setShowProcessModal(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button 
                onClick={processBatch}
                className="btn btn-primary"
              >
                Start Processing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchManager;