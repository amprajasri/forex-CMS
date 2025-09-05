import React, { useState, useEffect, useCallback } from 'react';
import { 
  Container, 
  Row, 
  Col, 
  Card, 
  Button, 
  Table,
  Tab,
  Tabs,
  Modal,
  Form,
  Alert,
  Spinner,
  Badge
} from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FaCreditCard, 
  FaPlus, 
  FaArrowLeft, 
  FaMoneyBillWave,
  FaHistory,
  FaInfoCircle
} from 'react-icons/fa';
import cardService from '../services/cardService';
import transactionService from '../services/transactionService';

const CardDetails = () => {
  const { cardId } = useParams();
  const navigate = useNavigate();
  
  const [card, setCard] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [balances, setBalances] = useState([]);
  const [availableCurrencies, setAvailableCurrencies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [showAddCurrencyModal, setShowAddCurrencyModal] = useState(false);
  const [showAddTransactionModal, setShowAddTransactionModal] = useState(false);
  
  const [newCurrency, setNewCurrency] = useState({
    currencyCode: 'USD',
    initialBalance: 0
  });
  
  const [newTransaction, setNewTransaction] = useState({
    type: 'DEPOSIT',
    amount: '',
    currencyId: '',
    merchantName: '',
    description: ''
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
      
      const [cardResponse, balancesResponse, transactionsResponse] = await Promise.all([
        cardService.getCard(cardId),
        cardService.getCardBalances(cardId),
        transactionService.getTransactionsByCard(cardId, { limit: 10 })
      ]);

      setCard(cardResponse.data.data.card);
      setBalances(balancesResponse.data.data.balances);
      setTransactions(transactionsResponse.data.data.transactions);
      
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
      fetchCardDetails();
    } catch (err) {
      setError(`Failed to add currency: ${err.response?.data?.message || err.message}`);
      console.error('Error adding currency:', err);
    }
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    try {
      // Map transaction type correctly
      const transactionTypeMap = {
        'DEPOSIT': 'DEPOSIT',
        'WITHDRAWAL': 'WITHDRAWAL', 
        'LOAD': 'LOAD'
      };

      const transactionData = {
        cardId: cardId,
        transactionType: transactionTypeMap[newTransaction.type] || 'DEPOSIT',
        amount: parseFloat(newTransaction.amount),
        currencyId: newTransaction.currencyId,
        transactionDate: new Date().toISOString(),
        merchantName: newTransaction.merchantName || undefined,
        description: newTransaction.description || undefined
      };

      console.log('Sending transaction data:', transactionData);
      await transactionService.createTransaction(transactionData);
      setShowAddTransactionModal(false);
      setNewTransaction({
        type: 'DEPOSIT',
        amount: '',
        currencyId: '',
        merchantName: '',
        description: ''
      });
      fetchCardDetails();
    } catch (err) {
      setError(`Failed to add transaction: ${err.response?.data?.message || err.message}`);
      console.error('Error adding transaction:', err);
      console.error('Error response data:', err.response?.data);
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
      {/* Header */}
      <Row className="mb-4">
        <Col>
          <Button 
            variant="outline-primary" 
            onClick={() => navigate('/dashboard')}
            className="mb-3"
          >
            <FaArrowLeft className="me-2" />
            Back to Dashboard
          </Button>
          <h2>
            <FaCreditCard className="me-2" />
            Card Details
          </h2>
        </Col>
      </Row>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Card Information */}
      <Row className="mb-4">
        <Col>
          <Card className="shadow-sm">
            <Card.Header>
              <h5 className="mb-0">Card Information</h5>
            </Card.Header>
            <Card.Body>
              <Row>
                <Col md={6}>
                  <p><strong>Card Number:</strong> **** **** **** {card?.card_number?.slice(-4)}</p>
                  <p><strong>Bank:</strong> {card?.bank_name}</p>
                  <p><strong>Card Type:</strong> Forex Card</p>
                </Col>
                <Col md={6}>
                  <p><strong>Status:</strong> 
                    <Badge bg={card?.is_blocked ? 'danger' : 'success'} className="ms-2">
                      {card?.is_blocked ? 'Blocked' : 'Active'}
                    </Badge>
                  </p>
                  <p><strong>Daily Limit:</strong> ${card?.daily_limit ? parseFloat(card.daily_limit).toFixed(2) : '0.00'}</p>
                  <p><strong>Monthly Limit:</strong> ${card?.monthly_limit ? parseFloat(card.monthly_limit).toFixed(2) : '0.00'}</p>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Tabs */}
      <Tabs defaultActiveKey="balances" className="mb-3">
        {/* Balances Tab */}
        <Tab eventKey="balances" title={
          <span>
            <FaMoneyBillWave className="me-2" />
            Balances
          </span>
        }>
          <Card className="shadow-sm">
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
                      <th>Blocked Balance</th>
                      <th>Total Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.map((balance) => (
                      <tr key={balance.currency_id}>
                        <td>
                          <strong>{balance.currency_code}</strong>
                          <br />
                          <small className="text-muted">{balance.currency_name}</small>
                        </td>
                        <td>{balance.currency_symbol} {parseFloat(balance.available_balance || 0).toFixed(2)}</td>
                        <td>{balance.currency_symbol} {parseFloat(balance.blocked_balance || 0).toFixed(2)}</td>
                        <td>
                          <strong>
                            {balance.currency_symbol} {(parseFloat(balance.available_balance || 0) + parseFloat(balance.blocked_balance || 0)).toFixed(2)}
                          </strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted mb-0">No currencies added to this card yet.</p>
                </div>
              )}
            </Card.Body>
          </Card>
        </Tab>

        {/* Transactions Tab */}
        <Tab eventKey="transactions" title={
          <span>
            <FaHistory className="me-2" />
            Transactions
          </span>
        }>
          <Card className="shadow-sm">
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Recent Transactions</h5>
              <Button 
                variant="primary" 
                size="sm" 
                onClick={() => setShowAddTransactionModal(true)}
              >
                <FaPlus className="me-2" />
                Add Transaction
              </Button>
            </Card.Header>
            <Card.Body>
              {transactions.length > 0 ? (
                <Table responsive>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Amount</th>
                      <th>Currency</th>
                      <th>Merchant</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr key={transaction.id}>
                        <td>
                          {transaction.created_at ? new Date(transaction.created_at).toLocaleDateString() : 'N/A'}
                        </td>
                        <td>
                          <Badge bg={
                            transaction.type === 'DEPOSIT' || transaction.type === 'LOAD' ? 'success' : 
                            transaction.type === 'WITHDRAWAL' ? 'danger' : 'info'
                          }>
                            {transaction.type}
                          </Badge>
                        </td>
                        <td>
                          {transaction.currency_symbol} {parseFloat(transaction.amount || 0).toFixed(2)}
                        </td>
                        <td>{transaction.currency_code}</td>
                        <td>{transaction.merchant_name || '-'}</td>
                        <td>
                          <Badge bg="success">Completed</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted mb-0">No transactions found for this card.</p>
                </div>
              )}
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

      {/* Add Transaction Modal */}
      <Modal 
        show={showAddTransactionModal} 
        onHide={() => setShowAddTransactionModal(false)}
        backdrop="static"
        keyboard={false}
      >
        <Modal.Header closeButton>
          <Modal.Title>Add Transaction</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleAddTransaction}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Transaction Type</Form.Label>
                  <Form.Select
                    value={newTransaction.type}
                    onChange={(e) => setNewTransaction({...newTransaction, type: e.target.value})}
                    required
                  >
                    <option value="DEPOSIT">Deposit</option>
                    <option value="WITHDRAWAL">Withdrawal</option>
                    <option value="LOAD">Load Money</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Amount</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newTransaction.amount}
                    onChange={(e) => setNewTransaction({...newTransaction, amount: e.target.value})}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Currency</Form.Label>
                  <Form.Select
                    value={newTransaction.currencyId}
                    onChange={(e) => setNewTransaction({...newTransaction, currencyId: e.target.value})}
                    required
                  >
                    <option value="">Select Currency</option>
                    {balances.map((balance) => (
                      <option key={balance.currency_id} value={balance.currency_id}>
                        {balance.currency_code} - {balance.currency_name} ({balance.currency_symbol})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Merchant Name (Optional)</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. Amazon, Starbucks"
                    value={newTransaction.merchantName}
                    onChange={(e) => setNewTransaction({...newTransaction, merchantName: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>
            <Form.Group className="mb-3">
              <Form.Label>Description (Optional)</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                placeholder="Transaction description..."
                value={newTransaction.description}
                onChange={(e) => setNewTransaction({...newTransaction, description: e.target.value})}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowAddTransactionModal(false)}>
              {balances.length === 0 ? 'Close' : 'Cancel'}
            </Button>
            {balances.length > 0 && (
              <Button variant="primary" type="submit">
                Add Transaction
              </Button>
            )}
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default CardDetails;
