import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Alert, AlertDescription } from '../ui/alert';
import LoadingSpinner from '../LoadingSpinner';
import FraudDetectionService from '../../services/fraudDetectionService';
import './FraudDetectionDashboard.css';

const FraudDetectionDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState(30);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadFraudStatistics();
    // Auto-refresh every 2 minutes
    const interval = setInterval(() => {
      refreshStats();
    }, 120000);
    
    return () => clearInterval(interval);
  }, [selectedPeriod]);

  const loadFraudStatistics = async () => {
    try {
      const response = await FraudDetectionService.getFraudStatistics(selectedPeriod);
      
      if (response.success) {
        setStats(response.data);
        setError('');
      } else {
        setError(response.error);
      }
    } catch (err) {
      setError('Failed to load fraud statistics');
      console.error('Fraud statistics error:', err);
    } finally {
      setLoading(false);
    }
  };

  const refreshStats = async () => {
    setRefreshing(true);
    await loadFraudStatistics();
    setRefreshing(false);
  };

  const handlePeriodChange = (period) => {
    setSelectedPeriod(period);
    setLoading(true);
  };

  const formatPercentage = (value) => {
    return `${parseFloat(value).toFixed(1)}%`;
  };

  const formatCurrency = (value) => {
    return FraudDetectionService.formatCurrency(value);
  };

  const getRuleEffectivenessColor = (rate) => {
    const numRate = parseFloat(rate);
    if (numRate >= 80) return '#10b981'; // Green
    if (numRate >= 60) return '#f59e0b'; // Yellow
    if (numRate >= 40) return '#f97316'; // Orange
    return '#ef4444'; // Red
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <LoadingSpinner />
        <p>Loading fraud detection statistics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Alert className="dashboard-error">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="fraud-dashboard">
      <div className="dashboard-header">
        <h1>🛡️ Fraud Detection Dashboard</h1>
        <div className="dashboard-controls">
          <div className="period-selector">
            <label>Time Period:</label>
            <select 
              value={selectedPeriod} 
              onChange={(e) => handlePeriodChange(parseInt(e.target.value))}
              className="period-select"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last year</option>
            </select>
          </div>
          
          <button 
            onClick={refreshStats}
            disabled={refreshing}
            className="refresh-button"
          >
            {refreshing ? (
              <>
                <LoadingSpinner size="small" />
                Refreshing...
              </>
            ) : (
              <>
                🔄 Refresh
              </>
            )}
          </button>
        </div>
      </div>

      {stats && (
        <>
          {/* Overview Cards */}
          <div className="overview-grid">
            <Card className="overview-card total-transactions">
              <CardHeader>
                <CardTitle>📊 Total Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="metric-value">{stats.overview.totalTransactions.toLocaleString()}</div>
                <div className="metric-label">Total Volume</div>
                <div className="metric-secondary">
                  {formatCurrency(stats.overview.totalAmount)} processed
                </div>
              </CardContent>
            </Card>

            <Card className="overview-card blocked-transactions">
              <CardHeader>
                <CardTitle>🛑 Blocked Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="metric-value">{stats.overview.blockedTransactions.toLocaleString()}</div>
                <div className="metric-label">{formatPercentage(stats.overview.blockRate)} of total</div>
                <div className="metric-secondary">
                  {formatCurrency(stats.overview.blockedAmount)} prevented
                </div>
              </CardContent>
            </Card>

            <Card className="overview-card pending-verifications">
              <CardHeader>
                <CardTitle>⏳ Pending Verifications</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="metric-value">{stats.overview.pendingVerifications.toLocaleString()}</div>
                <div className="metric-label">Awaiting User Response</div>
                <div className="metric-secondary">
                  Average Risk: {stats.overview.averageRiskScore}
                </div>
              </CardContent>
            </Card>

            <Card className="overview-card fraud-prevention">
              <CardHeader>
                <CardTitle>💰 Fraud Prevention</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="metric-value">{formatCurrency(stats.overview.savedAmount)}</div>
                <div className="metric-label">Potential Losses Prevented</div>
                <div className="metric-secondary">
                  {formatPercentage((stats.overview.savedAmount / stats.overview.totalAmount) * 100)} of volume
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Rule Effectiveness */}
          <div className="dashboard-section">
            <Card className="rules-effectiveness-card">
              <CardHeader>
                <CardTitle>🎯 Rule Effectiveness Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rules-grid">
                  {stats.ruleEffectiveness.map((rule, index) => (
                    <div key={index} className="rule-item">
                      <div className="rule-header">
                        <h4 className="rule-name">{rule.ruleType.replace(/_/g, ' ').toUpperCase()}</h4>
                        <div 
                          className="effectiveness-badge"
                          style={{ 
                            backgroundColor: getRuleEffectivenessColor(rule.effectivenessRate),
                            color: 'white'
                          }}
                        >
                          {formatPercentage(rule.effectivenessRate)}
                        </div>
                      </div>
                      
                      <div className="rule-stats">
                        <div className="rule-stat">
                          <span className="stat-label">Triggered:</span>
                          <span className="stat-value">{rule.triggeredCount.toLocaleString()}</span>
                        </div>
                        <div className="rule-stat">
                          <span className="stat-label">Blocked:</span>
                          <span className="stat-value">{rule.blockedCount.toLocaleString()}</span>
                        </div>
                        <div className="rule-stat">
                          <span className="stat-label">Avg Score:</span>
                          <span className="stat-value">{rule.averageScore}</span>
                        </div>
                      </div>
                      
                      <div className="rule-effectiveness-bar">
                        <div 
                          className="effectiveness-fill"
                          style={{ 
                            width: `${rule.effectivenessRate}%`,
                            backgroundColor: getRuleEffectivenessColor(rule.effectivenessRate)
                          }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Daily Trend */}
          <div className="dashboard-section">
            <Card className="trend-card">
              <CardHeader>
                <CardTitle>📈 Daily Fraud Detection Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="trend-chart">
                  {stats.dailyTrend.slice(0, 14).reverse().map((day, index) => {
                    const maxTransactions = Math.max(...stats.dailyTrend.map(d => d.totalTransactions));
                    const heightPercentage = (day.totalTransactions / maxTransactions) * 100;
                    
                    return (
                      <div key={index} className="trend-bar-container">
                        <div className="trend-bars">
                          <div 
                            className="trend-bar total"
                            style={{ height: `${heightPercentage}%` }}
                            title={`${day.totalTransactions} total transactions`}
                          ></div>
                          <div 
                            className="trend-bar blocked"
                            style={{ 
                              height: `${(day.blockedTransactions / maxTransactions) * 100}%` 
                            }}
                            title={`${day.blockedTransactions} blocked transactions`}
                          ></div>
                        </div>
                        <div className="trend-date">
                          {new Date(day.date).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </div>
                        <div className="trend-stats">
                          <div className="trend-stat-item">
                            <span className="trend-stat-value">{day.totalTransactions}</span>
                            <span className="trend-stat-label">Total</span>
                          </div>
                          <div className="trend-stat-item blocked">
                            <span className="trend-stat-value">{day.blockedTransactions}</span>
                            <span className="trend-stat-label">Blocked</span>
                          </div>
                          <div className="trend-stat-item">
                            <span className="trend-stat-value">{formatPercentage(day.blockRate)}</span>
                            <span className="trend-stat-label">Block Rate</span>
                          </div>
                          <div className="trend-stat-item">
                            <span className="trend-stat-value">{day.averageRiskScore}</span>
                            <span className="trend-stat-label">Avg Risk</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                <div className="trend-legend">
                  <div className="legend-item">
                    <div className="legend-color total"></div>
                    <span>Total Transactions</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color blocked"></div>
                    <span>Blocked Transactions</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="dashboard-section">
            <Card className="quick-actions-card">
              <CardHeader>
                <CardTitle>⚡ Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="quick-actions-grid">
                  <button 
                    className="action-button view-pending"
                    onClick={() => window.open('/admin/verifications', '_blank')}
                  >
                    <div className="action-icon">⏳</div>
                    <div className="action-text">
                      <div className="action-title">View Pending</div>
                      <div className="action-subtitle">{stats.overview.pendingVerifications} verifications</div>
                    </div>
                  </button>
                  
                  <button 
                    className="action-button manage-rules"
                    onClick={() => window.open('/admin/fraud-rules', '_blank')}
                  >
                    <div className="action-icon">⚙️</div>
                    <div className="action-text">
                      <div className="action-title">Manage Rules</div>
                      <div className="action-subtitle">Configure detection rules</div>
                    </div>
                  </button>
                  
                  <button 
                    className="action-button export-data"
                    onClick={() => alert('Export functionality would be implemented here')}
                  >
                    <div className="action-icon">📊</div>
                    <div className="action-text">
                      <div className="action-title">Export Data</div>
                      <div className="action-subtitle">Download reports</div>
                    </div>
                  </button>
                  
                  <button 
                    className="action-button system-health"
                    onClick={() => window.open('/admin/system-health', '_blank')}
                  >
                    <div className="action-icon">🏥</div>
                    <div className="action-text">
                      <div className="action-title">System Health</div>
                      <div className="action-subtitle">Monitor performance</div>
                    </div>
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default FraudDetectionDashboard;