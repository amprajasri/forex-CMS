import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Row, 
  Col, 
  Card, 
  Form, 
  Button, 
  Alert,
  Spinner 
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { 
  getUserProfile, 
  updateUserProfile, 
  clearError 
} from '../store/slices/authSlice';
import { FaUser, FaEnvelope, FaPhone, FaEdit, FaSave, FaTimes } from 'react-icons/fa';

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
    // Only fetch once when component mounts and we don't have initialization yet
    if (!hasInitialized) {
      console.log('Fetching user profile...');
      dispatch(getUserProfile());
      setHasInitialized(true);
    }
  }, [dispatch, hasInitialized]);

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

  if (isLoading && !user) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </Container>
    );
  }

  return (
    <Container>
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white border-0 py-4">
              <div className="d-flex justify-content-between align-items-center">
                <h3 className="mb-0">
                  <FaUser className="me-2 text-primary" />
                  User Profile
                </h3>
                {!isEditing ? (
                  <Button 
                    variant="outline-primary"
                    onClick={() => setIsEditing(true)}
                  >
                    <FaEdit className="me-1" />
                    Edit Profile
                  </Button>
                ) : (
                  <div>
                    <Button 
                      variant="outline-secondary"
                      className="me-2"
                      onClick={handleCancel}
                    >
                      <FaTimes className="me-1" />
                      Cancel
                    </Button>
                    <Button 
                      variant="primary"
                      type="submit"
                      form="profile-form"
                      disabled={isLoading}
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
                <Alert variant="danger" dismissible onClose={() => dispatch(clearError())}>
                  {error}
                </Alert>
              )}

              <Form 
                id="profile-form"
                noValidate 
                validated={validated} 
                onSubmit={handleSubmit}
              >
                {/* Email (Read-only) */}
                <Form.Group className="mb-4">
                  <Form.Label>
                    <FaEnvelope className="me-2" />
                    Email Address
                  </Form.Label>
                  <Form.Control
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="bg-light"
                  />
                  <Form.Text className="text-muted">
                    Email address cannot be changed
                  </Form.Text>
                </Form.Group>

                {/* First Name */}
                <Form.Group className="mb-4">
                  <Form.Label>
                    <FaUser className="me-2" />
                    First Name
                  </Form.Label>
                  <Form.Control
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    disabled={!isEditing}
                    required
                    className={!isEditing ? 'bg-light' : ''}
                  />
                  <Form.Control.Feedback type="invalid">
                    First name is required.
                  </Form.Control.Feedback>
                </Form.Group>

                {/* Last Name */}
                <Form.Group className="mb-4">
                  <Form.Label>
                    <FaUser className="me-2" />
                    Last Name
                  </Form.Label>
                  <Form.Control
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    disabled={!isEditing}
                    required
                    className={!isEditing ? 'bg-light' : ''}
                  />
                  <Form.Control.Feedback type="invalid">
                    Last name is required.
                  </Form.Control.Feedback>
                </Form.Group>

                {/* Phone */}
                <Form.Group className="mb-4">
                  <Form.Label>
                    <FaPhone className="me-2" />
                    Phone Number
                  </Form.Label>
                  <Form.Control
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={!isEditing}
                    placeholder="Enter your phone number"
                    className={!isEditing ? 'bg-light' : ''}
                  />
                  <Form.Text className="text-muted">
                    Optional - Used for account notifications
                  </Form.Text>
                </Form.Group>

                {/* Account Information */}
                <hr className="my-4" />
                <h5 className="mb-3">Account Information</h5>
                
                <Row>
                  <Col md={6}>
                    <div className="mb-3">
                      <strong>Role:</strong>
                      <div className="text-muted">{user?.role || 'N/A'}</div>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="mb-3">
                      <strong>Member Since:</strong>
                      <div className="text-muted">
                        {user?.createdAt ? 
                          new Date(user.createdAt).toLocaleDateString() : 
                          'N/A'
                        }
                      </div>
                    </div>
                  </Col>
                </Row>

                <Row>
                  <Col md={6}>
                    <div className="mb-3">
                      <strong>Account ID:</strong>
                      <div className="text-muted font-monospace small">
                        {user?.id ? user.id.substring(0, 8) + '...' : 'N/A'}
                      </div>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="mb-3">
                      <strong>Last Updated:</strong>
                      <div className="text-muted">
                        {user?.updatedAt ? 
                          new Date(user.updatedAt).toLocaleDateString() : 
                          'N/A'
                        }
                      </div>
                    </div>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>

          {/* Additional Actions */}
          <Card className="border-0 shadow-sm mt-4">
            <Card.Header className="bg-white border-0 py-3">
              <h5 className="mb-0">Account Actions</h5>
            </Card.Header>
            <Card.Body>
              <Row>
                <Col md={6} className="mb-3">
                  <Button variant="outline-warning" className="w-100">
                    Change Password
                  </Button>
                </Col>
                <Col md={6} className="mb-3">
                  <Button variant="outline-info" className="w-100">
                    Download Data
                  </Button>
                </Col>
              </Row>
              <Row>
                <Col>
                  <Button variant="outline-danger" className="w-100">
                    Deactivate Account
                  </Button>
                  <Form.Text className="text-muted">
                    This action cannot be undone. Please contact support if you need help.
                  </Form.Text>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Profile;
