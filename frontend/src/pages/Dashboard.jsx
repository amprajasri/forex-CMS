import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Button, Modal, Form, Spinner, Alert } from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { fetchExchangeRates } from '../store/slices/exchangeSlice';
import { 
  FaExchangeAlt, 
  FaCreditCard,
  FaArrowUp,
  FaArrowDown,
  FaPlus,
  FaSync
} from 'react-icons/fa';
import cardService from '../services/cardService';

const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { rates, isLoading: ratesLoading, lastUpdated } = useSelector((state) => state.exchange);

  const [cards, setCards] = useState([]);
  const [isLoadingCards, setIsLoadingCards] = useState(true);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [error, setError] = useState(null);
  
  const [newCard, setNewCard] = useState({
    cardNumber: '',
    bankName: '',
    expiryDate: '',
    currency: 'USD', // Default to USD
    dailyLimit: 10000,
    monthlyLimit: 100000
  });

  // Available currencies
  const availableCurrencies = [
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
    { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
    { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
    { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
    { code: 'AED', name: 'UAE Dirham', symbol: 'AED' }
  ];

  useEffect(() => {
    dispatch(fetchExchangeRates());
    fetchUserCards();
  }, [dispatch]);

  // Refresh cards when user returns to the dashboard (e.g., from card details)
  useEffect(() => {
    const handleFocus = () => {
      fetchUserCards();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchUserCards();
      }
    };

    // Refresh data when window gets focus
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const fetchUserCards = async () => {
    try {
      setIsLoadingCards(true);
      const response = await cardService.getCards();
      console.log('Cards API response:', response);
      console.log('Cards data:', response.data);
      console.log('Cards array:', response.data.data.cards);
      
      // Debug individual card data
      if (response.data.data.cards && response.data.data.cards.length > 0) {
        response.data.data.cards.forEach((card, index) => {
          console.log(`Card ${index}:`, card);
          console.log(`Card ${index} balances:`, card.balances);
          console.log(`Card ${index} balances length:`, card.balances ? card.balances.length : 0);
          console.log(`Card ${index} transaction_count:`, card.transaction_count);
        });
      }
      
      setCards(response.data.data.cards || []);
      setError(null);
    } catch (err) {
      setError('Failed to load cards');
      console.error('Error fetching cards:', err);
    } finally {
      setIsLoadingCards(false);
    }
  };

  const handleAddCard = async (e) => {
    e.preventDefault();
    try {
      // Always set card type to FOREX
      const cardData = {
        ...newCard,
        cardType: 'FOREX'
      };
      await cardService.createCard(cardData);
      setShowAddCardModal(false);
      setNewCard({
        cardNumber: '',
        bankName: '',
        expiryDate: '',
        currency: 'USD', // Reset to default USD
        dailyLimit: 10000,
        monthlyLimit: 100000
      });
      fetchUserCards();
    } catch (err) {
      setError('Failed to create card');
      console.error('Error creating card:', err);
    }
  };

  // Format real exchange rates for display
  const formatExchangeRates = (rates) => {
    // Handle cases where rates is not an array or is empty
    if (!rates || !Array.isArray(rates) || rates.length === 0) {
      return [];
    }
    
    // Group rates by from_currency and create pairs
    const ratePairs = [];
    const processedPairs = new Set();
    
    rates.forEach(rate => {
      const pairKey = `${rate.from_currency}/${rate.to_currency}`;
      if (!processedPairs.has(pairKey) && rate.from_currency !== rate.to_currency) {
        ratePairs.push({
          pair: pairKey,
          rate: parseFloat(rate.rate).toFixed(4),
          change: 0, // Rate change calculation would need historical data
          from_currency: rate.from_currency,
          to_currency: rate.to_currency
        });
        processedPairs.add(pairKey);
      }
    });
    
    // Return top 4 pairs for display
    return ratePairs.slice(0, 4);
  };

  const displayRates = formatExchangeRates(rates);

  return (
    <Container fluid>
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h1 className="h3 mb-0">Welcome back, {user?.firstName}!</h1>
              <p className="text-muted">Here's your forex cards overview</p>
            </div>
            <div className="d-flex gap-2">
              <Button 
                variant="outline-secondary" 
                onClick={fetchUserCards}
                disabled={isLoadingCards}
                className="d-flex align-items-center"
              >
                <FaSync className={`me-2 ${isLoadingCards ? 'fa-spin' : ''}`} />
                Refresh
              </Button>
              <Button 
                variant="primary" 
                onClick={() => setShowAddCardModal(true)}
                className="d-flex align-items-center"
              >
                <FaPlus className="me-2" />
                Add New Card
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {error && (
        <Row className="mb-4">
          <Col>
            <Alert variant="danger">{error}</Alert>
          </Col>
        </Row>
      )}

      {/* Cards */}
      <Row className="mb-4">
        {isLoadingCards ? (
          <Col className="text-center">
            <Spinner animation="border" variant="primary" />
            <p className="mt-2">Loading your cards...</p>
          </Col>
        ) : cards.length > 0 ? (
          cards.map((card) => (
            <Col md={6} lg={4} key={card.id} className="mb-3">
              <Card 
                className="h-100 border-0 shadow-sm card-hover" 
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/cards/${card.id}`)}
              >
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <h6 className="text-muted mb-1">{card.bank_name}</h6>
                      <h5 className="mb-0">Forex Card</h5>
                      <small className="text-muted">•••• •••• •••• {card.card_number.slice(-4)}</small>
                    </div>
                    <div className="text-primary">
                      <FaCreditCard size={24} />
                    </div>
                  </div>
                  
                  <div className="mt-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <small className="text-muted">Currencies</small>
                      <small className="text-muted">{card.balances ? card.balances.length : 0}</small>
                    </div>
                    
                    {card.balances && card.balances.length > 0 ? (
                      <div className="mb-2">
                        {card.balances.slice(0, 2).map((balance, idx) => (
                          <div key={idx} className="d-flex justify-content-between align-items-center">
                            <small>{balance.currency_code}</small>
                            <small className="fw-bold">
                              {balance.currency_symbol}{parseFloat(balance.available_balance).toLocaleString()}
                            </small>
                          </div>
                        ))}
                        {card.balances.length > 2 && (
                          <small className="text-muted">+{card.balances.length - 2} more</small>
                        )}
                      </div>
                    ) : (
                      <small className="text-muted">No balances added yet</small>
                    )}
                    
                    <div className="d-flex justify-content-between align-items-center mt-3 pt-2 border-top">
                      <small className="text-muted">Transactions</small>
                      <small className="text-muted">{card.transaction_count || 0}</small>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))
        ) : (
          <Col>
            <Card className="border-0 shadow-sm text-center py-5">
              <Card.Body>
                <FaCreditCard size={64} className="text-muted mb-3" />
                <h5>No Cards Yet</h5>
                <p className="text-muted">Get started by adding your first forex card</p>
                <Button variant="primary" onClick={() => setShowAddCardModal(true)}>
                  <FaPlus className="me-2" />
                  Add Your First Card
                </Button>
              </Card.Body>
            </Card>
          </Col>
        )}
      </Row>

      <Row>
        {/* Exchange Rates */}
        <Col lg={12} className="mb-4">
          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white border-0 py-3">
              <h5 className="mb-0">
                <FaExchangeAlt className="me-2 text-primary" />
                Current Exchange Rates
              </h5>
              {lastUpdated && (
                <small className="text-muted">
                  Last updated: {new Date(lastUpdated).toLocaleString()}
                </small>
              )}
            </Card.Header>
            <Card.Body>
              {ratesLoading ? (
                <div className="text-center py-3">
                  <Spinner animation="border" size="sm" />
                  <span className="ms-2">Loading rates...</span>
                </div>
              ) : displayRates.length > 0 ? (
                <Row>
                  {displayRates.map((rate, index) => (
                    <Col sm={6} md={3} key={index} className="mb-3">
                      <div className="p-3 bg-light rounded">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <strong>{rate.pair}</strong>
                            <div className="text-primary h5 mb-0">{rate.rate}</div>
                          </div>
                          <div className={`text-${rate.change >= 0 ? 'success' : 'danger'} text-end`}>
                            <small className="d-flex align-items-center">
                              {rate.change >= 0 ? <FaArrowUp /> : <FaArrowDown />}
                              <span className="ms-1">{Math.abs(rate.change).toFixed(4)}</span>
                            </small>
                          </div>
                        </div>
                      </div>
                    </Col>
                  ))}
                </Row>
              ) : (
                <div className="text-center py-3 text-muted">
                  <p>Exchange rates will appear here</p>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Add Card Modal */}
      <Modal show={showAddCardModal} onHide={() => setShowAddCardModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Add New Card</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleAddCard}>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Card Number</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="1234 5678 9012 3456"
                    value={newCard.cardNumber}
                    onChange={(e) => setNewCard({...newCard, cardNumber: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Bank Name</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. HDFC Bank"
                    value={newCard.bankName}
                    onChange={(e) => setNewCard({...newCard, bankName: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Expiry Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={newCard.expiryDate}
                    onChange={(e) => setNewCard({...newCard, expiryDate: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Default Currency</Form.Label>
                  <Form.Select
                    value={newCard.currency}
                    onChange={(e) => setNewCard({...newCard, currency: e.target.value})}
                    required
                  >
                    {availableCurrencies.map((currency) => (
                      <option key={currency.code} value={currency.code}>
                        {currency.code} - {currency.name} ({currency.symbol})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Daily Limit</Form.Label>
                  <Form.Control
                    type="number"
                    value={newCard.dailyLimit}
                    onChange={(e) => setNewCard({...newCard, dailyLimit: parseFloat(e.target.value)})}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Monthly Limit</Form.Label>
                  <Form.Control
                    type="number"
                    value={newCard.monthlyLimit}
                    onChange={(e) => setNewCard({...newCard, monthlyLimit: parseFloat(e.target.value)})}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddCardModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleAddCard}>
            Add Card
          </Button>
        </Modal.Footer>
      </Modal>

      <style>{`
        .card-hover {
          transition: transform 0.2s ease-in-out;
        }
        .card-hover:hover {
          transform: translateY(-2px);
        }
      `}</style>
    </Container>
  );
};

export default Dashboard;
