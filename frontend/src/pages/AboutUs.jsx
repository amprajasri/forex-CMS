
import React from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { FaCheckCircle } from 'react-icons/fa';

const benefits = [
  "RBI approved and regulated",
  "Zero markup on currency conversion", 
  "Global acceptance worldwide",
  "Real-time transaction notifications"
];

const AboutUs = () => {
  return (
    <div className="min-vh-100" style={{ backgroundColor: '#f8f9fa' }}>
      <Container className="py-5">
        <div className="text-center mb-5" style={{ paddingTop: '4rem', paddingBottom: '2rem' }}>
          <h1 className="display-4 fw-bold text-dark mb-4">
            About <span style={{ color: '#4ecdc4' }}>forexX</span>
          </h1>
          <p className="lead text-muted mx-auto" style={{ maxWidth: '48rem' }}>
            We are a leading provider of forex solutions, dedicated to making international transactions
            seamless and cost-effective for travelers and businesses alike.
          </p>
        </div>

        <Row className="align-items-center g-5">
          <Col lg={6}>
            <h2 className="h2 fw-bold text-dark mb-4">
              Our <span style={{ color: '#4ecdc4' }}>Mission</span>
            </h2>
            <p className="fs-5 text-muted mb-4" style={{ lineHeight: '1.6' }}>
              Our mission is to simplify international payments and provide travelers with the most
              convenient and secure way to manage their foreign currency needs.
            </p>
            <p className="fs-5 text-muted mb-4" style={{ lineHeight: '1.6' }}>
              We believe everyone should have access to fair exchange rates and transparent fees
              when traveling or conducting business internationally.
            </p>
            
            <div className="mb-4">
              {benefits.map((benefit, index) => (
                <div key={index} className="d-flex align-items-center mb-3">
                  <FaCheckCircle className="me-3" style={{ color: '#4ecdc4', fontSize: '1.25rem' }} />
                  <span className="text-dark">{benefit}</span>
                </div>
              ))}
            </div>
          </Col>
          
          <Col lg={6}>
            <Card className="border-0 shadow-lg h-100" style={{ borderRadius: '1rem' }}>
              <Card.Body className="p-5">
                <h3 className="h3 fw-semibold text-dark mb-4">Our Values</h3>
                <div className="d-grid gap-4">
                  <div>
                    <h4 className="h5 fw-medium mb-2" style={{ color: '#4ecdc4' }}>Transparency</h4>
                    <p className="text-muted mb-0">
                      No hidden fees or charges. We believe in complete transparency in all our transactions.
                    </p>
                  </div>
                  <div>
                    <h4 className="h5 fw-medium mb-2" style={{ color: '#4ecdc4' }}>Security</h4>
                    <p className="text-muted mb-0">
                      Your financial security is our top priority with advanced encryption and fraud protection.
                    </p>
                  </div>
                  <div>
                    <h4 className="h5 fw-medium mb-2" style={{ color: '#4ecdc4' }}>Innovation</h4>
                    <p className="text-muted mb-0">
                      Continuously improving our services to provide the best experience for our customers.
                    </p>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default AboutUs;
