import React from 'react';
import { Navbar as BootstrapNavbar, Nav, Container, NavDropdown } from 'react-bootstrap';
import { LinkContainer } from 'react-router-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../store/slices/authSlice';
import { FaUser, FaSignOutAlt, FaCreditCard, FaChartLine, FaHome, FaFileAlt } from 'react-icons/fa';

const Navbar = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = () => {
    dispatch(logoutUser());
  };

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
        <LinkContainer to="/dashboard">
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
            <span className="fw-bold text-dark" style={{ fontSize: '1.3rem' }}>Forex CMS</span>
          </BootstrapNavbar.Brand>
        </LinkContainer>
        
        <BootstrapNavbar.Toggle aria-controls="basic-navbar-nav" />
        <BootstrapNavbar.Collapse id="basic-navbar-nav">
          <Nav className="mx-auto">
            <LinkContainer to="/dashboard">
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
                <FaHome className="me-1" />
                Dashboard
              </Nav.Link>
            </LinkContainer>
            <LinkContainer to="/transactions">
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
                <FaChartLine className="me-1" />
                Transactions
              </Nav.Link>
            </LinkContainer>
            <LinkContainer to="/reports">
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
                <FaFileAlt className="me-1" />
                Reports
              </Nav.Link>
            </LinkContainer>
          </Nav>
          
          <Nav className="d-flex align-items-center">
            <NavDropdown 
              title={
                <span style={{ color: '#333', fontSize: '1rem', fontWeight: '500' }}>
                  <FaUser className="me-1" />
                  {user?.firstName} {user?.lastName}
                </span>
              } 
              id="user-nav-dropdown"
              align="end"
              style={{
                borderRadius: '25px',
                transition: 'all 0.3s ease'
              }}
            >
              <LinkContainer to="/profile">
                <NavDropdown.Item
                  style={{
                    color: '#333',
                    fontSize: '1rem',
                    transition: 'color 0.3s ease'
                  }}
                  onMouseEnter={(e) => e.target.style.color = '#4ecdc4'}
                  onMouseLeave={(e) => e.target.style.color = '#333'}
                >
                  <FaUser className="me-2" />
                  Profile
                </NavDropdown.Item>
              </LinkContainer>
              <NavDropdown.Divider />
              <NavDropdown.Item 
                onClick={handleLogout}
                style={{
                  color: '#333',
                  fontSize: '1rem',
                  transition: 'color 0.3s ease'
                }}
                onMouseEnter={(e) => e.target.style.color = '#dc3545'}
                onMouseLeave={(e) => e.target.style.color = '#333'}
              >
                <FaSignOutAlt className="me-2" />
                Logout
              </NavDropdown.Item>
            </NavDropdown>
          </Nav>
        </BootstrapNavbar.Collapse>
      </Container>
    </BootstrapNavbar>
  );
};

export default Navbar;
