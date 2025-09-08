import React from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { FaBolt, FaLock, FaClock, FaGlobe, FaBell, FaCheckCircle } from 'react-icons/fa';

const Features = () => {
  return (
    <div>
      {/* Features Header */}
      <section className="py-5 bg-light">
        <Container>
          <div className="text-center mb-5">
            <h1 className="fw-bold mb-4" style={{ fontSize: '2.5rem' }}>
              Key <span className="text-success">Features</span>
            </h1>
            <p className="text-muted mx-auto" style={{ maxWidth: '700px', fontSize: '1.1rem', lineHeight: '1.6' }}>
              Discover the powerful features that make our forex cards the preferred choice for
              international travelers and businesses.
            </p>
          </div>
        </Container>
      </section>

      {/* Features Grid - 6 boxes in 2 columns */}
      <section className="py-5">
        <Container>
          <Row>
            {/* Left Column - 3 Features */}
            <Col lg={6} className="pe-lg-4">
              {/* Instant Activation */}
              <Card className="mb-4 feature-card" style={{
                borderRadius: '15px',
                minHeight: '200px',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '60px',
                        height: '60px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaBolt size={24} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem' }}>Instant Activation</h5>
                  </div>
                  <p className="text-muted mb-0 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    Activate your forex card instantly and start using it immediately for all your transactions without any delays.
                  </p>
                </Card.Body>
              </Card>

              {/* Advanced Security */}
              <Card className="mb-4 feature-card" style={{
                borderRadius: '15px',
                minHeight: '200px',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '60px',
                        height: '60px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaLock size={24} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem' }}>Advanced Security</h5>
                  </div>
                  <p className="text-muted mb-0 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    Enhanced protection with chip and PIN technology, 24/7 fraud monitoring, and instant blocking capabilities.
                  </p>
                </Card.Body>
              </Card>

              {/* 24/7 Support */}
              <Card className="mb-4 feature-card" style={{
                borderRadius: '15px',
                minHeight: '200px',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '60px',
                        height: '60px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaClock size={24} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem' }}>24/7 Support</h5>
                  </div>
                  <p className="text-muted mb-0 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    Round-the-clock customer support available for all your queries and assistance needs while traveling.
                  </p>
                </Card.Body>
              </Card>
            </Col>

            {/* Right Column - 3 Features */}
            <Col lg={6} className="ps-lg-4">
              {/* Global Acceptance */}
              <Card className="mb-4 feature-card" style={{
                borderRadius: '15px',
                minHeight: '200px',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '60px',
                        height: '60px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaGlobe size={24} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem' }}>Global Acceptance</h5>
                  </div>
                  <p className="text-muted mb-0 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    Widely accepted at millions of locations worldwide including ATMs, shops, hotels, and restaurants.
                  </p>
                </Card.Body>
              </Card>

              {/* Real-time Alerts */}
              <Card className="mb-4 feature-card" style={{
                borderRadius: '15px',
                minHeight: '200px',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '60px',
                        height: '60px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaBell size={24} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem' }}>Real-time Alerts</h5>
                  </div>
                  <p className="text-muted mb-0 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    Instant SMS and email notifications for all transactions, keeping you informed about your spending.
                  </p>
                </Card.Body>
              </Card>

              {/* Zero Foreign Fees */}
              <Card className="mb-4 feature-card" style={{
                borderRadius: '15px',
                minHeight: '200px',
                border: '2px solid #e0e0e0',
                transition: 'all 0.3s ease'
              }}>
                <Card.Body className="p-4 d-flex flex-column">
                  <div className="text-center mb-3">
                    <div
                      className="mx-auto d-flex align-items-center justify-content-center"
                      style={{
                        width: '60px',
                        height: '60px',
                        backgroundColor: '#e8f5e8',
                        borderRadius: '50%',
                        marginBottom: '15px'
                      }}
                    >
                      <FaCheckCircle size={24} className="text-success" />
                    </div>
                    <h5 className="fw-bold" style={{ fontSize: '1.3rem' }}>Zero Foreign Fees</h5>
                  </div>
                  <p className="text-muted mb-0 flex-grow-1 text-left" style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
                    No foreign transaction fees or currency conversion charges, saving you money on international purchases.
                  </p>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>

      <style jsx>{`
        .feature-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 20px rgba(0,0,0,0.1) !important;
          border-color: #28a745 !important;
        }
        
        .text-left {
          text-align: left;
        }
        
        @media (max-width: 992px) {
          .pe-lg-4, .ps-lg-4 {
            padding-right: 0 !important;
            padding-left: 0 !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Features;