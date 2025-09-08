import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { FaCreditCard } from 'react-icons/fa';

const Footer = () => {
  return (
    <footer className="bg-success text-white py-5">
      <Container>
        <Row>
          <Col lg={3} md={6} className="mb-4">
            <div className="d-flex align-items-center mb-3">
              <FaCreditCard className="me-2" size={24} />
              <h5 className="fw-bold mb-0">Forex accounting</h5>
            </div>
            <p className="mb-0 text-white-50 text-left">
              Your trusted partner for seamless international transactions and forex card
              solutions.
            </p>
          </Col>

          <Col lg={2} md={6} className="mb-4">
            <h6 className="fw-bold mb-3 text-left">Company</h6>
            <ul className="list-unstyled text-left">
              <li className="mb-2">
                <a href="/home" className="text-white-50 text-decoration-none">Home</a>
              </li>
              <li className="mb-2">
                <a href="/about-us" className="text-white-50 text-decoration-none">About Us</a>
              </li>
              <li className="mb-2">
                <a href="/services" className="text-white-50 text-decoration-none">Services</a>
              </li>
              <li className="mb-2">
                <a href="/contact-us" className="text-white-50 text-decoration-none">Contact</a>
              </li>
            </ul>
          </Col>

          <Col lg={2} md={6} className="mb-4">
            <h6 className="fw-bold mb-3 text-left">Services</h6>
            <ul className="list-unstyled text-left">
              <li className="mb-2">
                <span className="text-white-50">Forex Cards</span>
              </li>
              <li className="mb-2">
                <span className="text-white-50">Currency Exchange</span>
              </li>
              <li className="mb-2">
                <span className="text-white-50">Travel Insurance</span>
              </li>
              <li className="mb-2">
                <span className="text-white-50">Business Solutions</span>
              </li>
            </ul>
          </Col>

          <Col lg={2} md={6} className="mb-4">
            <h6 className="fw-bold mb-3 text-left">Legal</h6>
            <ul className="list-unstyled text-left">
              <li className="mb-2">
                <span className="text-white-50">Privacy Policy</span>
              </li>
              <li className="mb-2">
                <span className="text-white-50">Terms of Service</span>
              </li>
              <li className="mb-2">
                <span className="text-white-50">Cookie Policy</span>
              </li>
              <li className="mb-2">
                <span className="text-white-50">Disclaimer</span>
              </li>
            </ul>
          </Col>

          <Col lg={3} md={6} className="mb-4">
            <h6 className="fw-bold mb-3 text-left">Contact Info</h6>
            <p className="text-white-50 mb-2 text-left">
              Email: xxxxxxxxxxxxxxxxxxxx
            </p>
            <p className="text-white-50 mb-2 text-left">
              Phone: xxxxxxxxxxxxxxxxxx
            </p>
            <p className="text-white-50 mb-0 text-left">
              Address: xxxxxxxxxxxxxxxxxxxxxxxx
            </p>
          </Col>
        </Row>

        <hr className="my-4" />

        <div className="text-center">
          <p className="mb-0 text-white-50">
            Copyright © 2025 Forex accounting. Built with by Forex Accounting Team.
          </p>
        </div>
      </Container>
    </footer>
  );
};

export default Footer;