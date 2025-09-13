import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { FaCreditCard } from 'react-icons/fa';

const Footer = () => {
  return (
    <footer style={{ backgroundColor: '#4ecdc4' }} className="py-5">
      <Container>
        <Row>
          <Col lg={3} md={6} className="mb-4">
            <div className="d-flex align-items-center mb-3">
              <FaCreditCard className="me-2" size={24} />
              <h5 className="fw-bold mb-0" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Forex accounting</h5>
            </div>
            <p className="mb-0" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              Your trusted partner for seamless international transactions and forex card
              solutions.
            </p>
          </Col>

          <Col lg={2} md={6} className="mb-4">
            <h6 className="fw-bold mb-3" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Company</h6>
            <ul className="list-unstyled">
              <li className="mb-2">
                <a href="/home" className="text-decoration-none" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Home</a>
              </li>
              <li className="mb-2">
                <a href="/about-us" className="text-decoration-none" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>About Us</a>
              </li>
              <li className="mb-2">
                <a href="/services" className="text-decoration-none" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Services</a>
              </li>
              <li className="mb-2">
                <a href="/contact-us" className="text-decoration-none" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Contact</a>
              </li>
            </ul>
          </Col>

          <Col lg={2} md={6} className="mb-4">
            <h6 className="fw-bold mb-3" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Services</h6>
            <ul className="list-unstyled">
              <li className="mb-2">
                <span style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Forex Cards</span>
              </li>
              <li className="mb-2">
                <span style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Currency Exchange</span>
              </li>
              <li className="mb-2">
                <span style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Travel Insurance</span>
              </li>
              <li className="mb-2">
                <span style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Business Solutions</span>
              </li>
            </ul>
          </Col>

          <Col lg={2} md={6} className="mb-4">
            <h6 className="fw-bold mb-3" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Legal</h6>
            <ul className="list-unstyled">
              <li className="mb-2">
                <span style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Privacy Policy</span>
              </li>
              <li className="mb-2">
                <span style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Terms of Service</span>
              </li>
              <li className="mb-2">
                <span style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Cookie Policy</span>
              </li>
              <li className="mb-2">
                <span style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Disclaimer</span>
              </li>
            </ul>
          </Col>

          <Col lg={3} md={6} className="mb-4">
            <h6 className="fw-bold mb-3" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>Contact Info</h6>
            <p className="mb-2" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              Email: xxxxxxxxxxxxxxxxxxxx
            </p>
            <p className="mb-2" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              Phone: xxxxxxxxxxxxxxxxxx
            </p>
            <p className="mb-0" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              Address: xxxxxxxxxxxxxxxxxxxxxxxx
            </p>
          </Col>
        </Row>

        <hr className="my-4" />

        <div className="text-center">
          <p className="mb-0" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
            Copyright 2025 Forex accounting. Built with by Forex Accounting Team.
          </p>
        </div>
      </Container>
    </footer>
  );
};

export default Footer;