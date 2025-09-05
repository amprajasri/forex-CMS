import React, { useState, useEffect } from 'react';
import { Container, Card, Button, Spinner, Alert, Tabs, Tab, Table } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaMoneyBillWave, FaHistory } from 'react-icons/fa';
import cardService from '../services/cardService';

const CardDetails = () => {
  const { cardId } = useParams();
  const navigate = useNavigate();
  
  const [card, setCard] = useState(null);
  const [balances, setBalances] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCardDetails = async () => {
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
    };

    fetchCardDetails();
  }, [cardId]);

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
      
      {/* Card Information */}
      <Card className="mb-4">
        <Card.Header>
          <h5>Card Information</h5>
        </Card.Header>
        <Card.Body>
          <p><strong>Card Number:</strong> **** **** **** {card?.card_number?.slice(-4)}</p>
          <p><strong>Bank:</strong> {card?.bank_name}</p>
          <p><strong>Status:</strong> {card?.is_blocked ? 'Blocked' : 'Active'}</p>
        </Card.Body>
      </Card>

      {/* Tabs */}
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
            <Card.Header>
              <h5>Currency Balances</h5>
            </Card.Header>
            <Card.Body>
              {balances.length > 0 ? (
                <Table responsive>
                  <thead>
                    <tr>
                      <th>Currency</th>
                      <th>Available Balance</th>
                      <th>Total Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.map((balance) => (
                      <tr key={balance.currency_id}>
                        <td><strong>{balance.currency_code}</strong></td>
                        <td>{balance.currency_symbol} {parseFloat(balance.available_balance || 0).toFixed(2)}</td>
                        <td><strong>{balance.currency_symbol} {parseFloat(balance.available_balance || 0).toFixed(2)}</strong></td>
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
    </Container>
  );
};

export default CardDetails;
