import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3006';

class FraudDetectionService {
  // Get authentication header with JWT token
  static getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  // Validate transaction with fraud detection
  static async validateTransaction(transactionData) {
    try {
      // Gather device and location info
      const enhancedData = {
        ...transactionData,
        deviceInfo: await this.getDeviceInfo(),
        userIp: await this.getUserIP(),
        location: await this.getLocationInfo()
      };

      const response = await axios.post(
        `${API_BASE_URL}/api/enhanced-reconciliation/validate-transaction`,
        enhancedData,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Transaction validation failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Validation failed',
        details: error.response?.data
      };
    }
  }

  // Get user's transaction history with risk analysis
  static async getTransactionHistory(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.riskLevel) params.append('riskLevel', filters.riskLevel);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.offset) params.append('offset', filters.offset);

      const response = await axios.get(
        `${API_BASE_URL}/api/enhanced-reconciliation/transactions?${params}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      console.error('Failed to get transaction history:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load transactions'
      };
    }
  }

  // Get pending verifications
  static async getPendingVerifications() {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/verification/pending`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to get pending verifications:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load verifications'
      };
    }
  }

  // Get verification status
  static async getVerificationStatus(verificationId) {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/verification/status/${verificationId}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data.verification
      };
    } catch (error) {
      console.error('Failed to get verification status:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load verification status'
      };
    }
  }

  // Resend verification email
  static async resendVerificationEmail(verificationId) {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/verification/resend/${verificationId}`,
        {},
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        message: response.data.message
      };
    } catch (error) {
      console.error('Failed to resend verification email:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to resend email'
      };
    }
  }

  // Cancel verification
  static async cancelVerification(verificationId) {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/verification/cancel/${verificationId}`,
        {},
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        message: response.data.message
      };
    } catch (error) {
      console.error('Failed to cancel verification:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to cancel verification'
      };
    }
  }

  // Get fraud statistics (Admin only)
  static async getFraudStatistics(period = 30) {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/enhanced-reconciliation/fraud-statistics?period=${period}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      console.error('Failed to get fraud statistics:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load statistics'
      };
    }
  }

  // Update fraud rules (Admin only)
  static async updateFraudRule(ruleData) {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/enhanced-reconciliation/fraud-rules`,
        ruleData,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to update fraud rule:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update rule'
      };
    }
  }

  // Helper method to get device information
  static async getDeviceInfo() {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      screenResolution: `${window.screen.width}x${window.screen.height}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      cookieEnabled: navigator.cookieEnabled,
      onlineStatus: navigator.onLine
    };
  }

  // Helper method to get user IP (using external service)
  static async getUserIP() {
    try {
      const response = await axios.get('https://api.ipify.org?format=json');
      return response.data.ip;
    } catch (error) {
      console.warn('Failed to get user IP:', error);
      return 'unknown';
    }
  }

  // Helper method to get location info (if geolocation is available)
  static async getLocationInfo() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({
          country: 'unknown',
          city: 'unknown',
          latitude: null,
          longitude: null
        });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          console.warn('Geolocation failed:', error);
          resolve({
            country: 'unknown',
            city: 'unknown',
            latitude: null,
            longitude: null,
            error: error.message
          });
        },
        { timeout: 5000, enableHighAccuracy: false }
      );
    });
  }

  // Helper method to format currency
  static formatCurrency(amount, currency = 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  }

  // Helper method to get risk level color
  static getRiskLevelColor(riskLevel) {
    const colors = {
      LOW: '#28a745',      // Green
      MEDIUM: '#ffc107',   // Yellow
      HIGH: '#fd7e14',     // Orange
      CRITICAL: '#dc3545'  // Red
    };
    return colors[riskLevel] || '#6c757d';
  }

  // Helper method to get risk level icon
  static getRiskLevelIcon(riskLevel) {
    const icons = {
      LOW: '🟢',
      MEDIUM: '🟡',
      HIGH: '🟠',
      CRITICAL: '🔴'
    };
    return icons[riskLevel] || '⚪';
  }

  // Helper method to format date
  static formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // ===== RECONCILIATION SERVICE METHODS =====

  // Get all reconciliation batches
  static async getReconciliationBatches(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.offset) params.append('offset', filters.offset);

      const response = await axios.get(
        `${API_BASE_URL}/api/reconciliation/batches?${params}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to get reconciliation batches:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load batches'
      };
    }
  }

  // Create new reconciliation batch
  static async createReconciliationBatch(batchData) {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/reconciliation/batches`,
        batchData,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to create reconciliation batch:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create batch'
      };
    }
  }

  // Get specific batch details
  static async getBatchById(batchId) {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/reconciliation/batches/${batchId}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to get batch details:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load batch'
      };
    }
  }

  // Update reconciliation batch
  static async updateBatch(batchId, updateData) {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/reconciliation/batches/${batchId}`,
        updateData,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to update batch:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update batch'
      };
    }
  }

  // Delete reconciliation batch
  static async deleteBatch(batchId) {
    try {
      await axios.delete(
        `${API_BASE_URL}/api/reconciliation/batches/${batchId}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        message: 'Batch deleted successfully'
      };
    } catch (error) {
      console.error('Failed to delete batch:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to delete batch'
      };
    }
  }

  // Process reconciliation for a batch
  static async processReconciliation(batchId, processData) {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/reconciliation/batches/${batchId}/process`,
        processData,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to process reconciliation:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to process reconciliation'
      };
    }
  }

  // Get reconciliation records for a batch
  static async getBatchRecords(batchId, filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.discrepancyType) params.append('discrepancyType', filters.discrepancyType);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.offset) params.append('offset', filters.offset);

      const response = await axios.get(
        `${API_BASE_URL}/api/reconciliation/batches/${batchId}/records?${params}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to get batch records:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load records'
      };
    }
  }

  // Get all reconciliation records
  static async getReconciliationRecords(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.currency) params.append('currency', filters.currency);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.minAmount) params.append('minAmount', filters.minAmount);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.offset) params.append('offset', filters.offset);

      const response = await axios.get(
        `${API_BASE_URL}/api/reconciliation/records?${params}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to get reconciliation records:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load records'
      };
    }
  }

  // Get specific record details
  static async getRecordById(recordId) {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/reconciliation/records/${recordId}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to get record details:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load record'
      };
    }
  }

  // Update reconciliation record
  static async updateRecord(recordId, updateData) {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/reconciliation/records/${recordId}`,
        updateData,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to update record:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update record'
      };
    }
  }

  // Resolve discrepancy
  static async resolveDiscrepancy(recordId, resolutionData) {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/reconciliation/records/${recordId}/resolve`,
        resolutionData,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to resolve discrepancy:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to resolve discrepancy'
      };
    }
  }

  // Get unmatched transactions
  static async getUnmatchedRecords(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.currency) params.append('currency', filters.currency);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.minAmount) params.append('minAmount', filters.minAmount);
      if (filters.limit) params.append('limit', filters.limit);

      const response = await axios.get(
        `${API_BASE_URL}/api/reconciliation/unmatched?${params}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to get unmatched records:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load unmatched records'
      };
    }
  }

  // Start auto reconciliation
  static async autoReconcile(options = {}) {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/reconciliation/auto-reconcile`,
        options,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to start auto reconciliation:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to start auto reconciliation'
      };
    }
  }

  // Get reconciliation statistics
  static async getReconciliationStatistics(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);

      const response = await axios.get(
        `${API_BASE_URL}/api/reconciliation/statistics?${params}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to get reconciliation statistics:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load statistics'
      };
    }
  }

  // Get unreconciled transactions
  static async getUnreconciledTransactions(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.currency) params.append('currency', filters.currency);
      if (filters.limit) params.append('limit', filters.limit);

      const response = await axios.get(
        `${API_BASE_URL}/api/reconciliation/unreconciled-transactions?${params}`,
        { headers: this.getAuthHeaders() }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Failed to get unreconciled transactions:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to load unreconciled transactions'
      };
    }
  }

  // Helper method to get status color for reconciliation
  static getReconciliationStatusColor(status) {
    const colors = {
      PENDING: '#ffc107',     // Yellow
      PROCESSING: '#17a2b8',  // Cyan
      COMPLETED: '#28a745',   // Green
      FAILED: '#dc3545',      // Red
      MATCHED: '#28a745',     // Green
      UNMATCHED: '#6c757d',   // Gray
      DISCREPANCY: '#fd7e14', // Orange
      RESOLVED: '#28a745'     // Green
    };
    return colors[status] || '#6c757d';
  }

  // Helper method to get status icon for reconciliation
  static getReconciliationStatusIcon(status) {
    const icons = {
      PENDING: '⏳',
      PROCESSING: '⚙️',
      COMPLETED: '✅',
      FAILED: '❌',
      MATCHED: '✅',
      UNMATCHED: '❓',
      DISCREPANCY: '⚠️',
      RESOLVED: '✅'
    };
    return icons[status] || '⚪';
  }

  // Helper method to format reconciliation amount with discrepancy
  static formatReconciliationAmount(record) {
    const { internalAmount, externalAmount, currency = 'USD' } = record;
    const internal = this.formatCurrency(internalAmount, currency);
    const external = this.formatCurrency(externalAmount, currency);
    
    if (internalAmount === externalAmount) {
      return internal;
    }
    
    const difference = Math.abs(internalAmount - externalAmount);
    const diffFormatted = this.formatCurrency(difference, currency);
    
    return `${internal} / ${external} (Δ${diffFormatted})`;
  }
}

export default FraudDetectionService;