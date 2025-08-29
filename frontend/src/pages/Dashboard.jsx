import React, { useEffect } from 'react';
import { Container, Row, Col, Card, Alert, Button } from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { fetchTransactions } from '../store/slices/transactionSlice';
import { fetchExchangeRates } from '../store/slices/exchangeSlice';
import { 
  FaWallet, 
  FaExchangeAlt, 
  FaChartLine, 
  FaCreditCard,
  FaArrowUp,
  FaArrowDown 
} from 'react-icons/fa';

const Dashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { transactions, isLoading: transactionsLoading } = useSelector((state) => state.transactions);
  const { rates, isLoading: ratesLoading, lastUpdated } = useSelector((state) => state.exchange);

  useEffect(() => {
    dispatch(fetchTransactions({ limit: 5 }));
    dispatch(fetchExchangeRates());
  }, [dispatch]);

  const recentTransactions = transactions.slice(0, 5);

  // Sample data for balances (this would come from the actual balance API)
  const sampleBalances = [
    { currency: 'USD', symbol: '$', balance: 2450.75, change: +125.50 },
    { currency: 'EUR', symbol: '€', balance: 1890.25, change: -45.25 },
    { currency: 'GBP', symbol: '£', balance: 1250.00, change: +78.90 },
    { currency: 'JPY', symbol: '¥', balance: 185750, change: -2340 },
  ];

  // Sample exchange rates (this would come from the actual rates API)
  const sampleRates = [
    { pair: 'USD/EUR', rate: 0.8456, change: +0.0023 },
    { pair: 'USD/GBP', rate: 0.7834, change: -0.0012 },
    { pair: 'USD/JPY', rate: 148.75, change: +1.25 },
    { pair: 'EUR/GBP', rate: 0.8654, change: +0.0045 },
  ];

  return (
    <Container fluid>
      <Row className="mb-4">
        <Col>
          <h1 className="h3 mb-0">Welcome back, {user?.firstName}!</h1>
          <p className="text-muted">Here's your forex account overview</p>
        </Col>
      </Row>

      {/* Balance Cards */}
      <Row className="mb-4">
        {sampleBalances.map((balance, index) => (
          <Col md={6} lg={3} key={index} className="mb-3">
            <Card className="h-100 border-0 shadow-sm">
              <Card.Body>
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <h6 className="text-muted mb-1">{balance.currency} Balance</h6>
                    <h4 className="mb-1">
                      {balance.symbol}{balance.balance.toLocaleString()}
                    </h4>
                    <small className={`d-flex align-items-center ${balance.change >= 0 ? 'text-success' : 'text-danger'}`}>
                      {balance.change >= 0 ? <FaArrowUp className="me-1" /> : <FaArrowDown className="me-1" />}
                      {balance.symbol}{Math.abs(balance.change).toLocaleString()}
                    </small>
                  </div>
                  <div className="text-primary">
                    <FaWallet size={24} />
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      <Row>
        {/* Recent Transactions */}
        <Col lg={8} className="mb-4">
          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white border-0 py-3">
              <div className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0">
                  <FaCreditCard className="me-2 text-primary" />
                  Recent Transactions
                </h5>
                <Button variant="outline-primary" size="sm" href="/transactions">
                  View All
                </Button>
              </div>
            </Card.Header>
            <Card.Body className="p-0">
              {transactionsLoading ? (
                <div className="text-center py-4">
                  <div className="spinner-border spinner-border-sm" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              ) : recentTransactions.length > 0 ? (
                <div className="list-group list-group-flush">
                  {recentTransactions.map((transaction, index) => (
                    <div key={index} className="list-group-item border-0 py-3">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <h6 className="mb-1">{transaction.merchant_name || 'Transaction'}</h6>
                          <small className="text-muted">
                            {new Date(transaction.transaction_date).toLocaleDateString()}
                          </small>
                        </div>
                        <div className={`fw-bold ${transaction.transaction_type === 'CREDIT' ? 'text-success' : 'text-danger'}`}>
                          {transaction.transaction_type === 'CREDIT' ? '+' : '-'}
                          ${transaction.amount}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted">
                  <FaCreditCard size={48} className="mb-3 opacity-50" />
                  <p>No transactions yet</p>
                  <Button variant="primary" size="sm">Add Transaction</Button>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Exchange Rates */}
        <Col lg={4} className="mb-4">
          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white border-0 py-3">
              <h5 className="mb-0">
                <FaExchangeAlt className="me-2 text-primary" />
                Live Exchange Rates
              </h5>
              {lastUpdated && (
                <small className="text-muted">
                  Updated: {new Date(lastUpdated).toLocaleTimeString()}
                </small>
              )}
            </Card.Header>
            <Card.Body className="p-0">
              {ratesLoading ? (
                <div className="text-center py-4">
                  <div className="spinner-border spinner-border-sm" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              ) : (
                <div className="list-group list-group-flush">
                  {sampleRates.map((rate, index) => (
                    <div key={index} className="list-group-item border-0 py-3">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <h6 className="mb-1">{rate.pair}</h6>
                          <small className={`d-flex align-items-center ${rate.change >= 0 ? 'text-success' : 'text-danger'}`}>
                            {rate.change >= 0 ? <FaArrowUp className="me-1" /> : <FaArrowDown className="me-1" />}
                            {Math.abs(rate.change).toFixed(4)}
                          </small>
                        </div>
                        <div className="fw-bold">
                          {rate.rate.toFixed(4)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Quick Actions */}
      <Row>
        <Col>
          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white border-0 py-3">
              <h5 className="mb-0">
                <FaChartLine className="me-2 text-primary" />
                Quick Actions
              </h5>
            </Card.Header>
            <Card.Body>
              <Row>
                <Col md={3} className="mb-3">
                  <Button variant="outline-primary" className="w-100" size="lg">
                    <FaCreditCard className="me-2" />
                    Add Transaction
                  </Button>
                </Col>
                <Col md={3} className="mb-3">
                  <Button variant="outline-success" className="w-100" size="lg">
                    <FaExchangeAlt className="me-2" />
                    Currency Converter
                  </Button>
                </Col>
                <Col md={3} className="mb-3">
                  <Button variant="outline-info" className="w-100" size="lg">
                    <FaChartLine className="me-2" />
                    Generate Report
                  </Button>
                </Col>
                <Col md={3} className="mb-3">
                  <Button variant="outline-warning" className="w-100" size="lg">
                    <FaWallet className="me-2" />
                    Add Forex Card
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Dashboard;
