import React from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { FaCreditCard, FaExchangeAlt, FaShieldAlt, FaCog } from 'react-icons/fa';

const Services = () => {
  return (
    <div>
      {/* Services Header */}
      <section className="py-5 bg-light">
        <Container>
          <div className="text-center mb-5">
            <h1 className="fw-bold mb-4" style={{ fontSize: '2.5rem' }}>
              Our <span className="text-success">Services</span>
            </h1>
            <p className="text-muted mx-auto" style={{ maxWidth: '700px', fontSize: '1.1rem', lineHeight: '1.6' }}>
              We offer comprehensive forex solutions designed to meet all your international payment
              and travel currency needs.
            </p>
          </div>
        </Container>
      </section>

      {/* Services Grid - Smaller, Better Aligned Boxes */}
      <section className="py-5">
        <Container>
          <Row className="justify-content-center">
            {/* Forex Card Services */}
            <Col lg={5} md={6} className="mb-4">
              <Card className="h-100 service-card" style={{
                borderRadius: '15px',
                maxWidth: '400px',
                margin: '0 auto',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '70px',
                        height: '70px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaCreditCard size={28} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem', color: '#2c3e50' }}>Forex Card Services</h5>
                  </div>
                  <p className="text-muted mb-3 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    Multi-currency prepaid cards for international travel with competitive exchange rates.
                  </p>
                  <ul className="list-unstyled text-left">
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Multiple currency support</span>
                    </li>
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Instant reload facility</span>
                    </li>
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Worldwide acceptance</span>
                    </li>
                  </ul>
                </Card.Body>
              </Card>
            </Col>

            {/* Currency Exchange */}
            <Col lg={5} md={6} className="mb-4">
              <Card className="h-100 service-card" style={{
                borderRadius: '15px',
                maxWidth: '400px',
                margin: '0 auto',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '70px',
                        height: '70px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaExchangeAlt size={28} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem', color: '#2c3e50' }}>Currency Exchange</h5>
                  </div>
                  <p className="text-muted mb-3 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    Best exchange rates for 50+ currencies with transparent pricing and no hidden fees.
                  </p>
                  <ul className="list-unstyled text-left">
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Live rate updates</span>
                    </li>
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>No hidden fees</span>
                    </li>
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Quick processing</span>
                    </li>
                  </ul>
                </Card.Body>
              </Card>
            </Col>

            {/* Travel Insurance */}
            <Col lg={5} md={6} className="mb-4">
              <Card className="h-100 service-card" style={{
                borderRadius: '15px',
                maxWidth: '400px',
                margin: '0 auto',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '70px',
                        height: '70px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaShieldAlt size={28} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem', color: '#2c3e50' }}>Travel Insurance</h5>
                  </div>
                  <p className="text-muted mb-3 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    Comprehensive travel insurance coverage for medical emergencies and trip protection.
                  </p>
                  <ul className="list-unstyled text-left">
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Medical coverage</span>
                    </li>
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Trip protection</span>
                    </li>
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>24/7 assistance</span>
                    </li>
                  </ul>
                </Card.Body>
              </Card>
            </Col>

            {/* Card Management */}
            <Col lg={5} md={6} className="mb-4">
              <Card className="h-100 service-card" style={{
                borderRadius: '15px',
                maxWidth: '400px',
                margin: '0 auto',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '70px',
                        height: '70px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaCog size={28} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem', color: '#2c3e50' }}>Card Management</h5>
                  </div>
                  <p className="text-muted mb-3 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    Easy online management of your forex card through mobile app and web portal.
                  </p>
                  <ul className="list-unstyled text-left">
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Balance tracking</span>
                    </li>
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Transaction history</span>
                    </li>
                    <li className="mb-2 d-flex align-items-center">
                      <span className="text-success me-2 fw-bold">•</span>
                      <span style={{ fontSize: '0.9rem' }}>Card blocking</span>
                    </li>
                  </ul>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>

      <style jsx>{`
        .service-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 20px rgba(0,0,0,0.1) !important;
          border-color: #28a745 !important;
        }
        
        .text-left {
          text-align: left;
        }
      `}</style>
    </div>
  );
};

export default Services;