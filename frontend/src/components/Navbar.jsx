import React from 'react';
import { Navbar as BootstrapNavbar, Nav, Container, NavDropdown } from 'react-bootstrap';
import { LinkContainer } from 'react-router-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../store/slices/authSlice';
import { FaUser, FaSignOutAlt, FaCreditCard, FaChartLine, FaHome } from 'react-icons/fa';

const Navbar = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = () => {
    dispatch(logoutUser());
  };

  return (
    <BootstrapNavbar bg="dark" variant="dark" expand="lg" className="mb-4">
      <Container>
        <LinkContainer to="/dashboard">
          <BootstrapNavbar.Brand>
            <FaCreditCard className="me-2" />
            Forex CMS
          </BootstrapNavbar.Brand>
        </LinkContainer>
        
        <BootstrapNavbar.Toggle aria-controls="basic-navbar-nav" />
        <BootstrapNavbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            <LinkContainer to="/dashboard">
              <Nav.Link>
                <FaHome className="me-1" />
                Dashboard
              </Nav.Link>
            </LinkContainer>
            <LinkContainer to="/transactions">
              <Nav.Link>
                <FaChartLine className="me-1" />
                Transactions
              </Nav.Link>
            </LinkContainer>
          </Nav>
          
          <Nav>
            <NavDropdown 
              title={
                <>
                  <FaUser className="me-1" />
                  {user?.firstName} {user?.lastName}
                </>
              } 
              id="user-nav-dropdown"
              align="end"
            >
              <LinkContainer to="/profile">
                <NavDropdown.Item>
                  <FaUser className="me-2" />
                  Profile
                </NavDropdown.Item>
              </LinkContainer>
              <NavDropdown.Divider />
              <NavDropdown.Item onClick={handleLogout}>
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
