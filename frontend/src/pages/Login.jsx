import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, clearError } from '../store/slices/authSlice';
import { FaEnvelope, FaLock, FaCreditCard } from 'react-icons/fa';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [validated, setValidated] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, error, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    console.log('Login component - Auth state:', { isAuthenticated, isLoading, error });
    if (isAuthenticated) {
      console.log('User is authenticated, redirecting to dashboard');
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate, isLoading, error]);

  useEffect(() => {
    // Clear error when component mounts
    dispatch(clearError());
  }, [dispatch]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;

    if (form.checkValidity() === false) {
      e.stopPropagation();
      setValidated(true);
      return;
    }

    setValidated(true);
    try {
      console.log('Dispatching login action with:', formData);
      const result = await dispatch(loginUser(formData));
      console.log('Login dispatch result:', result);

      if (result.type === 'auth/login/fulfilled') {
        console.log('Login successful, navigating to dashboard');
        navigate('/dashboard', { replace: true });
      } else if (result.type === 'auth/login/rejected') {
        console.error('Login rejected:', result.payload);
      }
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  return (
    <Container fluid className="vh-100 bg-light">
      <Row className="h-100 justify-content-center align-items-center">
        <Col md={6} lg={4}>
          <Card className="shadow">
            <Card.Body className="p-5">
              <div className="text-center mb-4">
                <div
                  className="mx-auto d-flex align-items-center justify-content-center mb-3"
                  style={{
                    width: '80px',
                    height: '80px',
                    backgroundColor: '#4ecdc4',
                    borderRadius: '50%'
                  }}
                >
                  <FaCreditCard size={40} className="text-white" />
                </div>
                <h2 className="fw-bold" style={{ color: '#2c3e50' }}>Forex CMS</h2>
                <p className="text-muted">Sign in to your account</p>
              </div>

              {error && (
                <Alert variant="danger" dismissible onClose={() => dispatch(clearError())}>
                  {error}
                </Alert>
              )}

              <Form noValidate validated={validated} onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>
                    <FaEnvelope className="me-2" />
                    Email Address
                  </Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    required
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    Please provide a valid email address.
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label>
                    <FaLock className="me-2" />
                    Password
                  </Form.Label>
                  <Form.Control
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    Password is required.
                  </Form.Control.Feedback>
                  <div className="text-end mt-2">
                    <Link
                      to="/forgot-password"
                      className="text-decoration-none small"
                      style={{ color: '#4ecdc4' }}
                      onMouseEnter={(e) => e.target.style.color = '#44a08d'}
                      onMouseLeave={(e) => e.target.style.color = '#4ecdc4'}
                    >
                      Forgot Password?
                    </Link>
                  </div>
                </Form.Group>

                <Button
                  type="submit"
                  className="w-100 mb-3"
                  disabled={isLoading}
                  size="lg"
                  style={{
                    backgroundColor: '#4ecdc4',
                    borderColor: '#4ecdc4',
                    color: 'white',
                    borderRadius: '25px',
                    fontWeight: '600',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.backgroundColor = '#44a08d';
                    e.target.style.borderColor = '#44a08d';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.backgroundColor = '#4ecdc4';
                    e.target.style.borderColor = '#4ecdc4';
                  }}
                >
                  {isLoading ? (
                    <>
                      <Spinner
                        as="span"
                        animation="border"
                        size="sm"
                        role="status"
                        aria-hidden="true"
                        className="me-2"
                      />
                      Signing in...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </Button>

                <div className="text-center">
                  <p className="mb-0">
                    Don't have an account?{' '}
                    <Link
                      to="/register"
                      className="text-decoration-none"
                      style={{ color: '#4ecdc4', fontWeight: '500' }}
                      onMouseEnter={(e) => e.target.style.color = '#44a08d'}
                      onMouseLeave={(e) => e.target.style.color = '#4ecdc4'}
                    >
                      Sign up here
                    </Link>
                  </p>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Login;
