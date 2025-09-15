import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Form, Button, Alert, Container, Card } from 'react-bootstrap';
import { Lock, ArrowLeft } from 'react-bootstrap-icons';
import './ResetPasswordPage.css';

function ResetPasswordPage() {
    console.log('ResetPasswordPage component loaded');
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [token, setToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState({ text: '', variant: 'danger' });
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        console.log('ResetPasswordPage - URL search params:', searchParams.toString());
        const tokenFromUrl = searchParams.get('token');
        console.log('ResetPasswordPage - Token from URL:', tokenFromUrl);
        if (tokenFromUrl) {
            setToken(tokenFromUrl);
            console.log('ResetPasswordPage - Token set successfully');
        } else {
            console.log('ResetPasswordPage - No token found in URL');
            setMessage({ 
                text: 'Invalid or missing reset token. Please request a new password reset.', 
                variant: 'danger' 
            });
        }
    }, [searchParams]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage({ text: '', variant: 'danger' });

        if (!token) {
            setMessage({ text: 'Invalid or missing reset token. Please request a new password reset.', variant: 'danger' });
            return;
        }

        if (newPassword.length < 8) {
            setMessage({ text: 'Password must be at least 8 characters long', variant: 'danger' });
            return;
        }

        if (newPassword !== confirmPassword) {
            setMessage({ text: 'Passwords do not match', variant: 'danger' });
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch('http://localhost:3001/api/auth/reset-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ token, newPassword }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to reset password');
            }

            setMessage({
                text: 'Password has been reset successfully! Redirecting to login...',
                variant: 'success'
            });

            // Redirect to login after 3 seconds
            setTimeout(() => {
                navigate('/login');
            }, 3000);

        } catch (error) {
            setMessage({
                text: error.message || 'An error occurred while resetting your password',
                variant: 'danger'
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Container className="reset-password-container">
            <Card className="shadow-sm">
                <Card.Body className="p-4">
                    <div className="text-center mb-4">
                        <div className="icon-wrapper mb-3">
                            <Lock size={32} />
                        </div>
                        <h2 className="h4">Reset Your Password</h2>
                        <p className="text-muted">Enter your new password below</p>
                    </div>

                    {message.text && (
                        <Alert variant={message.variant} className="mb-4">
                            {message.text}
                        </Alert>
                    )}

                    <Form onSubmit={handleSubmit}>
                        <Form.Group className="mb-3">
                            <Form.Label>New Password</Form.Label>
                            <Form.Control
                                type="password"
                                placeholder="Enter new password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                disabled={!token || isLoading}
                            />
                        </Form.Group>

                        <Form.Group className="mb-4">
                            <Form.Label>Confirm New Password</Form.Label>
                            <Form.Control
                                type="password"
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                disabled={!token || isLoading}
                            />
                        </Form.Group>

                        <Button
                            variant="primary"
                            type="submit"
                            className="w-100 mb-3"
                            disabled={!token || isLoading}
                        >
                            {isLoading ? 'Resetting Password...' : 'Reset Password'}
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

export default ResetPasswordPage;
