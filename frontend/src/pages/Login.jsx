import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, clearError } from '../store/slices/authSlice';
import { FaEnvelope, FaLock, FaCreditCard, FaEye, FaEyeSlash } from 'react-icons/fa';
import { validateField, validateForm } from '../utils/validation';
import { useToastContext } from '../contexts/ToastContext';

const Login = () => {
  console.log('Login component mounting/rendering');
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [validated, setValidated] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading, isAuthenticated } = useSelector((state) => state.auth);
  const { showSuccess, showError } = useToastContext();

  // Debug: Track component lifecycle
  useEffect(() => {
    console.log('Login component mounted');
    return () => {
      console.log('Login component unmounting');
    };
  }, []);

  // Get registration success message from navigation state
  const registrationMessage = location.state?.message;
  const registrationEmail = location.state?.email;

  useEffect(() => {
    // Only redirect when user becomes authenticated
    console.log('Auth state changed - isAuthenticated:', isAuthenticated);
    console.log('Current location:', window.location.pathname);
    
    // Only redirect if we're still on the login page and user is authenticated
    if (isAuthenticated && window.location.pathname === '/login') {
      console.log('User is authenticated and on login page, redirecting to dashboard');
      navigate('/dashboard', { replace: true });
    } else if (isAuthenticated) {
      console.log('User is authenticated but not on login page, no redirect needed');
    } else {
      console.log('User is not authenticated, staying on login page');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    // Clear error when component mounts
    dispatch(clearError());
    
    // Pre-fill email if coming from registration
    if (registrationEmail) {
      setFormData(prev => ({
        ...prev,
        email: registrationEmail
      }));
    }
  }, [dispatch, registrationEmail]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Real-time validation
    if (validated) {
      const fieldName = name === 'password' ? 'loginPassword' : name;
      const validation = validateField(fieldName, value, formData);
      setFieldErrors(prev => ({
        ...prev,
        [name]: validation.isValid ? '' : validation.message
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent event bubbling
    
    console.log('Form submitted - preventing default and stopping propagation');
    
    setValidated(true);
    setIsSubmitting(true);

    // Check for empty fields first
    if (!formData.email.trim() || !formData.password.trim()) {
      setIsSubmitting(false);
      if (!formData.email.trim() && !formData.password.trim()) {
        showError('Missing Information', 'Please enter both your email and password to continue.');
      } else if (!formData.email.trim()) {
        showError('Email Required', 'Please enter your email address.');
      } else {
        showError('Password Required', 'Please enter your password.');
      }
      return;
    }

    // Validate form
    const validation = validateForm(formData, true); // true for login form
    setFieldErrors(validation.errors);

    if (!validation.isValid) {
      setIsSubmitting(false);
      
      // Show specific validation errors
      const errorMessages = Object.values(validation.errors).filter(Boolean);
      if (errorMessages.length > 0) {
        if (errorMessages.some(msg => msg.toLowerCase().includes('email'))) {
          showError('Invalid Email', 'Please enter a valid email address.');
        } else if (errorMessages.some(msg => msg.toLowerCase().includes('password'))) {
          showError('Password Required', 'Please enter your password.');
        } else {
          showError('Validation Error', 'Please fix the errors below and try again');
        }
      } else {
        showError('Validation Error', 'Please fill in all required fields correctly');
      }
      return;
    }

    try {
      console.log('Dispatching login action with:', formData);
      const result = await dispatch(loginUser(formData));
      console.log('Login dispatch result:', result);
      console.log('Login result type:', result.type);
      console.log('Login result payload:', result.payload);

      if (result.type === 'auth/login/fulfilled') {
        console.log('Login successful, navigating to dashboard');
        showSuccess('Login Successful!', 'Welcome back to Forex CMS');
        navigate('/dashboard', { replace: true });
      } else if (result.type === 'auth/login/rejected') {
        console.error('Login rejected:', result.payload);
        const errorMessage = result.payload || 'Invalid email or password';
        console.log('Processing error message:', errorMessage);
        
        // Handle specific error cases with detailed messages
        if (errorMessage.toLowerCase().includes('email is not registered')) {
          console.log('Showing email not found error');
          showError('Email Not Found', 'This email is not registered. Please sign up first or check your email address.');
        } else if (errorMessage.toLowerCase().includes('verify your email') || errorMessage.toLowerCase().includes('email_not_verified')) {
          console.log('Showing email not verified error');
          showError('Email Not Verified', 'Please verify your email address before logging in. Check your email for the verification link.');
        } else if (errorMessage.toLowerCase().includes('invalid email or password')) {
          console.log('Showing invalid credentials error');
          const toastId = showError('Invalid Credentials', 'The email or password you entered is incorrect. Please check your credentials and try again.');
          console.log('showError returned toast ID:', toastId);
        } else if (errorMessage.toLowerCase().includes('too many attempts')) {
          console.log('Showing account locked error');
          showError('Account Temporarily Locked', 'Too many failed login attempts. Please wait 15 minutes before trying again.');
        } else if (errorMessage.toLowerCase().includes('account locked') || errorMessage.toLowerCase().includes('account suspended')) {
          showError('Account Locked', 'Your account has been temporarily locked. Please contact support or try again later.');
        } else if (errorMessage.toLowerCase().includes('network') || errorMessage.toLowerCase().includes('connection')) {
          showError('Connection Error', 'Unable to connect to the server. Please check your internet connection and try again.');
        } else if (errorMessage.toLowerCase().includes('server error') || errorMessage.toLowerCase().includes('internal error')) {
          showError('Server Error', 'The server is experiencing issues. Please try again in a few moments.');
        } else {
          console.log('Showing generic login failed error');
          showError('Login Failed', errorMessage);
        }
      } else {
        console.log('Unexpected login result type:', result.type);
        showError('Login Error', 'An unexpected error occurred during login. Please try again.');
      }
    } catch (error) {
      console.error('Login error:', error);
      if (error.code === 'NETWORK_ERROR') {
        showError('Network Error', 'Unable to connect to the server. Please check your internet connection and try again.');
      } else if (error.message?.toLowerCase().includes('timeout')) {
        showError('Request Timeout', 'The login request timed out. Please check your connection and try again.');
      } else {
        showError('Login Error', 'An unexpected error occurred during login. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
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

              {registrationMessage && (
                <Alert variant="success" dismissible>
                  {registrationMessage}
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
                    disabled={isLoading || isSubmitting}
                    isInvalid={fieldErrors.email}
                  />
                  <Form.Control.Feedback type="invalid">
                    {fieldErrors.email || 'Please provide a valid email address.'}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label>
                    <FaLock className="me-2" />
                    Password
                  </Form.Label>
                  <div className="position-relative">
                    <Form.Control
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter your password"
                      required
                      disabled={isLoading || isSubmitting}
                      isInvalid={fieldErrors.password}
                    />
                    <Button
                      variant="link"
                      className="position-absolute end-0 top-50 translate-middle-y border-0 bg-transparent"
                      style={{ zIndex: 10, padding: '0.375rem 0.75rem' }}
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={isLoading || isSubmitting}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </Button>
                  </div>
                  <Form.Control.Feedback type="invalid">
                    {fieldErrors.password || 'Password is required.'}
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
                  disabled={isLoading || isSubmitting}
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
                    if (!isLoading && !isSubmitting) {
                      e.target.style.backgroundColor = '#44a08d';
                      e.target.style.borderColor = '#44a08d';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isLoading && !isSubmitting) {
                      e.target.style.backgroundColor = '#4ecdc4';
                      e.target.style.borderColor = '#4ecdc4';
                    }
                  }}
                >
                  {isLoading || isSubmitting ? (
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
    </>
  );
};

export default Login;
