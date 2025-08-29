import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Table,
  Form,
  Button,
  Badge,
  Alert,
  Spinner,
  Modal
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import {
  getUserCards,
  createCard,
  updateCardStatus
} from '../store/slices/cardSlice';
import {
  FaCreditCard,
  FaPlus,
  FaEye,
  FaLock,
  FaUnlock
} from 'react-icons/fa';

const Cards = () => {
  const dispatch = useDispatch();
  const { cards, isLoading, error } = useSelector((state) => state.cards);
  const { user } = useSelector((state) => state.auth);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [createForm, setCreateForm] = useState({
    currency: 'USD',
    initialBalance: ''
  });

  useEffect(() => {
    if (user?.id) {
      dispatch(getUserCards());
    }
  }, [dispatch, user]);

  const handleCreateCard = async (e) => {
    e.preventDefault();
    
    const result = await dispatch(createCard({
      ...createForm,
      initialBalance: parseFloat(createForm.initialBalance) || 0
    }));

    if (result.meta.requestStatus === 'fulfilled') {
      setShowCreateModal(false);
      setCreateForm({ currency: 'USD', initialBalance: '' });
    }
  };

  const handleStatusChange = async (cardId, newStatus) => {
    await dispatch(updateCardStatus({ cardId, status: newStatus }));
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'ACTIVE': { variant: 'success', text: 'Active' },
      'BLOCKED': { variant: 'danger', text: 'Blocked' },
      'EXPIRED': { variant: 'secondary', text: 'Expired' },
      'INACTIVE': { variant: 'warning', text: 'Inactive' }
    };

    const config = statusConfig[status] || { variant: 'secondary', text: status };
    return <Badge bg={config.variant}>{config.text}</Badge>;
  };

  const formatCurrency = (amount, currency) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const formatCardNumber = (cardNumber) => {
    if (!cardNumber) return 'N/A';
    return cardNumber.replace(/(\d{4})/g, '$1 ').trim();
  };

  const maskCardNumber = (cardNumber) => {
    if (!cardNumber) return 'N/A';
    return `**** **** **** ${cardNumber.slice(-4)}`;
  };

  if (isLoading && cards.length === 0) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </Container>
    );
  }

  return (
    <Container>
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center">
            <h2>
              <FaCreditCard className="me-2" />
              My Forex Cards
            </h2>
            <Button 
              variant="primary" 
              onClick={() => setShowCreateModal(true)}
            >
              <FaPlus className="me-2" />
              Add New Card
            </Button>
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

      <Row>
        {cards.length === 0 ? (
          <Col>
            <Card className="text-center py-5">
              <Card.Body>
                <FaCreditCard size={64} className="text-muted mb-3" />
                <h4>No Forex Cards Found</h4>
                <p className="text-muted">Get started by adding your first forex card.</p>
                <Button 
                  variant="primary" 
                  onClick={() => setShowCreateModal(true)}
                >
                  <FaPlus className="me-2" />
                  Add Your First Card
                </Button>
              </Card.Body>
            </Card>
          </Col>
        ) : (
          cards.map((card) => (
            <Col md={6} lg={4} key={card.id} className="mb-4">
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <h5 className="card-title mb-0">{card.currency} Card</h5>
                    {getStatusBadge(card.status)}
                  </div>
                  
                  <div className="mb-3">
                    <small className="text-muted">Card Number</small>
                    <div className="font-monospace">
                      {maskCardNumber(card.cardNumber)}
                    </div>
                  </div>

                  <div className="mb-3">
                    <small className="text-muted">Balance</small>
                    <h4 className="text-primary mb-0">
                      {formatCurrency(card.balance, card.currency)}
                    </h4>
                  </div>

                  <div className="mb-3">
                    <small className="text-muted">Expires</small>
                    <div>{new Date(card.expiryDate).toLocaleDateString()}</div>
                  </div>

                  <div className="d-flex justify-content-between">
                    <Button
                      variant="outline-primary"
                      size="sm"
                      onClick={() => {
                        setSelectedCard(card);
                        setShowDetailsModal(true);
                      }}
                    >
                      <FaEye className="me-1" />
                      Details
                    </Button>
                    
                    {card.status === 'ACTIVE' ? (
                      <Button
                        variant="outline-warning"
                        size="sm"
                        onClick={() => handleStatusChange(card.id, 'BLOCKED')}
                      >
                        <FaLock className="me-1" />
                        Block
                      </Button>
                    ) : card.status === 'BLOCKED' ? (
                      <Button
                        variant="outline-success"
                        size="sm"
                        onClick={() => handleStatusChange(card.id, 'ACTIVE')}
                      >
                        <FaUnlock className="me-1" />
                        Unblock
                      </Button>
                    ) : null}
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))
        )}
      </Row>

      {/* Create Card Modal */}
      <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Add New Forex Card</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreateCard}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Currency</Form.Label>
              <Form.Select
                value={createForm.currency}
                onChange={(e) => setCreateForm({...createForm, currency: e.target.value})}
                required
              >
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
                <option value="JPY">JPY - Japanese Yen</option>
                <option value="CAD">CAD - Canadian Dollar</option>
                <option value="AUD">AUD - Australian Dollar</option>
                <option value="CHF">CHF - Swiss Franc</option>
                <option value="SGD">SGD - Singapore Dollar</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Initial Balance (Optional)</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0"
                value={createForm.initialBalance}
                onChange={(e) => setCreateForm({...createForm, initialBalance: e.target.value})}
                placeholder="0.00"
              />
              <Form.Text className="text-muted">
                You can load money later if you prefer to start with zero balance.
              </Form.Text>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Creating...
                </>
              ) : (
                'Create Card'
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Card Details Modal */}
      <Modal 
        show={showDetailsModal} 
        onHide={() => setShowDetailsModal(false)}
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>Card Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedCard && (
            <Row>
              <Col md={6}>
                <Table borderless>
                  <tbody>
                    <tr>
                      <td><strong>Card Number:</strong></td>
                      <td className="font-monospace">{formatCardNumber(selectedCard.cardNumber)}</td>
                    </tr>
                    <tr>
                      <td><strong>Currency:</strong></td>
                      <td>{selectedCard.currency}</td>
                    </tr>
                    <tr>
                      <td><strong>Balance:</strong></td>
                      <td className="text-primary">
                        <strong>{formatCurrency(selectedCard.balance, selectedCard.currency)}</strong>
                      </td>
                    </tr>
                    <tr>
                      <td><strong>Status:</strong></td>
                      <td>{getStatusBadge(selectedCard.status)}</td>
                    </tr>
                  </tbody>
                </Table>
              </Col>
              <Col md={6}>
                <Table borderless>
                  <tbody>
                    <tr>
                      <td><strong>Expiry Date:</strong></td>
                      <td>{new Date(selectedCard.expiryDate).toLocaleDateString()}</td>
                    </tr>
                    <tr>
                      <td><strong>CVV:</strong></td>
                      <td className="font-monospace">***</td>
                    </tr>
                    <tr>
                      <td><strong>Created:</strong></td>
                      <td>{new Date(selectedCard.createdAt).toLocaleDateString()}</td>
                    </tr>
                    <tr>
                      <td><strong>Last Updated:</strong></td>
                      <td>{new Date(selectedCard.updatedAt).toLocaleDateString()}</td>
                    </tr>
                  </tbody>
                </Table>
              </Col>
            </Row>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default Cards;
