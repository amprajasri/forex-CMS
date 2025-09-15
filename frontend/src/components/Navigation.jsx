import React from 'react';
import { Navbar, Nav, Container, Dropdown, Badge } from 'react-bootstrap';
import { LinkContainer } from 'react-router-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout } from '../store/slices/authSlice';
import {
  FaHome,
  FaExchangeAlt,
  FaCreditCard,
  FaUser,
  FaSignOutAlt,
  FaBell,
  FaFileAlt
} from 'react-icons/fa';
import logo from '../WhatsApp_Image_2025-09-14_at_02.44.03_51162fea-removebg-preview.png';

const Navigation = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.alerts);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg" sticky="top">
      <Container>
        <LinkContainer to="/">
          <Navbar.Brand className="d-flex align-items-center">
            {/* Logo added here */}
            <img
              src={logo}
              alt="Forex CMS Logo"
              style={{
                height: '60px',
                marginRight: '15px',
                objectFit: 'contain',
                filter: 'brightness(1.1)'
              }}
            />
            <span className="fw-bold text-light">Forex CMS</span>
          </Navbar.Brand>
        </LinkContainer>
        
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            <LinkContainer to="/dashboard">
              <Nav.Link>
                <FaHome className="me-1" />
                Dashboard
              </Nav.Link>
            </LinkContainer>
            
            <LinkContainer to="/transactions">
              <Nav.Link>
                <FaExchangeAlt className="me-1" />
                Transactions
              </Nav.Link>
            </LinkContainer>
            
            <LinkContainer to="/cards">
              <Nav.Link>
                <FaCreditCard className="me-1" />
                Cards
              </Nav.Link>
            </LinkContainer>

            <LinkContainer to="/reports">
              <Nav.Link>
                <FaFileAlt className="me-1" />
                Reports
              </Nav.Link>
            </LinkContainer>
            
            <LinkContainer to="/alerts">
              <Nav.Link>
                <FaBell className="me-1" />
                Alerts
                {unreadCount > 0 && (
                  <Badge bg="danger" className="ms-1">
                    {unreadCount}
                  </Badge>
                )}
              </Nav.Link>
            </LinkContainer>
          </Nav>
          
          <Nav>
            <Dropdown align="end">
              <Dropdown.Toggle variant="outline-light" id="dropdown-basic">
                <FaUser className="me-1" />
                {user?.firstName || user?.email}
              </Dropdown.Toggle>

              <Dropdown.Menu>
                <LinkContainer to="/profile">
                  <Dropdown.Item>
                    <FaUser className="me-2" />
                    Profile
                  </Dropdown.Item>
                </LinkContainer>
                <Dropdown.Divider />
                <Dropdown.Item onClick={handleLogout}>
                  <FaSignOutAlt className="me-2" />
                  Logout
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default Navigation;
