import React, { useEffect, useState } from 'react';
import { 
  Container, 
  Row, 
  Col, 
  Card, 
  Table, 
  Button, 
  Form, 
  Badge,
  Modal,
  Alert,
  Spinner 
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { 
  fetchTransactions, 
  setFilters, 
  clearFilters,
  createTransaction 
} from '../store/slices/transactionSlice';
import { 
  FaPlus, 
  FaFilter, 
  FaDownload, 
  FaEye,
  FaCreditCard,
  FaSearch 
} from 'react-icons/fa';

const Transactions = () => {
  const dispatch = useDispatch();
  const { 
    transactions, 
    pagination, 
    filters, 
    isLoading, 
    isCreating, 
    error 
  } = useSelector((state) => state.transactions);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [newTransaction, setNewTransaction] = useState({
    cardId: '',
    transactionType: 'DEBIT',
    amount: '',
    currencyId: '',
    merchantName: '',
    description: '',
    transactionDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    dispatch(fetchTransactions(filters));
  }, [dispatch, filters]);

  const handleFilterChange = (filterName, value) => {
    dispatch(setFilters({ [filterName]: value }));
  };

  const handleClearFilters = () => {
    dispatch(clearFilters());
  };

  const handlePageChange = (page) => {
    dispatch(setFilters({ page }));
  };

  const handleAddTransaction = () => {
    dispatch(createTransaction(newTransaction)).then((result) => {
      if (result.meta.requestStatus === 'fulfilled') {
        setShowAddModal(false);
        setNewTransaction({
          cardId: '',
          transactionType: 'DEBIT',
          amount: '',
          currencyId: '',
          merchantName: '',
          description: '',
          transactionDate: new Date().toISOString().split('T')[0]
        });
        dispatch(fetchTransactions(filters));
      }
    });
  };

  const getTransactionTypeVariant = (type) => {
    switch (type) {
      case 'CREDIT':
      case 'LOAD':
        return 'success';
      case 'DEBIT':
      case 'WITHDRAWAL':
        return 'danger';
      default:
        return 'secondary';
    }
  };

  const getStatusVariant = (status) => {
    switch (status) {
      case 'COMPLETED':
        return 'success';
      case 'PENDING':
        return 'warning';
      case 'FAILED':
        return 'danger';
      case 'REVERSED':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  return (
    <Container fluid>
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h1 className="h3 mb-0">Transactions</h1>
              <p className="text-muted mb-0">Manage your forex card transactions</p>
            </div>
            <div>
              <Button 
                variant="outline-secondary" 
                className="me-2"
                onClick={() => setShowFilters(!showFilters)}
              >
                <FaFilter className="me-1" />
                Filters
              </Button>
              <Button 
                variant="outline-info" 
                className="me-2"
              >
                <FaDownload className="me-1" />
                Export
              </Button>
              <Button 
                variant="primary"
                onClick={() => setShowAddModal(true)}
              >
                <FaPlus className="me-1" />
                Add Transaction
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {/* Filters */}
      {showFilters && (
        <Row className="mb-4">
          <Col>
            <Card className="border-0 shadow-sm">
              <Card.Body>
                <Row>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Transaction Type</Form.Label>
                      <Form.Select 
                        value={filters.transactionType || ''}
                        onChange={(e) => handleFilterChange('transactionType', e.target.value || null)}
                      >
                        <option value="">All Types</option>
                        <option value="DEBIT">Debit</option>
                        <option value="CREDIT">Credit</option>
                        <option value="LOAD">Load</option>
                        <option value="WITHDRAWAL">Withdrawal</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Status</Form.Label>
                      <Form.Select 
                        value={filters.status || ''}
                        onChange={(e) => handleFilterChange('status', e.target.value || null)}
                      >
                        <option value="">All Status</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="PENDING">Pending</option>
                        <option value="FAILED">Failed</option>
                        <option value="REVERSED">Reversed</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={2}>
                    <Form.Group>
                      <Form.Label>Start Date</Form.Label>
                      <Form.Control 
                        type="date"
                        value={filters.startDate || ''}
                        onChange={(e) => handleFilterChange('startDate', e.target.value || null)}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={2}>
                    <Form.Group>
                      <Form.Label>End Date</Form.Label>
                      <Form.Control 
                        type="date"
                        value={filters.endDate || ''}
                        onChange={(e) => handleFilterChange('endDate', e.target.value || null)}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={2} className="d-flex align-items-end">
                    <Button 
                      variant="outline-secondary" 
                      onClick={handleClearFilters}
                      className="w-100"
                    >
                      Clear Filters
                    </Button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Error Alert */}
      {error && (
        <Row className="mb-4">
          <Col>
            <Alert variant="danger">{error}</Alert>
          </Col>
        </Row>
      )}

      {/* Transactions Table */}
      <Row>
        <Col>
          <Card className="border-0 shadow-sm">
            <Card.Body className="p-0">
              {isLoading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </Spinner>
                </div>
              ) : transactions.length > 0 ? (
                <>
                  <Table responsive hover className="mb-0">
                    <thead className="bg-light">
                      <tr>
                        <th>Date</th>
                        <th>Merchant</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Currency</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((transaction) => (
                        <tr key={transaction.id}>
                          <td>
                            {new Date(transaction.transaction_date).toLocaleDateString()}
                          </td>
                          <td>
                            <div>
                              <div className="fw-semibold">
                                {transaction.merchant_name || 'N/A'}
                              </div>
                              {transaction.description && (
                                <small className="text-muted">
                                  {transaction.description}
                                </small>
                              )}
                            </div>
                          </td>
                          <td>
                            <Badge bg={getTransactionTypeVariant(transaction.transaction_type)}>
                              {transaction.transaction_type}
                            </Badge>
                          </td>
                          <td className="fw-semibold">
                            {transaction.currency_symbol || '$'}{transaction.amount}
                          </td>
                          <td>
                            {transaction.currency_code || 'USD'}
                          </td>
                          <td>
                            <Badge bg={getStatusVariant(transaction.status)}>
                              {transaction.status}
                            </Badge>
                          </td>
                          <td>
                            <Button 
                              variant="outline-primary" 
                              size="sm"
                              title="View Details"
                            >
                              <FaEye />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  
                  {/* Pagination */}
                  {pagination.pages > 1 && (
                    <div className="d-flex justify-content-between align-items-center p-3 border-top">
                      <div className="text-muted">
                        Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                        {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                        {pagination.total} transactions
                      </div>
                      <div>
                        <Button 
                          variant="outline-primary" 
                          size="sm" 
                          disabled={pagination.page === 1}
                          onClick={() => handlePageChange(pagination.page - 1)}
                          className="me-2"
                        >
                          Previous
                        </Button>
                        <span className="me-2">
                          Page {pagination.page} of {pagination.pages}
                        </span>
                        <Button 
                          variant="outline-primary" 
                          size="sm"
                          disabled={pagination.page === pagination.pages}
                          onClick={() => handlePageChange(pagination.page + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-5">
                  <FaCreditCard size={64} className="text-muted mb-3" />
                  <h5 className="text-muted">No transactions found</h5>
                  <p className="text-muted">Start by adding your first transaction</p>
                  <Button 
                    variant="primary"
                    onClick={() => setShowAddModal(true)}
                  >
                    <FaPlus className="me-1" />
                    Add Transaction
                  </Button>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Add Transaction Modal */}
      <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Add New Transaction</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Transaction Type</Form.Label>
                  <Form.Select 
                    value={newTransaction.transactionType}
                    onChange={(e) => setNewTransaction({
                      ...newTransaction,
                      transactionType: e.target.value
                    })}
                  >
                    <option value="DEBIT">Debit</option>
                    <option value="CREDIT">Credit</option>
                    <option value="LOAD">Load</option>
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
                    placeholder="Enter amount"
                    value={newTransaction.amount}
                    onChange={(e) => setNewTransaction({
                      ...newTransaction,
                      amount: e.target.value
                    })}
                  />
                </Form.Group>
              </Col>
            </Row>
            
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Merchant Name</Form.Label>
                  <Form.Control 
                    type="text"
                    placeholder="Enter merchant name"
                    value={newTransaction.merchantName}
                    onChange={(e) => setNewTransaction({
                      ...newTransaction,
                      merchantName: e.target.value
                    })}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Transaction Date</Form.Label>
                  <Form.Control 
                    type="date"
                    value={newTransaction.transactionDate}
                    onChange={(e) => setNewTransaction({
                      ...newTransaction,
                      transactionDate: e.target.value
                    })}
                  />
                </Form.Group>
              </Col>
            </Row>
            
            <Form.Group className="mb-3">
              <Form.Label>Description</Form.Label>
              <Form.Control 
                as="textarea"
                rows={3}
                placeholder="Enter transaction description"
                value={newTransaction.description}
                onChange={(e) => setNewTransaction({
                  ...newTransaction,
                  description: e.target.value
                })}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleAddTransaction}
            disabled={isCreating || !newTransaction.amount}
          >
            {isCreating ? (
              <>
                <Spinner size="sm" className="me-2" />
                Adding...
              </>
            ) : (
              'Add Transaction'
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default Transactions;
