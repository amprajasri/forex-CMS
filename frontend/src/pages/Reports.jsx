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

  useEffect(() => {
    loadReportData();
  }, []);

  const loadReportData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const [dashboard, trends, currency, spending] = await Promise.all([
        reportService.getDashboardData('30 days'),
        reportService.getTransactionTrends('30 days'),
        reportService.getCurrencyDistribution(),
        reportService.getSpendingAnalysis('30 days')
      ]);

      setDashboardData(dashboard.data);
      setTransactionTrends(trends.data);
      setCurrencyDistribution(currency.data);
      setSpendingAnalysis(spending.data);
    } catch (error) {
      setError(error.toString());
      toast.error('Failed to load report data');
    } finally {
      setIsLoading(false);
    }
  };

  // Chart data formatting functions
  const getTransactionTrendsData = () => {
    if (!transactionTrends?.trends) return null;
    
    const labels = transactionTrends.trends.map(item => 
      new Date(item.date).toLocaleDateString()
    );
    
    return {
      labels,
      datasets: [
        {
          label: 'Deposits',
          data: transactionTrends.trends.map(item => item.deposits || 0),
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          tension: 0.1
        },
        {
          label: 'Withdrawals',
          data: transactionTrends.trends.map(item => item.withdrawals || 0),
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.2)',
          tension: 0.1
        },
        {
          label: 'Exchanges',
          data: transactionTrends.trends.map(item => item.exchanges || 0),
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.2)',
          tension: 0.1
        }
      ]
    };
  };

  const getCurrencyDistributionData = () => {
    if (!currencyDistribution?.distribution) return null;
    
    const colors = [
      '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', 
      '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
    ];
    
    return {
      labels: currencyDistribution.distribution.map(item => item.currency),
      datasets: [{
        data: currencyDistribution.distribution.map(item => item.total_balance),
        backgroundColor: colors.slice(0, currencyDistribution.distribution.length),
        borderWidth: 1
      }]
    };
  };

  const getSpendingAnalysisData = () => {
    if (!spendingAnalysis?.categories) return null;
    
    return {
      labels: spendingAnalysis.categories.map(item => item.category),
      datasets: [{
        label: 'Amount Spent',
        data: spendingAnalysis.categories.map(item => item.total_amount),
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
          <h2>
            <FaChartLine className="me-2" />
            Reports & Analytics
          </h2>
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
