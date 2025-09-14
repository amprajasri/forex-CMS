import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Alert,
  Spinner
} from 'react-bootstrap';
import {
  FaChartLine,
  FaFileAlt,
  FaFilePdf
} from 'react-icons/fa';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import reportService from '../services/reportService';
import { toast } from 'react-toastify';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const Reports = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [transactionTrends, setTransactionTrends] = useState(null);
  const [currencyDistribution, setCurrencyDistribution] = useState(null);
  const [spendingAnalysis, setSpendingAnalysis] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    loadReportData();
    
    // Set up auto-refresh every 30 seconds if enabled
    let refreshInterval;
    if (autoRefresh) {
      refreshInterval = setInterval(() => {
        loadReportData(true); // Silent refresh
      }, 30000);
    }
    
    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  }, [autoRefresh]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadReportData = async (silent = false) => {
    if (!silent) {
      setIsLoading(true);
      setError(null);
    }
    
    try {
      console.log('🔄 Loading report data...');
      const [dashboard, trends, currency, spending] = await Promise.all([
        reportService.getDashboardData('30 days'),
        reportService.getTransactionTrends('30 days'),
        reportService.getCurrencyDistribution(),
        reportService.getSpendingAnalysis('30 days')
      ]);

      console.log('📊 Report data loaded:', { dashboard, trends, currency, spending });
      console.log('📊 Dashboard data structure:', dashboard.data);
      console.log('📊 Trends data structure:', trends.data);
      console.log('📊 Currency data structure:', currency.data);
      console.log('📊 Spending data structure:', spending.data);

      setDashboardData(dashboard.data);
      setTransactionTrends(trends.data);
      setCurrencyDistribution(currency.data);
      setSpendingAnalysis(spending.data);
      setLastUpdated(new Date());
      
      // Check if data has changed (for silent updates)
      if (silent && dashboardData && 
          (dashboardData.totalTransactions !== dashboard.data?.totalTransactions ||
           dashboardData.totalRevenue !== dashboard.data?.totalRevenue)) {
        toast.info('📊 New transaction data detected! Reports updated automatically.');
      }
      
      if (!silent) {
        toast.success('Report data updated successfully');
      }
    } catch (error) {
      console.error('❌ Failed to load report data:', error);
      setError(`Service connection error: ${error.toString()}`);
      if (!silent) {
        toast.error(`Failed to load report data: ${error.toString()}`);
      }
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  };

  const handleRefresh = () => {
    loadReportData();
  };

  const toggleAutoRefresh = () => {
    setAutoRefresh(prev => !prev);
    toast.info(autoRefresh ? 'Auto-refresh disabled' : 'Auto-refresh enabled');
  };

  // Chart data formatting functions
  const getTransactionTrendsData = () => {
    if (!transactionTrends || !Array.isArray(transactionTrends) || transactionTrends.length === 0) return null;
    
    const labels = transactionTrends.map(item => 
      new Date(item.date).toLocaleDateString()
    );
    
    return {
      labels,
      datasets: [
        {
          label: 'Deposits',
          data: transactionTrends.map(item => parseFloat(item.deposits || 0)),
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          tension: 0.1
        },
        {
          label: 'Withdrawals',
          data: transactionTrends.map(item => parseFloat(item.withdrawals || 0)),
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.2)',
          tension: 0.1
        },
        {
          label: 'Exchanges',
          data: transactionTrends.map(item => parseFloat(item.exchanges || 0)),
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.2)',
          tension: 0.1
        }
      ]
    };
  };

  const getCurrencyDistributionData = () => {
    if (!currencyDistribution || !Array.isArray(currencyDistribution) || currencyDistribution.length === 0) return null;
    
    const colors = [
      '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', 
      '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
    ];
    
    return {
      labels: currencyDistribution.map(item => item.currency || item.currency_code || 'Unknown'),
      datasets: [{
        data: currencyDistribution.map(item => parseFloat(item.total_balance || item.balance || 0)),
        backgroundColor: colors.slice(0, currencyDistribution.length),
        borderWidth: 1
      }]
    };
  };

  const getSpendingAnalysisData = () => {
    if (!spendingAnalysis || !Array.isArray(spendingAnalysis) || spendingAnalysis.length === 0) return null;
    
    return {
      labels: spendingAnalysis.map(item => item.category || item.type || 'Unknown'),
      datasets: [{
        label: 'Amount Spent',
        data: spendingAnalysis.map(item => parseFloat(item.total_amount || item.amount || 0)),
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1
      }]
    };
  };

  const handleGeneratePDF = async (reportType) => {
    try {
      setIsLoading(true);
      const result = await reportService.generatePDFReport(reportType, '30 days');
      
      if (result.success) {
        toast.success('PDF report generated successfully');
        await reportService.downloadReport(result.data.fileName);
      }
    } catch (error) {
      toast.error(error.toString());
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading && !dashboardData) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </Container>
    );
  }

  return (
    <Container fluid>
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center">
            <h2>
              <FaChartLine className="me-2" />
              Reports & Analytics
            </h2>
            <div className="d-flex gap-2 align-items-center">
              {lastUpdated && (
                <small className="text-muted me-3">
                  Last updated: {lastUpdated.toLocaleTimeString()}
                </small>
              )}
              <Button 
                variant="outline-primary" 
                size="sm"
                onClick={toggleAutoRefresh}
                className={autoRefresh ? 'active' : ''}
              >
                {autoRefresh ? '🔄 Auto-refresh ON' : '⏸️ Auto-refresh OFF'}
              </Button>
              <Button 
                variant="primary" 
                size="sm"
                onClick={handleRefresh}
                disabled={isLoading}
              >
                {isLoading ? <Spinner animation="border" size="sm" /> : '🔄 Refresh'}
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {error && (
        <Row className="mb-3">
          <Col>
            <Alert variant="danger">{error}</Alert>
          </Col>
        </Row>
      )}

      {dashboardData && (
        <Row className="mb-4">
          <Col md={3}>
            <Card className="bg-primary text-white">
              <Card.Body>
                <h6>Total Transactions</h6>
                <h3>{dashboardData.statistics?.totalTransactions || 0}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="bg-success text-white">
              <Card.Body>
                <h6>Total Balance</h6>
                <h3>${dashboardData.statistics?.totalBalance?.toFixed(2) || '0.00'}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="bg-info text-white">
              <Card.Body>
                <h6>Active Currencies</h6>
                <h3>{dashboardData.statistics?.activeCurrencies || 0}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="bg-warning text-white">
              <Card.Body>
                <h6>Total Deposits</h6>
                <h3>${dashboardData.statistics?.totalDeposits?.toFixed(2) || '0.00'}</h3>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      <Row className="mb-4">
        <Col lg={6}>
          <Card>
            <Card.Header>
              <h5><FaFileAlt className="me-2" />Generate Reports</h5>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Button 
                  variant="outline-primary" 
                  onClick={() => handleGeneratePDF('weekly')}
                  disabled={isLoading}
                >
                  <FaFilePdf className="me-2" />
                  Generate Weekly Report
                </Button>
                <Button 
                  variant="outline-primary" 
                  onClick={() => handleGeneratePDF('monthly')}
                  disabled={isLoading}
                >
                  <FaFilePdf className="me-2" />
                  Generate Monthly Report
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Charts Section */}
      <Row className="mb-4">
        <Col lg={8}>
          <Card>
            <Card.Header>
              <h5><FaChartLine className="me-2" />Transaction Trends (Last 30 Days)</h5>
            </Card.Header>
            <Card.Body style={{ height: '400px' }}>
              {getTransactionTrendsData() ? (
                <Line 
                  data={getTransactionTrendsData()} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'top',
                      },
                      title: {
                        display: true,
                        text: 'Daily Transaction Activity'
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          callback: function(value) {
                            return '$' + value.toFixed(0);
                          }
                        }
                      }
                    }
                  }}
                />
              ) : (
                <div className="d-flex justify-content-center align-items-center h-100">
                  <span className="text-muted">No transaction data available</span>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col lg={4}>
          <Card>
            <Card.Header>
              <h5>Currency Distribution</h5>
            </Card.Header>
            <Card.Body style={{ height: '400px' }}>
              {getCurrencyDistributionData() ? (
                <Doughnut 
                  data={getCurrencyDistributionData()} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'bottom',
                      },
                      title: {
                        display: true,
                        text: 'Balance by Currency'
                      }
                    }
                  }}
                />
              ) : (
                <div className="d-flex justify-content-center align-items-center h-100">
                  <span className="text-muted">No currency data available</span>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="mb-4">
        <Col>
          <Card>
            <Card.Header>
              <h5>Spending Analysis by Category</h5>
            </Card.Header>
            <Card.Body style={{ height: '300px' }}>
              {getSpendingAnalysisData() ? (
                <Bar 
                  data={getSpendingAnalysisData()} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: false,
                      },
                      title: {
                        display: true,
                        text: 'Top Spending Categories (Last 30 Days)'
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          callback: function(value) {
                            return '$' + value.toFixed(0);
                          }
                        }
                      }
                    }
                  }}
                />
              ) : (
                <div className="d-flex justify-content-center align-items-center h-100">
                  <span className="text-muted">No spending data available</span>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Reports;
