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
  Spinner,
  InputGroup
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { 
  fetchUserTransactions, 
  setFilters, 
  clearFilters,
  createTransaction,
  exportUserTransactions 
} from '../store/slices/transactionSlice';
import { 
  FaFilter, 
  FaDownload, 
  FaCreditCard,
  FaSearch,
  FaPlusCircle,
  FaSync,
  FaMoneyBillWave,
  FaReceipt
} from 'react-icons/fa';
import { toast } from 'react-toastify';

const Transactions = () => {
  const dispatch = useDispatch();
  const { 
    transactions = [], 
    pagination, 
    filters, 
    isLoading, 
    isCreating, 
    error 
  } = useSelector((state) => state.transactions);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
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
    dispatch(fetchUserTransactions(filters));
  }, [dispatch, filters]);

  const handleFilterChange = (filterName, value) => {
    dispatch(setFilters({ [filterName]: value, page: 1 }));
  };

  const handleClearFilters = () => {
    dispatch(clearFilters());
    setSearchTerm('');
  };

  const handlePageChange = (page) => {
    dispatch(setFilters({ page }));
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    if (value.length === 0 || value.length > 2) {
      handleFilterChange('search', value);
    }
  };

  const handleExport = async () => {
    try {
      await dispatch(exportUserTransactions(filters)).unwrap();
      toast.success('Transactions exported successfully!');
    } catch (error) {
      toast.error('Failed to export transactions: ' + error);
    }
  };

  const handleRefresh = () => {
    dispatch(fetchUserTransactions(filters));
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
        dispatch(fetchUserTransactions(filters));
        toast.success('Transaction added successfully!');
      }
    });
  };

  const getTransactionTypeVariant = (type) => {
    switch (type) {
      case 'CREDIT':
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

  const summary = transactions.reduce((acc, transaction) => {
    if (transaction.status === 'COMPLETED') {
      if (transaction.type === 'CREDIT') {
        acc.income += parseFloat(transaction.amount);
      } else {
        acc.expenses += parseFloat(transaction.amount);
      }
    }
    return acc;
  }, { income: 0, expenses: 0 });

  return (
    <Container fluid className="px-4">
      {/* Centered Transaction History Heading */}
      <Row className="mb-4">
        <Col className="text-center">
          <h1 className="h3 mb-1 fw-bold text-gradient">Transaction History</h1>
          <p className="text-muted mb-0">Manage and track your forex card transactions</p>
        </Col>
      </Row>

      {/* Refresh & New Transaction Buttons */}
      <Row className="mb-4">
        <Col className="d-flex justify-content-center gap-2">
          <Button 
            variant="outline-primary" 
            className="d-flex align-items-center"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <FaSync className="me-1" />
            Refresh
          </Button>
          <Button 
            variant="primary" 
            className="d-flex align-items-center"
            onClick={() => setShowAddModal(true)}
          >
            <FaPlusCircle className="me-1" />
            New Transaction
          </Button>
        </Col>
      </Row>

      {/* Summary Cards */}
      <Row className="mb-4">
        <Col md={4}>
          <Card className="border-0 shadow-sm h-100 summary-card">
            <Card.Body className="p-3">
              <div className="d-flex align-items-center">
                <div className="flex-grow-1">
                  <p className="text-muted mb-0">Total Income</p>
                  <h4 className="fw-bold mb-0 text-success">
                    ${summary.income.toFixed(2)}
                  </h4>
                </div>
                <div className="bg-success bg-opacity-10 p-3 rounded">
                  <FaMoneyBillWave size={24} className="text-success" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border-0 shadow-sm h-100 summary-card">
            <Card.Body className="p-3">
              <div className="d-flex align-items-center">
                <div className="flex-grow-1">
                  <p className="text-muted mb-0">Total Expenses</p>
                  <h4 className="fw-bold mb-0 text-danger">
                    ${summary.expenses.toFixed(2)}
                  </h4>
                </div>
                <div className="bg-danger bg-opacity-10 p-3 rounded">
                  <FaReceipt size={24} className="text-danger" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border-0 shadow-sm h-100 summary-card">
            <Card.Body className="p-3">
              <div className="d-flex align-items-center">
                <div className="flex-grow-1">
                  <p className="text-muted mb-0">Net Balance</p>
                  <h4 className="fw-bold mb-0 text-primary">
                    ${(summary.income - summary.expenses).toFixed(2)}
                  </h4>
                </div>
                <div className="bg-primary bg-opacity-10 p-3 rounded">
                  <FaCreditCard size={24} className="text-primary" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Search and Filter Bar */}
      <Row className="mb-4">
        <Col>
          <Card className="border-0 shadow-sm">
            <Card.Body className="py-3">
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                <div className="flex-grow-1">
                  <InputGroup>
                    <InputGroup.Text className="bg-transparent">
                      <FaSearch className="text-muted" />
                    </InputGroup.Text>
                    <Form.Control
                      type="text"
                      placeholder="Search transactions by merchant, description, or amount..."
                      value={searchTerm}
                      onChange={handleSearch}
                    />
                  </InputGroup>
                </div>
                <div className="d-flex gap-2">
                  <Button 
                    variant={showFilters ? "primary" : "outline-primary"} 
                    className="d-flex align-items-center"
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    <FaFilter className="me-1" />
                    {showFilters ? 'Hide Filters' : 'Show Filters'}
                  </Button>
                  <Button 
                    variant="outline-info" 
                    className="d-flex align-items-center"
                    onClick={handleExport}
                    disabled={isLoading}
                  >
                    <FaDownload className="me-1" />
                    Export
                  </Button>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Filters Section */}
      {showFilters && (
        <Row className="mb-4">
          <Col>
            <Card className="border-0 shadow-sm">
              <Card.Body>
                <h6 className="mb-3 fw-semibold">Filter Transactions</h6>
                <Row>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Transaction Type</Form.Label>
                      <Form.Select 
                        value={filters.type || ''}
                        onChange={(e) => handleFilterChange('type', e.target.value || null)}
                        className="filter-select"
                      >
                        <option value="">All Types</option>
                        <option value="WITHDRAWAL">Withdrawal</option>
                        <option value="DEPOSIT">Deposit</option>
                        <option value="CREDIT">Credit</option>
                        <option value="DEBIT">Debit</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Status</Form.Label>
                      <Form.Select 
                        value={filters.status || ''}
                        onChange={(e) => handleFilterChange('status', e.target.value || null)}
                        className="filter-select"
                      >
                        <option value="">All Status</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="PENDING">Pending</option>
                        <option value="FAILED">Failed</option>
                        <option value="REVERSED">Reversed</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Start Date</Form.Label>
                      <Form.Control 
                        type="date"
                        value={filters.startDate || ''}
                        onChange={(e) => handleFilterChange('startDate', e.target.value || null)}
                        className="filter-input"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>End Date</Form.Label>
                      <Form.Control 
                        type="date"
                        value={filters.endDate || ''}
                        onChange={(e) => handleFilterChange('endDate', e.target.value || null)}
                        className="filter-input"
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <div className="d-flex justify-content-end mt-3">
                  <Button 
                    variant="outline-secondary" 
                    onClick={handleClearFilters}
                  >
                    Clear All Filters
                  </Button>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Error Alert */}
      {error && (
        <Row className="mb-4">
          <Col>
            <Alert variant="danger" className="border-0 shadow-sm">
              <Alert.Heading>Error</Alert.Heading>
              {error}
            </Alert>
          </Col>
        </Row>
      )}

      {/* Transactions Table */}
      <Row>
        <Col>
          <Card className="border-0 shadow-sm table-card">
            <Card.Body className="p-0">
              {isLoading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </Spinner>
                  <p className="mt-2 text-muted">Loading transactions...</p>
                </div>
              ) : transactions && transactions.length > 0 ? (
                <>
                  <div className="table-responsive">
                    <Table hover className="mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Date & Time</th>
                          <th>Card Details</th>
                          <th>Merchant/Description</th>
                          <th>Type</th>
                          <th className="text-end">Amount</th>
                          <th>Currency</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.map((transaction) => (
                          <tr key={transaction.id} className="transaction-row">
                            <td>
                              <div>
                                <div className="fw-semibold">
                                  {new Date(transaction.created_at).toLocaleDateString()}
                                </div>
                                <small className="text-muted">
                                  {new Date(transaction.created_at).toLocaleTimeString()}
                                </small>
                              </div>
                            </td>
                            <td>
                              <div>
                                <div className="fw-semibold">
                                  {transaction.bank_name || 'N/A'}
                                </div>
                                <small className="text-muted">
                                  ****{transaction.card_number?.slice(-4) || '****'}
                                </small>
                              </div>
                            </td>
                            <td>
                              <div>
                                <div className="fw-semibold">
                                  {transaction.merchant_name || 'N/A'}
                                </div>
                                {transaction.description && (
                                  <small className="text-muted text-truncate d-block" style={{maxWidth: '200px'}}>
                                    {transaction.description}
                                  </small>
                                )}
                              </div>
                            </td>
                            <td>
                              <Badge 
                                bg={getTransactionTypeVariant(transaction.type)}
                                className="px-3 py-2"
                              >
                                {transaction.type}
                              </Badge>
                            </td>
                            <td className="text-end fw-semibold">
                              <span className={transaction.type === 'CREDIT' ? 'text-success' : 'text-danger'}>
                                {transaction.currency_symbol || '$'}{parseFloat(transaction.amount).toFixed(2)}
                              </span>
                            </td>
                            <td>
                              <Badge bg="light" text="dark" className="currency-badge">
                                {transaction.currency_code || 'USD'}
                              </Badge>
                            </td>
                            <td>
                              <Badge 
                                bg={getStatusVariant(transaction.status)}
                                className="px-3 py-2 status-badge"
                              >
                                {transaction.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                  
                  {/* Pagination */}
                  {pagination.pages > 1 && (
                    <div className="d-flex justify-content-between align-items-center p-3 border-top">
                      <div className="text-muted">
                        Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                        {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                        {pagination.total} transactions
                      </div>
                      <div className="d-flex gap-2">
                        <Button 
                          variant="outline-primary" 
                          size="sm" 
                          disabled={pagination.page === 1}
                          onClick={() => handlePageChange(pagination.page - 1)}
                        >
                          Previous
                        </Button>
                        <div className="d-flex align-items-center px-3 bg-light rounded">
                          <span className="text-primary fw-semibold">
                            Page {pagination.page} of {pagination.pages}
                          </span>
                        </div>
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
                  <FaCreditCard size={64} className="text-muted mb-3 opacity-50" />
                  <h5 className="text-muted">No transactions found</h5>
                  <p className="text-muted mb-3">Try adjusting your search or filters</p>
                  <Button 
                    variant="outline-primary" 
                    onClick={handleClearFilters}
                  >
                    Clear Filters
                  </Button>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Add Transaction Modal */}
      <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold">Add New Transaction</Modal.Title>
        </Modal.Header>
        <Modal.Body className="pt-0">
          <Form>
            {/* Modal form content */}
          </Form>
        </Modal.Body>
        <Modal.Footer className="border-0">
          <Button variant="outline-secondary" onClick={() => setShowAddModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleAddTransaction}
            disabled={isCreating || !newTransaction.amount}
            className="px-4"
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

      <style jsx>{`
        .text-gradient {
          background: linear-gradient(90deg, #4ecdc4, #44a08d);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .summary-card {
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .summary-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15) !important;
        }
        .table-card {
          border-radius: 12px;
          overflow: hidden;
        }
        .transaction-row {
          transition: background-color 0.2s ease;
        }
        .transaction-row:hover {
          background-color: #f8f9fa;
        }
        .filter-select, .filter-input, .modal-input {
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 10px 12px;
        }
        .filter-select:focus, .filter-input:focus, .modal-input:focus {
          border-color: #4ecdc4;
          box-shadow: 0 0 0 0.2rem rgba(78, 205, 196, 0.25);
        }
        .status-badge, .currency-badge {
          border-radius: 6px;
          font-weight: 500;
        }
      `}</style>
    </Container>
  );
};

export default Transactions;
