import React, { useState } from 'react';
import { Container, Row, Col, Card, Form, Button } from 'react-bootstrap';
import { FaEnvelope, FaPhone, FaMapMarkerAlt } from 'react-icons/fa';

const ContactUs = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Handle form submission logic here
    console.log('Form submitted:', formData);
    alert('Message sent successfully!');
    setFormData({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div>
      {/* Contact Header */}
      <section className="py-5 bg-light">
        <Container>
          <div className="text-center mb-5">
            <h1 className="fw-bold mb-4" style={{ fontSize: '2.5rem' }}>
              Contact <span className="text-success">Us</span>
            </h1>
            <p className="text-muted mx-auto" style={{ maxWidth: '600px', fontSize: '1.1rem', lineHeight: '1.6' }}>
              Have questions or need assistance? We're here to help you with all your forex card needs.
            </p>
          </div>
        </Container>
      </section>

      {/* Contact Content */}
      <section className="py-5">
        <Container>
          <Row>
            {/* Left Side - Get in Touch - Improved Text Alignment */}
            <Col lg={6} className="pe-lg-5 mb-5 mb-lg-0">
              <h2 className="fw-bold mb-5 text-start" style={{ fontSize: '1.8rem', color: '#2c3e50' }}>Get in Touch</h2>
              
              {/* Email */}
              <div className="d-flex align-items-start mb-5">
                <div
                  className="me-4 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: '60px',
                    height: '60px',
                    backgroundColor: '#e8f5e8',
                    borderRadius: '50%'
                  }}
                >
                  <FaEnvelope size={24} className="text-success" />
                </div>
                <div style={{ textAlign: 'left' }}>
                  <h5 className="fw-bold mb-2" style={{ fontSize: '1.3rem', color: '#2c3e50' }}>Email</h5>
                  <p className="mb-0" style={{ fontSize: '1.1rem', color: '#666', lineHeight: '1.5' }}>support@xxxxxx.com</p>
                  <small className="text-muted">We respond within 24 hours</small>
                </div>
              </div>

              {/* Phone */}
              <div className="d-flex align-items-start mb-5">
                <div
                  className="me-4 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: '60px',
                    height: '60px',
                    backgroundColor: '#e8f5e8',
                    borderRadius: '50%'
                  }}
                >
                  <FaPhone size={24} className="text-success" />
                </div>
                <div style={{ textAlign: 'left' }}>
                  <h5 className="fw-bold mb-2" style={{ fontSize: '1.3rem', color: '#2c3e50' }}>Phone</h5>
                  <p className="mb-0" style={{ fontSize: '1.1rem', color: '#666', lineHeight: '1.5' }}>xxxx xxxx</p>
                  <small className="text-muted">Available 24/7 for support</small>
                </div>
              </div>

              {/* Office */}
              <div className="d-flex align-items-start mb-5">
                <div
                  className="me-4 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: '60px',
                    height: '60px',
                    backgroundColor: '#e8f5e8',
                    borderRadius: '50%'
                  }}
                >
                  <FaMapMarkerAlt size={24} className="text-success" />
                </div>
                <div style={{ textAlign: 'left' }}>
                  <h5 className="fw-bold mb-2" style={{ fontSize: '1.3rem', color: '#2c3e50' }}>Office</h5>
                  <p className="mb-0" style={{ fontSize: '1.1rem', color: '#666', lineHeight: '1.5' }}>xxxx xxxx xxxx xxxx</p>
                  <small className="text-muted">Visit us during business hours</small>
                </div>
              </div>
            </Col>

            {/* Right Side - Send us a Message - Properly Aligned Form */}
            <Col lg={6} className="ps-lg-5">
              <Card className="border-0 shadow-lg" style={{ borderRadius: '20px' }}>
                <Card.Body className="p-5">
                  <h2 className="fw-bold mb-5 text-start" style={{ fontSize: '1.8rem', color: '#2c3e50' }}>Send us a Message</h2>
                  
                  <Form onSubmit={handleSubmit}>
                    <Row>
                      {/* Name - Left Aligned Label */}
                      <Col md={6} className="mb-4">
                        <Form.Label className="fw-medium text-start d-block" style={{ fontSize: '1rem', color: '#2c3e50', marginBottom: '8px' }}>
                          Name
                        </Form.Label>
                        <Form.Control
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          placeholder="Your Name"
                          required
                          style={{
                            borderRadius: '10px',
                            padding: '14px 18px',
                            border: '2px solid #e9ecef',
                            fontSize: '1rem',
                            transition: 'border-color 0.3s ease'
                          }}
                          onFocus={(e) => e.target.style.borderColor = '#4ecdc4'}
                          onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                        />
                      </Col>

                      {/* Email - Left Aligned Label */}
                      <Col md={6} className="mb-4">
                        <Form.Label className="fw-medium text-start d-block" style={{ fontSize: '1rem', color: '#2c3e50', marginBottom: '8px' }}>
                          Email
                        </Form.Label>
                        <Form.Control
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="your.email@example.com"
                          required
                          style={{
                            borderRadius: '10px',
                            padding: '14px 18px',
                            border: '2px solid #e9ecef',
                            fontSize: '1rem',
                            transition: 'border-color 0.3s ease'
                          }}
                          onFocus={(e) => e.target.style.borderColor = '#4ecdc4'}
                          onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                        />
                      </Col>
                    </Row>

                    {/* Subject - Left Aligned Label */}
                    <div className="mb-4">
                      <Form.Label className="fw-medium text-start d-block" style={{ fontSize: '1rem', color: '#2c3e50', marginBottom: '8px' }}>
                        Subject
                      </Form.Label>
                      <Form.Control
                        type="text"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        placeholder="How can we help you?"
                        required
                        style={{
                          borderRadius: '10px',
                          padding: '14px 18px',
                          border: '2px solid #e9ecef',
                          fontSize: '1rem',
                          transition: 'border-color 0.3s ease'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#4ecdc4'}
                        onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                      />
                    </div>

                    {/* Message - Left Aligned Label */}
                    <div className="mb-5">
                      <Form.Label className="fw-medium text-start d-block" style={{ fontSize: '1rem', color: '#2c3e50', marginBottom: '8px' }}>
                        Message
                      </Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={6}
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        placeholder="Tell us more about your inquiry..."
                        required
                        style={{
                          borderRadius: '10px',
                          padding: '14px 18px',
                          border: '2px solid #e9ecef',
                          fontSize: '1rem',
                          resize: 'vertical',
                          transition: 'border-color 0.3s ease'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#4ecdc4'}
                        onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
                      />
                    </div>

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      className="w-100 fw-medium"
                      style={{
                        backgroundColor: '#4ecdc4',
                        borderColor: '#4ecdc4',
                        borderRadius: '10px',
                        padding: '14px 24px',
                        fontSize: '1.1rem',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.backgroundColor = '#44a08d';
                        e.target.style.borderColor = '#44a08d';
                        e.target.style.transform = 'translateY(-2px)';
                        e.target.style.boxShadow = '0 8px 15px rgba(78, 205, 196, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.backgroundColor = '#4ecdc4';
                        e.target.style.borderColor = '#4ecdc4';
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = 'none';
                      }}
                    >
                      Send Message
                    </Button>
                  </Form>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>
    </div>
  );
};

export default ContactUs;