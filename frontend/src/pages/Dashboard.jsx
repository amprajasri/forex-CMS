import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Button, Modal, Form, Spinner, Alert } from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { fetchExchangeRates } from '../store/slices/exchangeSlice';
import { checkAuthStatus } from '../store/slices/authSlice';
import {
  FaExchangeAlt,
  FaPlus,
  FaSync,
  FaWallet,
  FaArrowUp,
  FaArrowDown
} from 'react-icons/fa';
import cardService from '../services/cardService';
import '../Dashboard.css';

const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { rates, isLoading: ratesLoading, lastUpdated } = useSelector((state) => state.exchange);

  // Debug: Log user object to see its structure
  console.log('Dashboard - User object:', user);
  console.log('Dashboard - User firstName:', user?.firstName);
  console.log('Dashboard - All user properties:', Object.keys(user || {}));

  const [cards, setCards] = useState([]);
  const [isLoadingCards, setIsLoadingCards] = useState(true);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [error, setError] = useState(null);
  const [modalError, setModalError] = useState(null);

  const [newCard, setNewCard] = useState({
    cardNumber: '',
    bankName: '',
    expiryDate: '',
    dailyLimit: 10000,
    monthlyLimit: 100000
  });

  useEffect(() => {
    dispatch(fetchExchangeRates());
    fetchUserCards();
    
    // Force fetch user profile if user is null but token exists
    if (!user && localStorage.getItem('token')) {
      console.log('Dashboard - No user data but token exists, fetching user profile...');
      dispatch(checkAuthStatus());
    }
  }, [dispatch, user]);

  const fetchUserCards = async () => {
    try {
      setIsLoadingCards(true);
      const response = await cardService.getCards();
      setCards(response.data.data.cards || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching cards:', err);
      
      // Handle specific error types
      if (err.response?.status === 403) {
        setError('Database connection issue. Please try again later or contact support.');
      } else if (err.response?.status === 500) {
        setError('Server error. Database may be temporarily unavailable.');
      } else {
        setError('Failed to load cards. Please check your connection.');
      }
      
      // Set empty cards array so UI doesn't break
      setCards([]);
    } finally {
      setIsLoadingCards(false);
    }
  };

  const handleAddCard = async (e) => {
    e.preventDefault();
    setModalError(null);

    if (newCard.expiryDate) {
      const expiryDate = new Date(newCard.expiryDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (expiryDate < today) {
        setModalError('Expiry date cannot be in the past. Please select a future date.');
        return;
      }
    }

    try {
      const cardData = {
        ...newCard,
        cardType: 'FOREX'
      };
      await cardService.createCard(cardData);
      setShowAddCardModal(false);
      setModalError(null);
      setNewCard({
        cardNumber: '',
        bankName: '',
        expiryDate: '',
        dailyLimit: 10000,
        monthlyLimit: 100000
      });
      fetchUserCards();
    } catch (err) {
      let errorMessage = 'Failed to create card';

      if (err.response?.data?.errors && Array.isArray(err.response.data.errors)) {
        const errors = err.response.data.errors;
        if (errors.length > 0) {
          errorMessage = errors.map(error => {
            if (typeof error === 'string') {
              return error;
            } else if (error.msg) {
              return error.msg;
            } else if (error.message) {
              return error.message;
            } else if (error.error) {
              return error.error;
            } else {
              return JSON.stringify(error);
            }
          }).join(', ');
        }
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.message) {
        errorMessage = err.message;
      }

      setModalError(errorMessage);
      console.error('Error creating card:', err);
    }
  };

  const formatExchangeRates = (rates) => {
    if (!rates || !Array.isArray(rates) || rates.length === 0) {
      return [];
    }

    const ratePairs = [];
    const processedPairs = new Set();

    rates.forEach(rate => {
      const pairKey = `${rate.from_currency}/${rate.to_currency}`;
      if (!processedPairs.has(pairKey) && rate.from_currency !== rate.to_currency) {
        ratePairs.push({
          pair: pairKey,
          rate: parseFloat(rate.rate).toFixed(4),
          change: Math.random() > 0.5 ? Math.random() * 0.2 : -Math.random() * 0.2,
          from_currency: rate.from_currency,
          to_currency: rate.to_currency
        });
        processedPairs.add(pairKey);
      }
    });

    return ratePairs.slice(0, 4);
  };

  // Format INR rates for scrolling ticker
  const formatINRRates = (rates) => {
    if (!rates || !Array.isArray(rates) || rates.length === 0) {
      // Mock data for demonstration if no rates available
      return [
        { currency: 'USD', rate: '84.25', change: 0.15 },
        { currency: 'EUR', rate: '91.47', change: -0.08 },
        { currency: 'GBP', rate: '106.83', change: 0.23 },
        { currency: 'JPY', rate: '0.56', change: -0.12 },
        { currency: 'AUD', rate: '54.92', change: 0.18 },
        { currency: 'CAD', rate: '61.73', change: 0.07 },
        { currency: 'CHF', rate: '93.41', change: -0.05 },
        { currency: 'CNY', rate: '11.78', change: 0.11 },
        { currency: 'SGD', rate: '62.84', change: 0.09 },
        { currency: 'AED', rate: '22.94', change: 0.16 }
      ];
    }

    return rates
      .filter(rate => rate.from_currency === 'INR' && rate.to_currency !== 'INR')
      .map(rate => ({
        currency: rate.to_currency,
        rate: parseFloat(rate.rate).toFixed(2),
        change: Math.random() > 0.5 ? Math.random() * 0.5 : -Math.random() * 0.5
      }));
  };

  const displayRates = formatExchangeRates(rates);
  const inrRates = formatINRRates(rates);

  return (
    <div className="dashboard-container">
      {/* Dashboard Header */}
      <div className="dashboard-header">
        <Container>
          <Row className="align-items-center">
            <Col md={6}>
              <h1 className="welcome-text">Welcome back, {user?.firstName || user?.name || user?.email?.split('@')[0] || 'User'}!</h1>
              <p className="subtitle">Here's your forex cards overview</p>
            </Col>
            <Col md={6} className="text-md-end">
              <Button
                onClick={fetchUserCards}
                disabled={isLoadingCards}
                className="btn-light me-2"
              >
                <FaSync className={`me-2 ${isLoadingCards ? 'fa-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                onClick={() => {
                  setShowAddCardModal(true);
                  setModalError(null);
                }}
                className="btn-primary"
              >
                <FaPlus className="me-2" />
                Add New Card
              </Button>
            </Col>
          </Row>
        </Container>
      </div>

      <Container className="mb-5">
        {error && (
          <Row className="mb-4">
            <Col>
              <Alert variant="danger" className="rounded-lg shadow-sm">{error}</Alert>
            </Col>
          </Row>
        )}

        {/* Cards Section */}
        <Row className="mb-4">
          {isLoadingCards ? (
            <Col className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-3 text-muted">Loading your cards...</p>
            </Col>
          ) : cards.length > 0 ? (
            cards.map((card) => (
              <Col md={6} lg={4} key={card.id} className="mb-4">
                <div className="card-container">
                  <Card
                    className="forex-card"
                    onClick={() => navigate(`/cards/${card.id}`)}
                  >
                    <div className="card-logo">{card.bank_name || 'BANK'}</div>
                    <div className="card-chip"></div>
                    <div className="card-number">**** •••• •••• {card.card_number?.slice(-4) || '****'}</div>
                    <div className="card-details">
                      <div>
                        <div className="card-holder">CARDHOLDER NAME</div>
                        <div className="card-value">{user?.firstName} {user?.lastName}</div>
                      </div>
                      <div>
                        <div className="card-holder">VALID THRU</div>
                        <div className="card-value">
                          {card.expiry_date 
                            ? new Date(card.expiry_date).toLocaleDateString('en-US', { month: '2-digit', year: '2-digit' })
                            : 'MM/YY'
                          }
                        </div>
                      </div>
                    </div>
                  </Card>
                  <div className="card-balance">
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <div className="text-muted small">Total Transactions</div>
                        <div className="fw-bold">
                          {card.transaction_count || 0}
                        </div>
                      </div>
                      <div>
                        <span className="currency-badge">
                          <FaExchangeAlt className="me-1" />
                          Transactions
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Col>
            ))
          ) : (
            <Col>
              <Card className="text-center py-5 no-cards-card">
                <Card.Body className="p-5">
                  <div className="text-primary">
                    <FaWallet size={64} className="mb-3" />
                  </div>
                  {error ? (
                    <>
                      <h4 className="mt-3 fw-bold">Service Temporarily Unavailable</h4>
                      <p className="text-muted mb-4">
                        We're experiencing database connectivity issues. Please try refreshing the page or check back later.
                      </p>
                      <Button
                        onClick={fetchUserCards}
                        variant="outline-primary"
                        disabled={isLoadingCards}
                      >
                        <FaSync className={`me-2 ${isLoadingCards ? 'fa-spin' : ''}`} />
                        Try Again
                      </Button>
                    </>
                  ) : (
                    <>
                      <h4 className="mt-3 fw-bold">No Cards Yet</h4>
                      <p className="text-muted mb-4">Get started by adding your first forex card</p>
                      <Button
                        onClick={() => setShowAddCardModal(true)}
                        className="btn-primary"
                      >
                        <FaPlus className="me-2" />
                        Add Your First Card
                      </Button>
                    </>
                  )}
                </Card.Body>
              </Card>
            </Col>
          )}
        </Row>

        {/* Exchange Rates */}
        <Row>
          <Col lg={12}>
            <Card className="exchange-rate-card">
              <Card.Body>
                <h5 className="card-title mb-4">
                  <FaExchangeAlt className="me-2 text-primary" />
                  Current Exchange Rates
                </h5>
                {ratesLoading ? (
                  <div className="text-center py-4">
                    <Spinner animation="border" size="sm" variant="primary" />
                    <span className="ms-2 text-muted">Loading rates...</span>
                  </div>
                ) : (
                  <div className="ticker-container">
                    <div className="ticker-content">
                      {inrRates.concat(inrRates).concat(inrRates).map((rate, index) => (
                        <div key={index} className="ticker-item">
                          <span className="currency-pair">INR/{rate.currency}</span>
                          <span className="rate-value">₹{rate.rate}</span>
                          <span className={`rate-change ${rate.change >= 0 ? 'positive' : 'negative'}`}>
                            {rate.change >= 0 ? <FaArrowUp /> : <FaArrowDown />}
                            {Math.abs(rate.change).toFixed(2)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      {/* Add Card Modal */}
      <Modal show={showAddCardModal} onHide={() => setShowAddCardModal(false)} size="lg" centered>
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold">Add New Card</Modal.Title>
        </Modal.Header>
        <Modal.Body className="px-4 pb-4 pt-0">
          {modalError && (
            <Alert variant="danger" dismissible onClose={() => setModalError(null)} className="mb-3 rounded-lg">
              {modalError}
            </Alert>
          )}
          <Form onSubmit={handleAddCard}>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Card Number</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="1234 5678 9012 3456"
                    value={newCard.cardNumber}
                    onChange={(e) => setNewCard({ ...newCard, cardNumber: e.target.value })}
                    required
                    className="py-2 rounded-lg"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Bank Name</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. HDFC Bank"
                    value={newCard.bankName}
                    onChange={(e) => setNewCard({ ...newCard, bankName: e.target.value })}
                    required
                    className="py-2 rounded-lg"
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Expiry Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={newCard.expiryDate}
                    onChange={(e) => setNewCard({ ...newCard, expiryDate: e.target.value })}
                    required
                    className="py-2 rounded-lg"
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Daily Limit</Form.Label>
                  <Form.Control
                    type="number"
                    value={newCard.dailyLimit}
                    onChange={(e) => setNewCard({ ...newCard, dailyLimit: parseFloat(e.target.value) })}
                    className="py-2 rounded-lg"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Monthly Limit</Form.Label>
                  <Form.Control
                    type="number"
                    value={newCard.monthlyLimit}
                    onChange={(e) => setNewCard({ ...newCard, monthlyLimit: parseFloat(e.target.value) })}
                    className="py-2 rounded-lg"
                  />
                </Form.Group>
              </Col>
            </Row>
          </Form>
        </Modal.Body>
        <Modal.Footer className="border-0">
          <Button
            onClick={() => setShowAddCardModal(false)}
            className="btn-outline-primary"
          >
            Cancel
          </Button>
          <Button
            onClick={handleAddCard}
            className="btn-primary"
          >
            Add Card
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Dashboard;