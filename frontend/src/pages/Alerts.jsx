import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Badge,
  Alert,
  Spinner,
  Pagination
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import {
  getAlerts,
  markAlertAsRead,
  clearAllAlerts
} from '../store/slices/alertSlice';
import {
  FaBell,
  FaExclamationTriangle,
  FaInfoCircle,
  FaCheckCircle,
  FaTrash
} from 'react-icons/fa';

const Alerts = () => {
  const dispatch = useDispatch();
  const { alerts, isLoading, error, pagination } = useSelector((state) => state.alerts);
  const { user } = useSelector((state) => state.auth);

  const [currentPage, setCurrentPage] = useState(1);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (user?.id) {
      dispatch(getAlerts({ 
        page: currentPage, 
        limit: 10,
        filter: filter !== 'all' ? filter : undefined
      }));
    }
  }, [dispatch, user, currentPage, filter]);

  const handleMarkAsRead = async (alertId) => {
    await dispatch(markAlertAsRead(alertId));
  };

  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to clear all alerts?')) {
      await dispatch(clearAllAlerts());
    }
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'SECURITY':
        return <FaExclamationTriangle className="text-danger" />;
      case 'TRANSACTION':
        return <FaInfoCircle className="text-info" />;
      case 'SYSTEM':
        return <FaBell className="text-warning" />;
      default:
        return <FaInfoCircle className="text-secondary" />;
    }
  };

  const getAlertVariant = (type, isRead) => {
    if (isRead) return 'light';
    
    switch (type) {
      case 'SECURITY':
        return 'danger';
      case 'TRANSACTION':
        return 'info';
      case 'SYSTEM':
        return 'warning';
      default:
        return 'secondary';
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMs = now - date;
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    return date.toLocaleDateString();
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  if (isLoading && alerts.length === 0) {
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
              <FaBell className="me-2" />
              Notifications & Alerts
            </h2>
            {alerts.length > 0 && (
              <Button 
                variant="outline-danger" 
                size="sm"
                onClick={handleClearAll}
              >
                <FaTrash className="me-2" />
                Clear All
              </Button>
            )}
          </div>
        </Col>
      </Row>

      <Row className="mb-3">
        <Col md={6}>
          <Form.Group>
            <Form.Label>Filter by Type</Form.Label>
            <Form.Select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">All Alerts</option>
              <option value="SECURITY">Security Alerts</option>
              <option value="TRANSACTION">Transaction Alerts</option>
              <option value="SYSTEM">System Notifications</option>
              <option value="unread">Unread Only</option>
            </Form.Select>
          </Form.Group>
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
        <Col>
          {alerts.length === 0 ? (
            <Card className="text-center py-5">
              <Card.Body>
                <FaBell size={64} className="text-muted mb-3" />
                <h4>No Alerts Found</h4>
                <p className="text-muted">
                  {filter === 'all' 
                    ? "You don't have any notifications at the moment."
                    : `No ${filter.toLowerCase()} alerts found.`
                  }
                </p>
              </Card.Body>
            </Card>
          ) : (
            <Card>
              <Card.Body className="p-0">
                {alerts.map((alert, index) => (
                  <div 
                    key={alert.id}
                    className={`border-bottom p-3 ${!alert.isRead ? 'bg-light' : ''}`}
                    style={{ cursor: alert.isRead ? 'default' : 'pointer' }}
                    onClick={() => !alert.isRead && handleMarkAsRead(alert.id)}
                  >
                    <Row className="align-items-center">
                      <Col xs="auto">
                        {getAlertIcon(alert.type)}
                      </Col>
                      <Col>
                        <div className="d-flex justify-content-between align-items-start">
                          <div className="flex-grow-1">
                            <h6 className={`mb-1 ${!alert.isRead ? 'fw-bold' : ''}`}>
                              {alert.title}
                            </h6>
                            <p className="mb-1 text-muted small">
                              {alert.message}
                            </p>
                            <small className="text-muted">
                              {formatTimestamp(alert.createdAt)}
                            </small>
                          </div>
                          <div className="ms-3">
                            <Badge bg={getAlertVariant(alert.type, alert.isRead)}>
                              {alert.type}
                            </Badge>
                            {!alert.isRead && (
                              <Badge bg="primary" className="ms-1">
                                New
                              </Badge>
                            )}
                          </div>
                        </div>
                      </Col>
                      {!alert.isRead && (
                        <Col xs="auto">
                          <Button
                            variant="outline-success"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkAsRead(alert.id);
                            }}
                          >
                            <FaCheckCircle />
                          </Button>
                        </Col>
                      )}
                    </Row>
                  </div>
                ))}
              </Card.Body>
            </Card>
          )}

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="d-flex justify-content-center mt-4">
              <Pagination>
                <Pagination.Prev 
                  disabled={pagination.currentPage === 1}
                  onClick={() => handlePageChange(pagination.currentPage - 1)}
                />
                
                {[...Array(pagination.totalPages)].map((_, index) => {
                  const page = index + 1;
                  return (
                    <Pagination.Item
                      key={page}
                      active={page === pagination.currentPage}
                      onClick={() => handlePageChange(page)}
                    >
                      {page}
                    </Pagination.Item>
                  );
                })}
                
                <Pagination.Next 
                  disabled={pagination.currentPage === pagination.totalPages}
                  onClick={() => handlePageChange(pagination.currentPage + 1)}
                />
              </Pagination>
            </div>
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default Alerts;
