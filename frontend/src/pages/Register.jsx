import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner, ProgressBar } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser, clearError } from '../store/slices/authSlice';
import { FaUser, FaEnvelope, FaLock, FaPhone, FaCreditCard, FaEye, FaEyeSlash } from 'react-icons/fa';
import { validateField, validateForm, getPasswordStrength, formatPhoneNumber } from '../utils/validation';
import { useToast } from '../components/ToastNotification';

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
  });
  const [validated, setValidated] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordMatch, setPasswordMatch] = useState(true);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, error, isAuthenticated } = useSelector((state) => state.auth);
  const { showSuccess, showError, showWarning, ToastManager } = useToast();

  useEffect(() => {
    // Only redirect to dashboard if user was already authenticated (not from registration)
    if (isAuthenticated && !registrationSuccess) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate, registrationSuccess]);

  useEffect(() => {
    // Clear error when component mounts
    dispatch(clearError());
  }, [dispatch]);

  useEffect(() => {
    // Check if passwords match
    setPasswordMatch(
      formData.password === formData.confirmPassword || formData.confirmPassword === ''
    );
  }, [formData.password, formData.confirmPassword]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Format phone number if it's the phone field
    const formattedValue = name === 'phone' ? formatPhoneNumber(value) : value;
    
    setFormData(prev => ({
      ...prev,
      [name]: formattedValue
    }));

    // Real-time validation
    if (validated) {
      const validation = validateField(name, formattedValue, { ...formData, [name]: formattedValue });
      setFieldErrors(prev => ({
        ...prev,
        [name]: validation.isValid ? '' : validation.message
      }));
    }

    // Check password match in real-time
    if (name === 'password' || name === 'confirmPassword') {
      const newPassword = name === 'password' ? formattedValue : formData.password;
      const newConfirmPassword = name === 'confirmPassword' ? formattedValue : formData.confirmPassword;
      setPasswordMatch(newPassword === newConfirmPassword || newConfirmPassword === '');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidated(true);
    setIsSubmitting(true);

    // Validate form
    const validation = validateForm(formData, false); // false for registration form
    setFieldErrors(validation.errors);

    if (!validation.isValid || !passwordMatch) {
      setIsSubmitting(false);
      showError('Validation Error', 'Please fix the errors below and try again');
      return;
    }

    const { confirmPassword, ...registrationData } = formData;
    
    console.log('Starting registration with data:', registrationData);
    
    // Set registration success flag BEFORE dispatching to prevent auto-redirect
    setRegistrationSuccess(true);
    
    try {
      const resultAction = await dispatch(registerUser(registrationData));
      console.log('Registration result action:', resultAction);
      
      if (registerUser.fulfilled.match(resultAction)) {
        console.log('Registration successful, redirecting to login');
        // Clear the stored tokens to prevent auto-authentication
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        
        showSuccess('Registration Successful!', 'Please check your email to verify your account before logging in');
        
        // Redirect to login page
        navigate('/login', { 
          state: { 
            message: 'Registration successful! Please check your email to verify your account and then log in.',
            email: formData.email
          }
        });
      } else if (registerUser.rejected.match(resultAction)) {
        console.log('Registration rejected:', resultAction.payload);
        showError('Registration Failed', resultAction.payload || 'Registration failed. Please try again.');
        // Reset registration success flag if registration failed
        setRegistrationSuccess(false);
      }
    } catch (error) {
      console.error('Registration error:', error);
      showError('Registration Error', 'An unexpected error occurred. Please try again.');
      // Reset registration success flag if registration failed
      setRegistrationSuccess(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <ToastManager />
      <Container fluid className="vh-100 bg-light">
      <Row className="h-100 justify-content-center align-items-center py-4">
        <Col md={8} lg={6} xl={5}>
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
                <p className="text-muted">Create your account</p>
              </div>

              {error && (
                <Alert variant="danger" dismissible onClose={() => dispatch(clearError())}>
                  {error}
                </Alert>
              )}

              <Form noValidate validated={validated} onSubmit={handleSubmit}>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        <FaUser className="me-2" />
                        First Name
                      </Form.Label>
                      <Form.Control
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleChange}
                        placeholder="Enter first name"
                        required
                        disabled={isLoading || isSubmitting}
                        isInvalid={fieldErrors.firstName}
                        isValid={validated && !fieldErrors.firstName && formData.firstName}
                      />
                      <Form.Control.Feedback type="invalid">
                        {fieldErrors.firstName || 'First name is required.'}
                      </Form.Control.Feedback>
                      <Form.Control.Feedback type="valid">
                        Looks good!
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        <FaUser className="me-2" />
                        Last Name
                      </Form.Label>
                      <Form.Control
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleChange}
                        placeholder="Enter last name"
                        required
                        disabled={isLoading || isSubmitting}
                        isInvalid={fieldErrors.lastName}
                        isValid={validated && !fieldErrors.lastName && formData.lastName}
                      />
                      <Form.Control.Feedback type="invalid">
                        {fieldErrors.lastName || 'Last name is required.'}
                      </Form.Control.Feedback>
                      <Form.Control.Feedback type="valid">
                        Looks good!
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </Row>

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
                    isValid={validated && !fieldErrors.email && formData.email}
                  />
                  <Form.Control.Feedback type="invalid">
                    {fieldErrors.email || 'Please provide a valid email address.'}
                  </Form.Control.Feedback>
                  <Form.Control.Feedback type="valid">
                    Email looks good!
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>
                    <FaPhone className="me-2" />
                    Mobile Number (Optional)
                  </Form.Label>
                  <Form.Control
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter 10-digit mobile number"
                    disabled={isLoading || isSubmitting}
                    isInvalid={fieldErrors.phone}
                    isValid={validated && !fieldErrors.phone && formData.phone}
                    maxLength={10}
                  />
                  <Form.Control.Feedback type="invalid">
                    {fieldErrors.phone}
                  </Form.Control.Feedback>
                  <Form.Control.Feedback type="valid">
                    Mobile number looks good!
                  </Form.Control.Feedback>
                  <Form.Text className="text-muted">
                    Optional: Enter exactly 10 digits (no spaces or special characters)
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-3">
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
                      minLength={8}
                      isInvalid={fieldErrors.password}
                      isValid={validated && !fieldErrors.password && formData.password}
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
                    {fieldErrors.password || 'Password must contain at least 8 characters with uppercase, lowercase, number, and special character (!@#$%^&*).'}
                  </Form.Control.Feedback>
                  <Form.Control.Feedback type="valid">
                    Password meets requirements!
                  </Form.Control.Feedback>
                  {formData.password && (
                    <div className="mt-2">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <small className="text-muted">Password strength:</small>
                        <small className={`text-${getPasswordStrength(formData.password).color}`}>
                          {getPasswordStrength(formData.password).label}
                        </small>
                      </div>
                      <ProgressBar
                        variant={getPasswordStrength(formData.password).color}
                        now={(getPasswordStrength(formData.password).strength / 6) * 100}
                        style={{ height: '4px' }}
                      />
                    </div>
                  )}
                  <Form.Text className="text-muted">
                    Password must contain at least 8 characters with uppercase, lowercase, number, and special character.
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label>
                    <FaLock className="me-2" />
                    Confirm Password
                  </Form.Label>
                  <div className="position-relative">
                    <Form.Control
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Confirm your password"
                      required
                      disabled={isLoading || isSubmitting}
                      isInvalid={fieldErrors.confirmPassword || (!passwordMatch && formData.confirmPassword !== '')}
                      isValid={validated && !fieldErrors.confirmPassword && formData.confirmPassword && passwordMatch}
                    />
                    <Button
                      variant="link"
                      className="position-absolute end-0 top-50 translate-middle-y border-0 bg-transparent"
                      style={{ zIndex: 10, padding: '0.375rem 0.75rem' }}
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      disabled={isLoading || isSubmitting}
                    >
                      {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                    </Button>
                  </div>
                  <Form.Control.Feedback type="invalid">
                    {fieldErrors.confirmPassword || 'Passwords do not match.'}
                  </Form.Control.Feedback>
                  <Form.Control.Feedback type="valid">
                    Passwords match!
                  </Form.Control.Feedback>
                </Form.Group>

                <Button
                  type="submit"
                  className="w-100 mb-3"
                  disabled={isLoading || isSubmitting || !passwordMatch}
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
                    if (!isLoading && !isSubmitting && passwordMatch) {
                      e.target.style.backgroundColor = '#44a08d';
                      e.target.style.borderColor = '#44a08d';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isLoading && !isSubmitting && passwordMatch) {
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
                      Creating account...
                    </>
                  ) : (
                    'Create Account'
                  )}
                </Button>

                <div className="text-center">
                  <p className="mb-0">
                    Already have an account?{' '}
                    <Link 
                      to="/login" 
                      className="text-decoration-none"
                      style={{ color: '#4ecdc4', fontWeight: '500' }}
                      onMouseEnter={(e) => e.target.style.color = '#44a08d'}
                      onMouseLeave={(e) => e.target.style.color = '#4ecdc4'}
                    >
                      Sign in here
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

export default Register;
