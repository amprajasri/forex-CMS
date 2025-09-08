import React from 'react';
import { Navbar as BootstrapNavbar, Nav, Container, Button } from 'react-bootstrap';
import { LinkContainer } from 'react-router-bootstrap';
import { FaCreditCard } from 'react-icons/fa';

const PublicNavbar = () => {
    return (
        <BootstrapNavbar
            bg="white"
            expand="lg"
            className="shadow-sm py-3"
            style={{
                borderBottom: '1px solid #f0f0f0',
                transition: 'all 0.3s ease',
                position: 'sticky',
                top: 0,
                zIndex: 1020
            }}
        >
            <Container style={{ maxWidth: '95%' }}>
                <LinkContainer to="/">
                    <BootstrapNavbar.Brand className="d-flex align-items-center">
                        <div
                            className="me-2 d-flex align-items-center justify-content-center"
                            style={{
                                width: '40px',
                                height: '40px',
                                backgroundColor: '#4ecdc4',
                                borderRadius: '50%',
                                transition: 'transform 0.3s ease'
                            }}
                            onMouseEnter={(e) => e.target.style.transform = 'scale(1.1)'}
                            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                        >
                            <FaCreditCard className="text-white" size={20} />
                        </div>
                        <span className="fw-bold text-dark" style={{ fontSize: '1.3rem' }}>Forex accounting</span>
                    </BootstrapNavbar.Brand>
                </LinkContainer>

                <BootstrapNavbar.Toggle aria-controls="basic-navbar-nav" />
                <BootstrapNavbar.Collapse id="basic-navbar-nav">
                    {/* Centered Navigation Items */}
                    <Nav className="mx-auto">
                        <LinkContainer to="/">
                            <Nav.Link
                                className="mx-3 fw-medium position-relative"
                                style={{
                                    color: '#333',
                                    fontSize: '1rem',
                                    transition: 'color 0.3s ease',
                                    textDecoration: 'none'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.color = '#4ecdc4';
                                    e.target.style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.color = '#333';
                                    e.target.style.transform = 'translateY(0)';
                                }}
                            >
                                Home
                            </Nav.Link>
                        </LinkContainer>
                        <LinkContainer to="/about-us">
                            <Nav.Link
                                className="mx-3 fw-medium position-relative"
                                style={{
                                    color: '#333',
                                    fontSize: '1rem',
                                    transition: 'color 0.3s ease',
                                    textDecoration: 'none'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.color = '#4ecdc4';
                                    e.target.style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.color = '#333';
                                    e.target.style.transform = 'translateY(0)';
                                }}
                            >
                                About Us
                            </Nav.Link>
                        </LinkContainer>
                        <LinkContainer to="/services">
                            <Nav.Link
                                className="mx-3 fw-medium position-relative"
                                style={{
                                    color: '#333',
                                    fontSize: '1rem',
                                    transition: 'color 0.3s ease',
                                    textDecoration: 'none'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.color = '#4ecdc4';
                                    e.target.style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.color = '#333';
                                    e.target.style.transform = 'translateY(0)';
                                }}
                            >
                                Services
                            </Nav.Link>
                        </LinkContainer>
                        <LinkContainer to="/features">
                            <Nav.Link
                                className="mx-3 fw-medium position-relative"
                                style={{
                                    color: '#333',
                                    fontSize: '1rem',
                                    transition: 'color 0.3s ease',
                                    textDecoration: 'none'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.color = '#4ecdc4';
                                    e.target.style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.color = '#333';
                                    e.target.style.transform = 'translateY(0)';
                                }}
                            >
                                Features
                            </Nav.Link>
                        </LinkContainer>
                        <LinkContainer to="/contact-us">
                            <Nav.Link
                                className="mx-3 fw-medium position-relative"
                                style={{
                                    color: '#333',
                                    fontSize: '1rem',
                                    transition: 'color 0.3s ease',
                                    textDecoration: 'none'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.color = '#4ecdc4';
                                    e.target.style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.color = '#333';
                                    e.target.style.transform = 'translateY(0)';
                                }}
                            >
                                Contact Us
                            </Nav.Link>
                        </LinkContainer>
                    </Nav>

                    {/* Enhanced Login/Register Buttons */}
                    <Nav className="d-flex align-items-center">
                        <LinkContainer to="/login">
                            <Nav.Link className="me-3">
                                <Button
                                    variant="outline-success"
                                    className="fw-medium px-4 py-2"
                                    style={{
                                        borderColor: '#4ecdc4',
                                        color: '#4ecdc4',
                                        borderRadius: '25px',
                                        borderWidth: '2px',
                                        transition: 'all 0.3s ease',
                                        fontSize: '0.95rem'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.target.style.backgroundColor = '#4ecdc4';
                                        e.target.style.color = 'white';
                                        e.target.style.transform = 'translateY(-2px)';
                                        e.target.style.boxShadow = '0 4px 8px rgba(78, 205, 196, 0.3)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.target.style.backgroundColor = 'transparent';
                                        e.target.style.color = '#4ecdc4';
                                        e.target.style.transform = 'translateY(0)';
                                        e.target.style.boxShadow = 'none';
                                    }}
                                >
                                    Login
                                </Button>
                            </Nav.Link>
                        </LinkContainer>
                        <LinkContainer to="/register">
                            <Nav.Link>
                                <Button
                                    className="fw-medium px-4 py-2"
                                    style={{
                                        backgroundColor: '#4ecdc4',
                                        borderColor: '#4ecdc4',
                                        color: 'white',
                                        borderRadius: '25px',
                                        borderWidth: '2px',
                                        transition: 'all 0.3s ease',
                                        fontSize: '0.95rem'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.target.style.backgroundColor = '#44a08d';
                                        e.target.style.borderColor = '#44a08d';
                                        e.target.style.transform = 'translateY(-2px)';
                                        e.target.style.boxShadow = '0 6px 12px rgba(78, 205, 196, 0.4)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.target.style.backgroundColor = '#4ecdc4';
                                        e.target.style.borderColor = '#4ecdc4';
                                        e.target.style.transform = 'translateY(0)';
                                        e.target.style.boxShadow = 'none';
                                    }}
                                >
                                    Register
                                </Button>
                            </Nav.Link>
                        </LinkContainer>
                    </Nav>
                </BootstrapNavbar.Collapse>
            </Container>
        </BootstrapNavbar>
    );
};

export default PublicNavbar;