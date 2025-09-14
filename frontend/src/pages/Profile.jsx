import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Alert,
  Spinner,
  Modal,
  Badge
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import {
  getUserProfile,
  updateUserProfile,
  clearError
} from '../store/slices/authSlice';
import reportService from '../services/reportService';
import { toast } from 'react-toastify';
import {
  FaUser,
  FaEnvelope,
  FaPhone,
  FaEdit,
  FaSave,
  FaTimes,
  FaKey,
  FaEye,
  FaEyeSlash,
  FaShieldAlt,
  FaDownload,
  FaUserCircle,
  FaCalendarAlt,
  FaIdCard,
  FaSyncAlt
} from 'react-icons/fa';

const Profile = () => {
  const dispatch = useDispatch();
  const { user, isLoading, error } = useSelector((state) => state.auth);

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
  });
  const [validated, setValidated] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);

  // Change password modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  // Update form data when user data changes
  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  // Check if profile is already loaded before fetching
  useEffect(() => {
    if (!hasInitialized && !user) {
      dispatch(getUserProfile());
      setHasInitialized(true);
    }
  }, [dispatch, user, hasInitialized]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const form = e.currentTarget;

    if (form.checkValidity() === false) {
      e.stopPropagation();
      setValidated(true);
      return;
    }

    setValidated(true);
    dispatch(updateUserProfile(formData)).then((result) => {
      if (result.meta.requestStatus === 'fulfilled') {
        setIsEditing(false);
        setValidated(false);
      }
    });
  };

  const handleCancel = () => {
    setIsEditing(false);
    setValidated(false);
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
      });
    }
    dispatch(clearError());
  };

  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
    if (passwordError) setPasswordError('');
  };

  const togglePasswordVisibility = () => {
    setShowPasswords(prev => !prev);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    // Validation
    if (!passwordData.currentPassword) {
      setPasswordError('Current password is required');
      return;
    }

    if (!passwordData.newPassword) {
      setPasswordError('New password is required');
      return;
    }

    if (!passwordData.confirmPassword) {
      setPasswordError('Password confirmation is required');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New password and confirmation password do not match');
      return;
    }

    if (passwordData.currentPassword === passwordData.newPassword) {
      setPasswordError('New password must be different from your current password');
      return;
    }

    // Additional password strength validation
    if (!/(?=.*[a-z])/.test(passwordData.newPassword)) {
      setPasswordError('New password must contain at least one lowercase letter');
      return;
    }

    if (!/(?=.*[A-Z])/.test(passwordData.newPassword)) {
      setPasswordError('New password must contain at least one uppercase letter');
      return;
    }

    if (!/(?=.*\d)/.test(passwordData.newPassword)) {
      setPasswordError('New password must contain at least one number');
      return;
    }

    setIsChangingPassword(true);
    setPasswordError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });

      const data = await response.json();

      if (response.ok) {
        setPasswordSuccess('Password changed successfully!');
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setTimeout(() => {
          setShowPasswordModal(false);
          setPasswordSuccess('');
        }, 2000);
      } else {
        if (data.message) {
          if (data.message.includes('Current password is incorrect')) {
            setPasswordError('The current password you entered is incorrect. Please try again.');
          } else if (data.message.includes('password')) {
            setPasswordError(data.message);
          } else {
            setPasswordError(`Password change failed: ${data.message}`);
          }
        } else {
          setPasswordError('Failed to change password. Please try again.');
        }
      }
    } catch (error) {
      console.error('Change password error:', error);
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        setPasswordError('Unable to connect to server. Please check your internet connection and try again.');
      } else {
        setPasswordError('An unexpected error occurred. Please try again later.');
      }
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleClosePasswordModal = () => {
    setShowPasswordModal(false);
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setPasswordError('');
    setPasswordSuccess('');
    setShowPasswords(false);
  };

  const handleDownloadProfileData = async () => {
    try {
      toast.info('Generating your profile report...');
      const result = await reportService.generatePDFReport('user-profile', '30 days');
      
      if (result.success) {
        toast.success('Profile report generated successfully');
        await reportService.downloadReport(result.data.fileName);
      } else {
        toast.error('Failed to generate profile report');
      }
    } catch (error) {
      toast.error('Error downloading profile data: ' + error.message);
    }
  };

  if (isLoading && !user) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <div className="text-center">
          <Spinner animation="border" variant="primary" style={{ width: '3rem', height: '3rem' }} />
          <p className="mt-3 text-muted">Loading your profile...</p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <Row className="justify-content-center">
        <Col lg={10} xl={8}>
          {/* Profile Header */}
          <div className="text-center mb-5">
            <div className="position-relative d-inline-block">
              <div className="profile-avatar bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3"
                style={{ width: '100px', height: '100px' }}>
                <FaUserCircle size={50} className="text-primary" />
              </div>
              <Badge bg="primary" className="position-absolute top-0 end-0 mt-2 me-2 rounded-pill">
                {user?.role || 'User'}
              </Badge>
            </div>
            <h2 className="fw-bold mb-1">{user?.firstName} {user?.lastName}</h2>
            <p className="text-muted">{user?.email}</p>
          </div>

          <Row>
            <Col lg={8}>
              {/* Profile Card */}
              <Card className="border-0 shadow-sm mb-4">
                <Card.Header className="bg-white border-0 py-4">
                  <div className="d-flex justify-content-between align-items-center">
                    <h4 className="mb-0 text-dark">
                      <FaUser className="me-2 text-primary" />
                      Profile Information
                    </h4>
                    {!isEditing ? (
                      <Button
                        onClick={() => setIsEditing(true)}
                        className="btn-primary rounded-pill px-4"
                      >
                        <FaEdit className="me-1" />
                        Edit Profile
                      </Button>
                    ) : (
                      <div>
                        <Button
                          className="me-2 btn-outline-secondary rounded-pill px-3"
                          onClick={handleCancel}
                        >
                          <FaTimes className="me-1" />
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          form="profile-form"
                          disabled={isLoading}
                          className="btn-primary rounded-pill px-4"
                        >
                          <FaSave className="me-1" />
                          Save Changes
                        </Button>
                      </div>
                    )}
                  </div>
                </Card.Header>

                <Card.Body className="p-4">
                  {error && (
                    <Alert variant="danger" dismissible onClose={() => dispatch(clearError())} className="rounded-lg">
                      {error}
                    </Alert>
                  )}

                  <Form
                    id="profile-form"
                    noValidate
                    validated={validated}
                    onSubmit={handleSubmit}
                  >
                    <Row>
                      <Col md={6}>
                        <Form.Group className="mb-4">
                          <Form.Label className="fw-semibold">
                            <FaUser className="me-2 text-primary" />
                            First Name
                          </Form.Label>
                          <Form.Control
                            type="text"
                            name="firstName"
                            value={formData.firstName}
                            onChange={handleChange}
                            disabled={!isEditing}
                            required
                            className={!isEditing ? 'bg-light border-0' : 'rounded-lg'}
                          />
                          <Form.Control.Feedback type="invalid">
                            First name is required.
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group className="mb-4">
                          <Form.Label className="fw-semibold">
                            Last Name
                          </Form.Label>
                          <Form.Control
                            type="text"
                            name="lastName"
                            value={formData.lastName}
                            onChange={handleChange}
                            disabled={!isEditing}
                            required
                            className={!isEditing ? 'bg-light border-0' : 'rounded-lg'}
                          />
                          <Form.Control.Feedback type="invalid">
                            Last name is required.
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                    </Row>

                    <Form.Group className="mb-4">
                      <Form.Label className="fw-semibold">
                        <FaEnvelope className="me-2 text-primary" />
                        Email Address
                      </Form.Label>
                      <Form.Control
                        type="email"
                        value={user?.email || ''}
                        disabled
                        className="bg-light border-0"
                      />
                      <Form.Text className="text-muted">
                        Email address cannot be changed
                      </Form.Text>
                    </Form.Group>

                    <Form.Group className="mb-4">
                      <Form.Label className="fw-semibold">
                        <FaPhone className="me-2 text-primary" />
                        Phone Number
                      </Form.Label>
                      <Form.Control
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        disabled={!isEditing}
                        placeholder="Enter your phone number"
                        className={!isEditing ? 'bg-light border-0' : 'rounded-lg'}
                      />
                      <Form.Text className="text-muted">
                        Optional - Used for account notifications
                      </Form.Text>
                    </Form.Group>
                  </Form>
                </Card.Body>
              </Card>
            </Col>

            <Col lg={4}>
              {/* Account Details Card */}
              <Card className="border-0 shadow-sm mb-4">
                <Card.Header className="bg-white border-0 py-3">
                  <h5 className="mb-0 text-dark">
                    <FaIdCard className="me-2 text-primary" />
                    Account Details
                  </h5>
                </Card.Header>
                <Card.Body>
                  <div className="d-flex align-items-center mb-3">
                    <div className="bg-primary bg-opacity-10 p-2 rounded me-3">
                      <FaUser className="text-primary" />
                    </div>
                    <div>
                      <small className="text-muted">Role</small>
                      <div className="fw-semibold">{user?.role || 'N/A'}</div>
                    </div>
                  </div>

                  <div className="d-flex align-items-center mb-3">
                    <div className="bg-primary bg-opacity-10 p-2 rounded me-3">
                      <FaCalendarAlt className="text-primary" />
                    </div>
                    <div>
                      <small className="text-muted">Member Since</small>
                      <div className="fw-semibold">
                        {user?.createdAt ?
                          new Date(user.createdAt).toLocaleDateString() :
                          'N/A'
                        }
                      </div>
                    </div>
                  </div>

                  <div className="d-flex align-items-center mb-3">
                    <div className="bg-primary bg-opacity-10 p-2 rounded me-3">
                      <FaSyncAlt className="text-primary" />
                    </div>
                    <div>
                      <small className="text-muted">Last Updated</small>
                      <div className="fw-semibold">
                        {user?.updatedAt ?
                          new Date(user.updatedAt).toLocaleDateString() :
                          'N/A'
                        }
                      </div>
                    </div>
                  </div>

                  <hr />

                  <div>
                    <small className="text-muted">Account ID</small>
                    <div className="font-monospace small text-truncate">
                      {user?.id || 'N/A'}
                    </div>
                  </div>
                </Card.Body>
              </Card>

              {/* Security Card */}
              <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-0 py-3">
                  <h5 className="mb-0 text-dark">
                    <FaShieldAlt className="me-2 text-primary" />
                    Security
                  </h5>
                </Card.Header>
                <Card.Body>
                  <Button
                    variant="outline-primary"
                    className="w-100 mb-3 rounded-pill"
                    onClick={() => setShowPasswordModal(true)}
                  >
                    <FaKey className="me-2" />
                    Change Password
                  </Button>
                  <Button 
                    variant="outline-secondary" 
                    className="w-100 rounded-pill"
                    onClick={handleDownloadProfileData}
                  >
                    <FaDownload className="me-2" />
                    Download Data
                  </Button>

                  <hr />

                  <div className="text-center">
                    <Button variant="outline-danger" className="w-100 rounded-pill">
                      Deactivate Account
                    </Button>
                    <Form.Text className="text-muted d-block mt-2">
                      This action cannot be undone.
                    </Form.Text>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* Change Password Modal */}
      <Modal
        show={showPasswordModal}
        onHide={handleClosePasswordModal}
        centered
        size="lg"
      >
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold text-dark">
            <FaKey className="me-2 text-primary" />
            Change Password
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="px-4 pb-4 pt-0">
          {passwordError && (
            <Alert variant="danger" className="rounded-lg mb-3">
              {passwordError}
            </Alert>
          )}
          {passwordSuccess && (
            <Alert variant="success" className="rounded-lg mb-3">
              {passwordSuccess}
            </Alert>
          )}

          <Form onSubmit={handleChangePassword}>
            <Row className="g-3">
              <Col md={12}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Current Password</Form.Label>
                  <div className="position-relative">
                    <Form.Control
                      type={showPasswords ? 'text' : 'password'}
                      name="currentPassword"
                      value={passwordData.currentPassword}
                      onChange={handlePasswordInputChange}
                      placeholder="Enter current password"
                      required
                      className="rounded-lg py-2"
                    />
                  </div>
                </Form.Group>
              </Col>

              <Col md={12}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">New Password</Form.Label>
                  <div className="position-relative">
                    <Form.Control
                      type={showPasswords ? 'text' : 'password'}
                      name="newPassword"
                      value={passwordData.newPassword}
                      onChange={handlePasswordInputChange}
                      placeholder="Enter new password (min 6 chars)"
                      required
                      minLength={6}
                      className="rounded-lg py-2"
                    />
                  </div>
                </Form.Group>
              </Col>

              <Col md={12}>
                <Form.Group className="mb-4">
                  <Form.Label className="fw-semibold">Confirm New Password</Form.Label>
                  <div className="position-relative">
                    <Form.Control
                      type={showPasswords ? 'text' : 'password'}
                      name="confirmPassword"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordInputChange}
                      placeholder="Confirm new password"
                      required
                      className="rounded-lg py-2"
                    />
                  </div>
                </Form.Group>
              </Col>
            </Row>

            <div className="d-flex justify-content-between align-items-center">
              <Button
                type="button"
                variant="outline-secondary"
                size="sm"
                onClick={togglePasswordVisibility}
                className="d-flex align-items-center gap-2 rounded-pill"
              >
                {showPasswords ? <FaEyeSlash /> : <FaEye />}
                {showPasswords ? 'Hide Passwords' : 'Show Passwords'}
              </Button>

              <div className="d-flex gap-2">
                <Button
                  type="button"
                  onClick={handleClosePasswordModal}
                  disabled={isChangingPassword}
                  className="btn-outline-secondary rounded-pill px-4"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={isChangingPassword}
                  className="btn-primary rounded-pill px-4"
                >
                  {isChangingPassword ? (
                    <>
                      <Spinner
                        as="span"
                        animation="border"
                        size="sm"
                        role="status"
                        aria-hidden="true"
                        className="me-2"
                      />
                      Changing...
                    </>
                  ) : (
                    <>
                      Change Password
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      <style>{`
        .profile-avatar {
          transition: all 0.3s ease;
        }
        .profile-avatar:hover {
          transform: scale(1.05);
        }
        .card {
          border-radius: 16px;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        .card:hover {
          transform: translateY(-2px);
        }
        .btn-primary {
          background-color: #4ecdc4;
          border-color: #4ecdc4;
        }
        .btn-primary:hover {
          background-color: #44a08d;
          border-color: #44a08d;
        }
        .btn-outline-primary {
          color: #4ecdc4;
          border-color: #4ecdc4;
        }
        .btn-outline-primary:hover {
          background-color: #4ecdc4;
          color: white;
        }
        .form-control:focus {
          border-color: #4ecdc4;
          box-shadow: 0 0 0 0.2rem rgba(78, 205, 196, 0.25);
        }
      `}</style>
    </Container>
  );
};

export default Profile;