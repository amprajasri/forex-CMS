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
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [transactionError, setTransactionError] = useState(null);

  const [newCurrency, setNewCurrency] = useState({
    baseCurrency: 'INR',
    amountInINR: '',
    targetCurrency: 'USD',
    convertedAmount: 0
  });
  const [exchangeRate, setExchangeRate] = useState(null);
  const [isLoadingRate, setIsLoadingRate] = useState(false);

  const [newTransaction, setNewTransaction] = useState({
    type: 'DEPOSIT',
    amount: '',
    currencyId: '',
    merchantName: '',
    description: ''
  });

  const [topUpData, setTopUpData] = useState({
    currencyId: '',
    currencyCode: '',
    amountInINR: '',
    convertedAmount: 0,
    isLoading: false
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

  // Fetch exchange rate and convert INR to target currency
  const fetchExchangeRate = async (fromCurrency, toCurrency) => {
    if (!fromCurrency || !toCurrency || fromCurrency === toCurrency) {
      setExchangeRate(1);
      return 1;
    }

    try {
      setIsLoadingRate(true);
      const response = await fetch(`http://localhost:3003/api/exchange-rates/convert`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          amount: 1,
          fromCurrency: fromCurrency,
          toCurrency: toCurrency
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Exchange rate API response:', data);
        const rate = data.data.conversion.rate || 1;
        console.log('Extracted rate:', rate);
        setExchangeRate(rate);
        return rate;
      } else {
        console.error('Failed to fetch exchange rate, status:', response.status);
        const errorText = await response.text();
        console.error('Error response:', errorText);
        setExchangeRate(1);
        return 1;
      }
    } catch (error) {
      console.error('Error fetching exchange rate:', error);
      setExchangeRate(1);
      return 1;
    } finally {
      setIsLoadingRate(false);
    }
  };

  // Convert INR amount to target currency
  const convertCurrency = async (amountInINR, targetCurrency) => {
    if (!amountInINR || !targetCurrency) {
      setNewCurrency(prev => ({ ...prev, convertedAmount: 0 }));
      return;
    }

    const rate = await fetchExchangeRate('INR', targetCurrency);
    const convertedAmount = parseFloat(amountInINR) * rate;

    setNewCurrency(prev => ({
      ...prev,
      convertedAmount: convertedAmount.toFixed(2)
    }));
  };

  // Convert INR amount for top-up
  const convertTopUpCurrency = async (amountInINR, targetCurrency) => {
    if (!amountInINR || !targetCurrency) {
      setTopUpData(prev => ({ ...prev, convertedAmount: 0 }));
      return;
    }

    const rate = await fetchExchangeRate('INR', targetCurrency);
    const convertedAmount = parseFloat(amountInINR) * rate;

    setTopUpData(prev => ({
      ...prev,
      convertedAmount: convertedAmount.toFixed(2)
    }));
  };

  // Function to get appropriate badge variant for transaction status
  const getStatusVariant = (status) => {
    switch (status) {
      case 'COMPLETED':
        return 'success';
      case 'PENDING':
        return 'warning';
      case 'FAILED':
      case 'CANCELLED':
        return 'danger';
      case 'REVERSED':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  // Handle opening top-up modal
  const handleTopUpClick = (balance) => {
    setTopUpData({
      currencyId: balance.currency_id,
      currencyCode: balance.currency_code,
      amountInINR: '',
      convertedAmount: 0,
      isLoading: false
    });
    setShowTopUpModal(true);
  };

  // Handle top-up submission
  const handleTopUpSubmit = async () => {
    try {
      setTopUpData(prev => ({ ...prev, isLoading: true }));

      const response = await fetch(`http://localhost:3002/api/balances/card/${cardId}/currency/${topUpData.currencyId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          amount: parseFloat(topUpData.convertedAmount),
          operation: 'ADD'
        })
      });

      if (response.ok) {
        setShowTopUpModal(false);
        setTopUpData({
          currencyId: '',
          currencyCode: '',
          amountInINR: '',
          convertedAmount: 0,
          isLoading: false
        });
        // Refresh card details to show updated balance
        fetchCardDetails();
      } else {
        const errorData = await response.json();
        setTransactionError(errorData.message || 'Failed to top up balance');
      }
    } catch (error) {
      console.error('Error topping up balance:', error);
      setTransactionError('Failed to top up balance');
    } finally {
      setTopUpData(prev => ({ ...prev, isLoading: false }));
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
      // Prepare data for the API call
      const currencyData = {
        currencyCode: newCurrency.targetCurrency,
        initialBalance: parseFloat(newCurrency.convertedAmount) || 0
      };

      await cardService.addCurrencyToCard(cardId, currencyData);
      setShowAddCurrencyModal(false);
      setNewCurrency({
        baseCurrency: 'INR',
        amountInINR: '',
        targetCurrency: 'USD',
        convertedAmount: 0
      });
      setExchangeRate(null);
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

      const transactionType = transactionTypeMap[newTransaction.type] || 'DEPOSIT';
      const amount = parseFloat(newTransaction.amount);
      const currencyId = newTransaction.currencyId;

      // Check for insufficient balance on withdrawal transactions
      if (transactionType === 'WITHDRAWAL') {
        const selectedBalance = balances.find(balance => balance.currency_id === currencyId);
        if (!selectedBalance) {
          setError('Selected currency not found in card balances');
          return;
        }

        const availableBalance = parseFloat(selectedBalance.available_balance || 0);
        if (amount > availableBalance) {
          // Create insufficient balance alert
          const insufficientBalanceAlert = {
            title: 'Insufficient Balance',
            message: `Transaction declined. Requested: ${selectedBalance.currency_symbol}${amount.toFixed(2)} ${selectedBalance.currency_code}, Available: ${selectedBalance.currency_symbol}${availableBalance.toFixed(2)} ${selectedBalance.currency_code}`,
            type: 'insufficient_balance',
            priority: 'high',
            data: {
              cardId: cardId,
              requestedAmount: amount,
              availableBalance: availableBalance,
              currency: selectedBalance.currency_code,
              currencySymbol: selectedBalance.currency_symbol
            }
          };

          // Display error to user in the modal
          setTransactionError(`Insufficient balance! Available: ${selectedBalance.currency_symbol}${availableBalance.toFixed(2)} ${selectedBalance.currency_code}, Requested: ${selectedBalance.currency_symbol}${amount.toFixed(2)} ${selectedBalance.currency_code}`);

          // TODO: Send alert to alert service when WebSocket integration is implemented
          console.log('Insufficient balance alert would be sent:', insufficientBalanceAlert);

          return;
        }
      }

      const transactionData = {
        cardId: cardId,
        transactionType: transactionType,
        amount: amount,
        currencyId: currencyId,
        transactionDate: new Date().toISOString(),
        merchantName: newTransaction.merchantName || undefined,
        description: newTransaction.description || undefined
      };

      console.log('Sending transaction data:', transactionData);
      const response = await transactionService.createTransaction(transactionData);
      
      // Check if transaction requires verification (status 202)
      if (response.status === 202 && response.data.data?.requires_verification) {
        // Show verification required message instead of closing modal
        setTransactionError({
          type: 'verification_required',
          title: 'Email Verification Required',
          message: response.data.message,
          instruction: response.data.data.instruction,
          details: `Transaction ID: ${response.data.data.transaction_id}`
        });
        
        // Clear the form but keep modal open to show verification message
        setNewTransaction({
          type: 'DEPOSIT',
          amount: '',
          currencyId: '',
          merchantName: '',
          description: ''
        });
        
        // Don't close the modal, let user see the verification message
        console.log('Verification required response:', response.data);
        return;
      }
      
      // Normal successful transaction - close modal and refresh
      setShowAddTransactionModal(false);
      setTransactionError(null);
      setNewTransaction({
        type: 'DEPOSIT',
        amount: '',
        currencyId: '',
        merchantName: '',
        description: ''
      });
      fetchCardDetails();
    } catch (err) {
      setTransactionError(`Failed to add transaction: ${err.response?.data?.message || err.message}`);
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
      </Container>
    );
  }

  return (
    <Container className="py-4">
      {/* Header */}
      <Row className="mb-4">
        <Col>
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
                      <th>Actions</th>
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
                        <td>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleTopUpClick(balance)}
                          >
                            <FaPlus className="me-1" />
                            Top Up
                          </Button>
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
                onClick={() => {
                  setShowAddTransactionModal(true);
                  setTransactionError(null);
                }}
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
                          <Badge 
                            bg={getStatusVariant(transaction.status)}
                            className="px-2 py-1"
                          >
                            {transaction.status}
                          </Badge>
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
              <>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Base Currency</Form.Label>
                      <Form.Control
                        type="text"
                        value="INR"
                        disabled
                        className="bg-light"
                      />
                      <Form.Text className="text-muted">
                        Base currency is fixed to INR
                      </Form.Text>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Amount in INR</Form.Label>
                      <Form.Control
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={newCurrency.amountInINR}
                        onChange={(e) => {
                          const amount = e.target.value;
                          setNewCurrency({ ...newCurrency, amountInINR: amount });
                          if (amount && newCurrency.targetCurrency) {
                            convertCurrency(amount, newCurrency.targetCurrency);
                          }
                        }}
                        required
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Target Currency</Form.Label>
                      <Form.Select
                        value={newCurrency.targetCurrency}
                        onChange={(e) => {
                          const targetCurrency = e.target.value;
                          setNewCurrency({ ...newCurrency, targetCurrency });
                          if (newCurrency.amountInINR && targetCurrency) {
                            convertCurrency(newCurrency.amountInINR, targetCurrency);
                          }
                        }}
                        required
                      >
                        <option value="">Select Target Currency</option>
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
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Converted Amount</Form.Label>
                      <div className="input-group">
                        <Form.Control
                          type="text"
                          value={newCurrency.convertedAmount}
                          disabled
                          className="bg-light"
                        />
                        {isLoadingRate && (
                          <div className="input-group-text">
                            <Spinner animation="border" size="sm" />
                          </div>
                        )}
                      </div>
                      <Form.Text className="text-muted">
                        {exchangeRate && (
                          <>Exchange Rate: 1 INR = {exchangeRate} {newCurrency.targetCurrency}</>
                        )}
                      </Form.Text>
                    </Form.Group>
                  </Col>
                </Row>
              </>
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

      {/* Top Up Currency Modal */}
      <Modal
        show={showTopUpModal}
        onHide={() => setShowTopUpModal(false)}
        backdrop="static"
        keyboard={false}
      >
        <Modal.Header closeButton>
          <Modal.Title>Top Up {topUpData.currencyCode}</Modal.Title>
        </Modal.Header>
        <Form onSubmit={(e) => { e.preventDefault(); handleTopUpSubmit(); }}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Base Currency</Form.Label>
                  <Form.Control
                    type="text"
                    value="INR"
                    disabled
                    className="bg-light"
                  />
                  <Form.Text className="text-muted">
                    Base currency is fixed to INR
                  </Form.Text>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Amount in INR</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={topUpData.amountInINR}
                    onChange={(e) => {
                      const amount = e.target.value;
                      setTopUpData({ ...topUpData, amountInINR: amount });
                      if (amount && topUpData.currencyCode) {
                        convertTopUpCurrency(amount, topUpData.currencyCode);
                      }
                    }}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Target Currency</Form.Label>
                  <Form.Control
                    type="text"
                    value={topUpData.currencyCode}
                    disabled
                    className="bg-light"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Converted Amount</Form.Label>
                  <div className="input-group">
                    <Form.Control
                      type="text"
                      value={topUpData.convertedAmount}
                      disabled
                      className="bg-light"
                    />
                    <span className="input-group-text">{topUpData.currencyCode}</span>
                  </div>
                  {isLoadingRate && (
                    <div className="d-flex align-items-center mt-2">
                      <Spinner animation="border" size="sm" className="me-2" />
                      <small className="text-muted">Fetching exchange rate...</small>
                    </div>
                  )}
                </Form.Group>
              </Col>
            </Row>

            <Form.Text className="text-muted">
              {exchangeRate && (
                <>Exchange Rate: 1 INR = {exchangeRate} {topUpData.currencyCode}</>
              )}
            </Form.Text>

            {transactionError && (
              <Alert variant="danger" className="mt-3">
                {transactionError}
              </Alert>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="secondary"
              onClick={() => setShowTopUpModal(false)}
              disabled={topUpData.isLoading}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={!topUpData.amountInINR || !topUpData.convertedAmount || topUpData.isLoading}
            >
              {topUpData.isLoading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Processing...
                </>
              ) : (
                <>
                  <FaPlus className="me-2" />
                  Top Up Balance
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Add Transaction Modal */}
      <Modal
        show={showAddTransactionModal}
        onHide={() => {
          setShowAddTransactionModal(false);
          setTransactionError(null); // Clear error when modal closes
        }}
        backdrop="static"
        keyboard={false}
      >
        <Modal.Header closeButton>
          <Modal.Title>Add Transaction</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleAddTransaction}>
          <Modal.Body>
            {transactionError && (
              <Alert 
                variant={
                  (transactionError && typeof transactionError === 'object' && transactionError.type === 'verification_required') 
                    ? 'warning' 
                    : 'danger'
                } 
                className="mb-3"
              >
                {typeof transactionError === 'object' ? (
                  <div>
                    <Alert.Heading className="h6">{transactionError.title}</Alert.Heading>
                    <p className="mb-2">{transactionError.message}</p>
                    <small className="text-muted">
                      {transactionError.instruction}
                      <br />
                      {transactionError.details}
                    </small>
                  </div>
                ) : (
                  transactionError
                )}
              </Alert>
            )}
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Transaction Type</Form.Label>
                  <Form.Select
                    value={newTransaction.type}
                    onChange={(e) => setNewTransaction({ ...newTransaction, type: e.target.value })}
                    required
                  >
                    <option value="DEPOSIT">Deposit</option>
                    <option value="WITHDRAWAL">Withdrawal</option>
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
                    onChange={(e) => setNewTransaction({ ...newTransaction, amount: e.target.value })}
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
                    onChange={(e) => setNewTransaction({ ...newTransaction, currencyId: e.target.value })}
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
                    onChange={(e) => setNewTransaction({ ...newTransaction, merchantName: e.target.value })}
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
                onChange={(e) => setNewTransaction({ ...newTransaction, description: e.target.value })}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowAddTransactionModal(false)}>
              {balances.length === 0 ? 'Close' : 
               (transactionError && typeof transactionError === 'object' && transactionError.type === 'verification_required') 
                 ? 'Close' : 'Cancel'}
            </Button>
            {balances.length > 0 && !(transactionError && typeof transactionError === 'object' && transactionError.type === 'verification_required') && (
              <Button variant="primary" type="submit">
                Add Transaction
              </Button>
            )}
            {transactionError && typeof transactionError === 'object' && transactionError.type === 'verification_required' && (
              <Button 
                variant="info" 
                onClick={() => {
                  setShowAddTransactionModal(false);
                  setTransactionError(null);
                  fetchCardDetails(); // Refresh to show pending transaction
                }}
              >
                OK, Check Email
              </Button>
            )}
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default CardDetails;
