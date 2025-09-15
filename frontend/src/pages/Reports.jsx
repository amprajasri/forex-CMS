import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Alert,
  Spinner,
  Badge
} from 'react-bootstrap';
import {
  FaChartLine,
  FaFileAlt,
  FaFilePdf,
  FaDownload,
  FaSync,
  FaMoneyBillWave,
  FaCoins,
  FaExchangeAlt,
  FaCreditCard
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
          tension: 0.1,
          fill: true
        },
        {
          label: 'Withdrawals',
          data: transactionTrends.map(item => parseFloat(item.withdrawals || 0)),
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.2)',
          tension: 0.1,
          fill: true
        },
        {
          label: 'Exchanges',
          data: transactionTrends.map(item => parseFloat(item.exchanges || 0)),
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.2)',
          tension: 0.1,
          fill: true
        }
      ]
    };
  };

  const getCurrencyDistributionData = () => {
    if (!currencyDistribution || !Array.isArray(currencyDistribution) || currencyDistribution.length === 0) return null;
    
    const colors = [
      '#4ecdc4', '#45b7d1', '#4ecdc4', '#96ceb4', 
      '#feca57', '#ff9ff3', '#54a0ff', '#5f27cd'
    ];
    
    return {
      labels: currencyDistribution.map(item => item.currency || item.currency_code || 'Unknown'),
      datasets: [{
        data: currencyDistribution.map(item => parseFloat(item.total_balance || item.balance || 0)),
        backgroundColor: colors.slice(0, currencyDistribution.length),
        borderWidth: 0,
        borderRadius: 6,
        hoverOffset: 12
      }]
    };
  };

  const getSpendingAnalysisData = () => {
    if (!spendingAnalysis || !Array.isArray(spendingAnalysis) || spendingAnalysis.length === 0) return null;
    
    const colors = [
      'rgba(78, 205, 196, 0.8)',
      'rgba(69, 183, 209, 0.8)',
      'rgba(150, 206, 180, 0.8)',
      'rgba(254, 202, 87, 0.8)',
      'rgba(255, 159, 243, 0.8)',
      'rgba(84, 160, 255, 0.8)',
      'rgba(95, 39, 205, 0.8)'
    ];
    
    return {
      labels: spendingAnalysis.map(item => item.category || item.type || 'Unknown'),
      datasets: [{
        label: 'Amount Spent',
        data: spendingAnalysis.map(item => parseFloat(item.total_amount || item.amount || 0)),
        backgroundColor: colors.slice(0, spendingAnalysis.length),
        borderColor: 'rgba(255, 255, 255, 0.8)',
        borderWidth: 2,
        borderRadius: 6,
        hoverBackgroundColor: colors.map(color => color.replace('0.8', '1'))
      }]
    };
  };

  const handleGeneratePDF = async (reportType) => {
    try {
      setIsLoading(true);
      
      // Determine the period based on report type
      let period = '30 days';
      if (reportType === 'weekly') {
        period = '7 days';
      } else if (reportType === 'monthly') {
        period = '30 days';
      } else if (reportType === 'comprehensive') {
        period = '365 days'; // Full year for comprehensive report
      }
      
      const result = await reportService.generatePDFReport(reportType, period);
      
      if (result.success) {
        toast.success(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} report downloaded successfully!`);
      }
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error(`Failed to generate ${reportType} report: ${error.toString()}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateExcel = async (reportType) => {
    try {
      setIsLoading(true);
      
      // Determine the period based on report type
      let period = '365 days'; // Full year for comprehensive Excel report
      
      const result = await reportService.generateExcelReport(reportType, period);
      
      if (result.success) {
        toast.success('Full Excel report downloaded successfully!');
      }
    } catch (error) {
      console.error('Excel generation error:', error);
      toast.error(`Failed to generate Excel report: ${error.toString()}`);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading && !dashboardData) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <div className="text-center">
          <Spinner animation="border" variant="primary" role="status" style={{ width: '3rem', height: '3rem' }}>
            <span className="visually-hidden">Loading...</span>
          </Spinner>
          <p className="mt-3 text-muted">Loading your financial reports...</p>
        </div>
      </Container>
    );
  }

  return (
    <Container fluid className="px-4">
      {/* Header Section - Centered */}
      <Row className="mb-4">
        <Col className="text-center">
          <h1 className="h3 mb-1 fw-bold text-gradient">
            <FaChartLine className="me-2" />
            Financial Reports & Analytics
          </h1>
          <p className="text-muted mb-3">Comprehensive insights into your forex transactions</p>
          
          <div className="d-flex justify-content-center align-items-center gap-3">
            {lastUpdated && (
              <Badge bg="light" text="dark" className="px-3 py-2">
                <small>Last updated: {lastUpdated.toLocaleTimeString()}</small>
              </Badge>
            )}
            <Button 
              variant="outline-primary" 
              size="sm"
              onClick={handleRefresh}
              disabled={isLoading}
              className="d-flex align-items-center"
            >
              {isLoading ? <Spinner animation="border" size="sm" className="me-1" /> : <FaSync className="me-1" />}
              Refresh Data
            </Button>
          </div>
        </Col>
      </Row>

      {error && (
        <Row className="mb-4">
          <Col>
            <Alert variant="danger" className="border-0 shadow-sm">
              <Alert.Heading>Connection Error</Alert.Heading>
              {error}
              <div className="mt-2">
                <Button variant="outline-danger" size="sm" onClick={handleRefresh}>
                  Try Again
                </Button>
              </div>
            </Alert>
          </Col>
        </Row>
      )}

      {/* Dashboard Stats */}
      {dashboardData && (
        <Row className="mb-4">
          <Col md={3} className="mb-3">
            <Card className="border-0 shadow-sm h-100 stats-card">
              <Card.Body className="p-3">
                <div className="d-flex align-items-center">
                  <div className="flex-grow-1">
                    <p className="text-muted mb-0">Total Transactions</p>
                    <h3 className="fw-bold mb-0 text-primary">
                      {dashboardData.statistics?.totalTransactions?.toLocaleString() || 0}
                    </h3>
                  </div>
                  <div className="bg-primary bg-opacity-10 p-3 rounded">
                    <FaExchangeAlt size={20} className="text-primary" />
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3} className="mb-3">
            <Card className="border-0 shadow-sm h-100 stats-card">
              <Card.Body className="p-3">
                <div className="d-flex align-items-center">
                  <div className="flex-grow-1">
                    <p className="text-muted mb-0">Total Balance</p>
                    <h3 className="fw-bold mb-0 text-success">
                      ${dashboardData.statistics?.totalBalance?.toFixed(2) || '0.00'}
                    </h3>
                  </div>
                  <div className="bg-success bg-opacity-10 p-3 rounded">
                    <FaMoneyBillWave size={20} className="text-success" />
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3} className="mb-3">
            <Card className="border-0 shadow-sm h-100 stats-card">
              <Card.Body className="p-3">
                <div className="d-flex align-items-center">
                  <div className="flex-grow-1">
                    <p className="text-muted mb-0">Active Currencies</p>
                    <h3 className="fw-bold mb-0 text-info">
                      {dashboardData.statistics?.activeCurrencies?.toLocaleString() || 0}
                    </h3>
                  </div>
                  <div className="bg-info bg-opacity-10 p-3 rounded">
                    <FaCoins size={20} className="text-info" />
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3} className="mb-3">
            <Card className="border-0 shadow-sm h-100 stats-card">
              <Card.Body className="p-3">
                <div className="d-flex align-items-center">
                  <div className="flex-grow-1">
                    <p className="text-muted mb-0">Total Deposits</p>
                    <h3 className="fw-bold mb-0 text-warning">
                      ${dashboardData.statistics?.totalDeposits?.toFixed(2) || '0.00'}
                    </h3>
                  </div>
                  <div className="bg-warning bg-opacity-10 p-3 rounded">
                    <FaCreditCard size={20} className="text-warning" />
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Report Generation - Full Width */}
      <Row className="mb-4">
        <Col>
          <Card className="border-0 shadow-sm report-generation-card">
            <Card.Header className="bg-transparent border-0">
              <h5 className="fw-semibold text-center mb-0">
                <FaDownload className="me-2 text-primary" />
                Download Reports
              </h5>
            </Card.Header>
            <Card.Body className="p-4">
              <Row className="justify-content-center">
                <Col md={4} className="mb-3">
                  <Button 
                    variant="outline-primary" 
                    onClick={() => handleGeneratePDF('weekly')}
                    disabled={isLoading}
                    className="w-100 py-3 d-flex flex-column align-items-center justify-content-center report-btn"
                  >
                    <FaFilePdf className="mb-2" size={24} />
                    <div className="text-center">
                      <div className="fw-semibold">Weekly Report</div>
                      <small className="text-muted">Last 7 days summary</small>
                    </div>
                  </Button>
                </Col>
                <Col md={4} className="mb-3">
                  <Button 
                    variant="outline-primary" 
                    onClick={() => handleGeneratePDF('monthly')}
                    disabled={isLoading}
                    className="w-100 py-3 d-flex flex-column align-items-center justify-content-center report-btn"
                  >
                    <FaFilePdf className="mb-2" size={24} />
                    <div className="text-center">
                      <div className="fw-semibold">Monthly Report</div>
                      <small className="text-muted">Complete monthly analysis</small>
                    </div>
                  </Button>
                </Col>
                <Col md={4} className="mb-3">
                  <Button 
                    variant="outline-success" 
                    onClick={() => handleGenerateExcel('comprehensive')}
                    disabled={isLoading}
                    className="w-100 py-3 d-flex flex-column align-items-center justify-content-center report-btn"
                  >
                    <FaDownload className="mb-2" size={24} />
                    <div className="text-center">
                      <div className="fw-semibold">Full Report (Excel)</div>
                      <small className="text-muted">All data in CSV format</small>
                    </div>
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Charts Section */}
      <Row className="mb-4">
        <Col lg={8} className="mb-4">
          <Card className="border-0 shadow-sm chart-card">
            <Card.Header className="bg-transparent border-0">
              <h5 className="fw-semibold text-center">
                <FaChartLine className="me-2 text-primary" />
                Transaction Trends
              </h5>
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
                        labels: {
                          usePointStyle: true,
                          padding: 20
                        }
                      },
                      title: {
                        display: true,
                        text: 'Daily Transaction Activity',
                        font: {
                          size: 16
                        }
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        grid: {
                          drawBorder: false
                        },
                        ticks: {
                          callback: function(value) {
                            return '$' + value.toFixed(0);
                          }
                        }
                      },
                      x: {
                        grid: {
                          display: false
                        }
                      }
                    },
                    interaction: {
                      intersect: false,
                      mode: 'index'
                    }
                  }}
                />
              ) : (
                <div className="d-flex justify-content-center align-items-center h-100">
                  <div className="text-center text-muted">
                    <FaChartLine size={48} className="mb-2 opacity-50" />
                    <p>No transaction data available</p>
                  </div>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col lg={4} className="mb-4">
          <Card className="border-0 shadow-sm chart-card">
            <Card.Header className="bg-transparent border-0">
              <h5 className="fw-semibold text-center">Currency Distribution</h5>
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
                        labels: {
                          usePointStyle: true,
                          padding: 20
                        }
                      },
                      title: {
                        display: true,
                        text: 'Balance by Currency',
                        font: {
                          size: 16
                        }
                      }
                    },
                    cutout: '50%'
                  }}
                />
              ) : (
                <div className="d-flex justify-content-center align-items-center h-100">
                  <div className="text-center text-muted">
                    <FaCoins size={48} className="mb-2 opacity-50" />
                    <p>No currency data available</p>
                  </div>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="mb-4">
        <Col>
          <Card className="border-0 shadow-sm chart-card">
            <Card.Header className="bg-transparent border-0">
              <h5 className="fw-semibold text-center">Spending Analysis by Category</h5>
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
                        text: 'Top Spending Categories',
                        font: {
                          size: 16
                        }
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        grid: {
                          drawBorder: false
                        },
                        ticks: {
                          callback: function(value) {
                            return '$' + value.toFixed(0);
                          }
                        }
                      },
                      x: {
                        grid: {
                          display: false
                        }
                      }
                    }
                  }}
                />
              ) : (
                <div className="d-flex justify-content-center align-items-center h-100">
                  <div className="text-center text-muted">
                    <FaMoneyBillWave size={48} className="mb-2 opacity-50" />
                    <p>No spending data available</p>
                  </div>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <style jsx>{`
        .text-gradient {
          background: linear-gradient(90deg, #4ecdc4, #44a08d);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .stats-card {
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .stats-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15) !important;
        }
        .chart-card {
          border-radius: 12px;
          overflow: hidden;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .chart-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.1) !important;
        }
        .report-generation-card {
          border-radius: 12px;
          background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
          border: 1px solid rgba(78, 205, 196, 0.2);
          transition: all 0.3s ease;
        }
        .report-generation-card:hover {
          box-shadow: 0 0.5rem 1.5rem rgba(78, 205, 196, 0.15) !important;
          border-color: rgba(78, 205, 196, 0.3);
        }
        .report-btn {
          border-radius: 10px;
          transition: all 0.2s ease;
          height: 100%;
          border: 1px solid #dee2e6;
        }
        .report-btn:hover {
          background-color: #4ecdc4;
          border-color: #4ecdc4;
          transform: translateY(-2px);
          box-shadow: 0 0.5rem 1rem rgba(78, 205, 196, 0.15);
        }
      `}</style>
    </Container>
  );
};

export default Reports;