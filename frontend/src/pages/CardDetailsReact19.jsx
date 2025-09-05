import React, { useState, useEffect, useCallback } from 'react';
import { Container, Card, Button, Alert, Spinner, Tabs, Tab, Table, Modal, Form, Row, Col } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaMoneyBillWave, FaHistory, FaPlus, FaInfoCircle } from 'react-icons/fa';
import cardService from '../services/cardService';

const CardDetailsReact19 = () => {
  const { cardId } = useParams();
  const navigate = useNavigate();
  
  const [card, setCard] = useState(null);
  const [balances, setBalances] = useState([]);
  const [availableCurrencies, setAvailableCurrencies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Modal states
  const [showAddCurrencyModal, setShowAddCurrencyModal] = useState(false);
  const [newCurrency, setNewCurrency] = useState({
    currencyCode: 'USD',
    initialBalance: 0
  });

  // Fetch currencies from exchange rate service
  const fetchCurrencies = async () => {
    try {
      const response = await fetch('http://localhost:3003/api/currencies', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setAvailableCurrencies(data.data.currencies);
      } else {
        console.error('Failed to fetch currencies');
      }
    } catch (error) {
      console.error('Error fetching currencies:', error);
    }
  };

  const fetchCardDetails = useCallback(async () => {
    try {
      setIsLoading(true);
      const [cardResponse, balancesResponse] = await Promise.all([
        cardService.getCard(cardId),
        cardService.getCardBalances(cardId)
      ]);
      setCard(cardResponse.data.data.card);
      setBalances(balancesResponse.data.data.balances || []);
    } catch (err) {
      setError('Failed to load card details');
      console.error('Error fetching card details:', err);
    } finally {
      setIsLoading(false);
    }
  }, [cardId]);

  useEffect(() => {
    fetchCardDetails();
    fetchCurrencies();
  }, [fetchCardDetails]);

  const handleAddCurrency = async (e) => {
    e.preventDefault();
    try {
      await cardService.addCurrencyToCard(cardId, newCurrency);
      setShowAddCurrencyModal(false);
      setNewCurrency({
        currencyCode: 'USD',
        initialBalance: 0
      });
      // Refresh card details
      window.location.reload();
    } catch (err) {
      setError(`Failed to add currency: ${err.response?.data?.message || err.message}`);
      console.error('Error adding currency:', err);
    }
  };

  if (isLoading) {
    return (
      <Container className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Loading card details...</p>
      </Container>
    );
  }

  if (error && !card) {
    return (
      <Container className="py-5">
        <Alert variant="danger">{error}</Alert>
        <Button variant="primary" onClick={() => navigate('/dashboard')}>
          <FaArrowLeft className="me-2" />
          Back to Dashboard
        </Button>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <Button 
        variant="outline-primary" 
        onClick={() => navigate('/dashboard')}
        className="mb-3"
      >
        <FaArrowLeft className="me-2" />
        Back to Dashboard
      </Button>
      
      <Card className="mb-4">
        <Card.Header>
          <h5>Card Details - React 19 with Tabs</h5>
        </Card.Header>
        <Card.Body>
          <p><strong>Card ID:</strong> {cardId}</p>
          <p><strong>Card Number:</strong> **** **** **** {card?.card_number?.slice(-4)}</p>
          <p><strong>Bank:</strong> {card?.bank_name}</p>
          <p><strong>Status:</strong> {card?.is_blocked ? 'Blocked' : 'Active'}</p>
        </Card.Body>
      </Card>

      <Tabs defaultActiveKey="balances" className="mb-3">
        <Tab 
          eventKey="balances" 
          title={
            <span>
              <FaMoneyBillWave className="me-2" />
              Balances
            </span>
          }
        >
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Currency Balances</h5>
              <Button 
                variant="success" 
                size="sm" 
                onClick={() => setShowAddCurrencyModal(true)}
              >
                <FaPlus className="me-2" />
                Add Currency
              </Button>
            </Card.Header>
            <Card.Body>
              {balances.length > 0 ? (
                <Table responsive>
                  <thead>
                    <tr>
                      <th>Currency</th>
                      <th>Available Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.map((balance) => (
                      <tr key={balance.currency_id}>
                        <td><strong>{balance.currency_code}</strong></td>
                        <td>{balance.currency_symbol} {parseFloat(balance.available_balance || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <p className="text-muted">No currencies added to this card yet.</p>
              )}
            </Card.Body>
          </Card>
        </Tab>

        <Tab 
          eventKey="transactions" 
          title={
            <span>
              <FaHistory className="me-2" />
              Transactions
            </span>
          }
        >
          <Card>
            <Card.Header>
              <h5>Recent Transactions</h5>
            </Card.Header>
            <Card.Body>
              <p className="text-muted">No transactions found for this card.</p>
            </Card.Body>
          </Card>
        </Tab>
      </Tabs>

      {/* Add Currency Modal */}
      <Modal 
        show={showAddCurrencyModal} 
        onHide={() => setShowAddCurrencyModal(false)}
        backdrop="static"
        keyboard={false}
      >
        <Modal.Header closeButton>
          <Modal.Title>Add Currency</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleAddCurrency}>
          <Modal.Body>
            {availableCurrencies.filter(currency => !balances.some(balance => balance.currency_code === currency.code)).length === 0 ? (
              <Alert variant="info">
                <FaInfoCircle className="me-2" />
                All available currencies have been added to this card.
              </Alert>
            ) : (
              <Row>
                <Col md={8}>
                  <Form.Group className="mb-3">
                    <Form.Label>Currency</Form.Label>
                    <Form.Select
                      value={newCurrency.currencyCode}
                      onChange={(e) => setNewCurrency({...newCurrency, currencyCode: e.target.value})}
                      required
                    >
                      <option value="">Select Currency</option>
                      {availableCurrencies
                        .filter(currency => !balances.some(balance => balance.currency_code === currency.code))
                        .map((currency) => (
                          <option key={currency.id} value={currency.code}>
                            {currency.code} - {currency.name} ({currency.symbol})
                          </option>
                        ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    <Form.Label>Initial Balance</Form.Label>
                    <Form.Control
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={newCurrency.initialBalance}
                      onChange={(e) => setNewCurrency({...newCurrency, initialBalance: parseFloat(e.target.value) || 0})}
                    />
                  </Form.Group>
                </Col>
              </Row>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowAddCurrencyModal(false)}>
              {availableCurrencies.filter(currency => !balances.some(balance => balance.currency_code === currency.code)).length === 0 ? 'Close' : 'Cancel'}
            </Button>
            {availableCurrencies.filter(currency => !balances.some(balance => balance.currency_code === currency.code)).length > 0 && (
              <Button variant="primary" type="submit">
                Add Currency
              </Button>
            )}
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default CardDetailsReact19;
