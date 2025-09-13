import React, { useState } from 'react';
import { Form, Button, Alert, Container, Card } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { Envelope, ArrowLeft } from 'react-bootstrap-icons';
import './ForgotPasswordPage.css';

function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState({ text: '', variant: 'danger' });
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage({ text: '', variant: 'danger' });

        if (!email) {
            setMessage({ text: 'Please enter your email address', variant: 'danger' });
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch('http://localhost:3001/api/auth/request-password-reset', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to send reset email');
            }

            setMessage({
                text: 'If an account with that email exists, we have sent a password reset link. Please check your email.',
                variant: 'success'
            });

        } catch (error) {
            console.error('Password reset error:', error);
            let errorMessage = 'An error occurred while processing your request';
            
            if (error.message.includes('Failed to send email')) {
                errorMessage = 'Email service is currently unavailable. Please contact support or try again later.';
            } else if (error.message.includes('User not found')) {
                errorMessage = 'If an account with that email exists, we have sent a password reset link. Please check your email.';
            } else if (error.message) {
                errorMessage = error.message;
            }
            
            setMessage({
                text: errorMessage,
                variant: 'danger'
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Container className="forgot-password-container">
            <Card className="shadow-sm">
                <Card.Body className="p-4">
                    <div className="text-center mb-4">
                        <div className="icon-wrapper mb-3">
                            <Envelope size={32} />
                        </div>
                        <h2 className="h4">Forgot Your Password?</h2>
                        <p className="text-muted">Enter your email address and we'll send you a link to reset your password.</p>
                    </div>

                    {message.text && (
                        <Alert variant={message.variant} className="mb-4">
                            {message.text}
                        </Alert>
                    )}

                    <Form onSubmit={handleSubmit}>
                        <Form.Group className="mb-4">
                            <Form.Label>Email Address</Form.Label>
                            <div className="input-group">
                                <span className="input-group-text">
                                    <Envelope />
                                </span>
                                <Form.Control
                                    type="email"
                                    placeholder="Enter your email address"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    disabled={isLoading}
                                />
                            </div>
                        </Form.Group>

                        <Button
                            variant="primary"
                            type="submit"
                            className="w-100 mb-3"
                            disabled={isLoading}
                        >
                            {isLoading ? 'Sending...' : 'Send Reset Link'}
                        </Button>

                        <div className="text-center">
                            <Button
                                variant="link"
                                as={Link}
                                to="/login"
                                className="text-decoration-none"
                            >
                                <ArrowLeft className="me-1" />
                                Back to Login
                            </Button>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
}

export default ForgotPasswordPage;
