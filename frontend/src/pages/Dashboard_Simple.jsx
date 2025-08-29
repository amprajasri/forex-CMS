import React from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { useSelector } from 'react-redux';
import { FaCreditCard } from 'react-icons/fa';

const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);

  return (
    <Container fluid>
      <Row className="mb-4">
        <Col>
          <h1 className="h3 mb-0">Welcome to Dashboard!</h1>
          <p className="text-muted">Hello {user?.firstName || 'User'}!</p>
        </Col>
      </Row>

      <Row className="mb-4">
        <Col>
          <Card className="shadow">
            <Card.Body className="text-center py-5">
              <FaCreditCard size={64} className="text-primary mb-3" />
              <h3>Dashboard Loaded Successfully!</h3>
              <p className="text-muted">This is a simplified dashboard for testing routing.</p>
              <Button variant="primary" size="lg">
                🎉 Navigation Works!
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Dashboard;
