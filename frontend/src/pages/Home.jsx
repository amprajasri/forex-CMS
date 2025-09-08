import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Accordion, Carousel } from 'react-bootstrap';
import { FaCreditCard, FaExchangeAlt, FaShieldAlt, FaHeadset, FaCheckCircle, FaGlobe, FaBolt, FaLock, FaClock, FaBell, FaUser, FaEdit, FaArrowLeft, FaArrowRight } from 'react-icons/fa';

const Home = () => {
    const [activeSlide, setActiveSlide] = useState(0);

    // Auto-rotate carousel every 5 seconds
    useEffect(() => {
        const interval = setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % 3);
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    const cardSlides = [
        {
            title: "Premium Travel Card",
            gradient: "linear-gradient(135deg, #4ecdc4 0%, #667eea 100%)",
            description: "Perfect for international travelers with enhanced benefits and global acceptance."
        },
        {
            title: "Business Elite Card",
            gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            description: "Designed for business professionals with priority support and exclusive features."
        },
        {
            title: "Platinum Plus Card",
            gradient: "linear-gradient(135deg, #2c3e50 0%, #34495e 100%)",
            description: "Ultimate luxury card with VIP treatment and unlimited transaction benefits."
        }
    ];

    return (
        <div>
            {/* Hero Section - Full Page */}
            <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
                <Container>
                    <Row className="align-items-center">
                        <Col lg={6} className="pe-lg-5">
                            {/* Left Side Carousel with Dots and Arrows */}
                            <div className="position-relative">
                                <Carousel
                                    activeIndex={activeSlide}
                                    onSelect={setActiveSlide}
                                    interval={5000}
                                    controls={false}
                                    indicators={false}
                                    slide={false} // Remove slide transition
                                    fade={false} // Remove fade transition
                                >
                                    {cardSlides.map((slide, index) => (
                                        <Carousel.Item key={index}>
                                            <div className="text-center mb-4">
                                                <h1 className="display-3 fw-bold mb-4" style={{ fontSize: '4rem', lineHeight: '1.1', color: '#2c3e50' }}>
                                                    {slide.title}
                                                </h1>
                                                <h2 className="text-success mb-4" style={{ fontSize: '2.8rem', fontWeight: '400' }}>
                                                    International Payments
                                                </h2>
                                                <h2 className="text-success mb-5" style={{ fontSize: '2.8rem', fontWeight: '400' }}>
                                                    Made Easy
                                                </h2>
                                                <p className="mb-5 mx-auto" style={{ fontSize: '1.3rem', color: '#666', lineHeight: '1.8', maxWidth: '90%' }}>
                                                    {slide.description}
                                                </p>
                                            </div>
                                        </Carousel.Item>
                                    ))}
                                </Carousel>

                                {/* Custom Controls */}
                                <div className="d-flex align-items-center justify-content-center mt-4">
                                    <button
                                        className="btn btn-link p-0 me-3"
                                        onClick={() => setActiveSlide((activeSlide - 1 + 3) % 3)}
                                        style={{ color: '#4ecdc4', fontSize: '1.5rem' }}
                                    >
                                        <FaArrowLeft />
                                    </button>

                                    <div className="d-flex align-items-center">
                                        {[0, 1, 2].map((index) => (
                                            <div
                                                key={index}
                                                style={{
                                                    width: '15px',
                                                    height: '15px',
                                                    backgroundColor: activeSlide === index ? '#4ecdc4' : '#ccc',
                                                    borderRadius: '50%',
                                                    marginRight: '12px',
                                                    transition: 'all 0.3s ease',
                                                    cursor: 'pointer'
                                                }}
                                                onClick={() => setActiveSlide(index)}
                                            />
                                        ))}
                                    </div>

                                    <button
                                        className="btn btn-link p-0 ms-3"
                                        onClick={() => setActiveSlide((activeSlide + 1) % 3)}
                                        style={{ color: '#4ecdc4', fontSize: '1.5rem' }}
                                    >
                                        <FaArrowRight />
                                    </button>
                                </div>

                                <div className="mb-5 mt-5">
                                    <div className="d-flex align-items-center mb-4">
                                        <FaCheckCircle className="text-success me-3" size={24} />
                                        <span style={{ fontSize: '1.2rem', fontWeight: '500' }}>Zero markup on exchange rates</span>
                                    </div>
                                    <div className="d-flex align-items-center mb-4">
                                        <FaCheckCircle className="text-success me-3" size={24} />
                                        <span style={{ fontSize: '1.2rem', fontWeight: '500' }}>Load multiple currencies</span>
                                    </div>
                                    <div className="d-flex align-items-center mb-5">
                                        <FaCheckCircle className="text-success me-3" size={24} />
                                        <span style={{ fontSize: '1.2rem', fontWeight: '500' }}>Instant reload facility</span>
                                    </div>
                                </div>
                            </div>
                        </Col>
                        <Col lg={6} className="ps-lg-5">
                            <div className="position-relative">
                                {/* Static Card Display (removed carousel) */}
                                <div
                                    className="mx-auto"
                                    style={{
                                        width: '450px',
                                        height: '280px',
                                        background: cardSlides[activeSlide].gradient,
                                        borderRadius: '25px',
                                        color: 'white',
                                        padding: '35px',
                                        position: 'relative',
                                        boxShadow: '0 25px 50px rgba(0,0,0,0.2)',
                                        transform: 'perspective(1000px) rotateY(-5deg)'
                                    }}
                                >
                                    <div className="d-flex justify-content-between align-items-start mb-4">
                                        <div
                                            style={{
                                                width: '60px',
                                                height: '40px',
                                                backgroundColor: '#FFD700',
                                                borderRadius: '10px'
                                            }}
                                        />
                                        <h5 className="fw-bold mb-0" style={{ fontSize: '1.2rem' }}>{cardSlides[activeSlide].title}</h5>
                                    </div>
                                    <div className="mb-4">
                                        <div className="h4 mb-4" style={{ fontSize: '1.5rem', letterSpacing: '3px' }}>
                                            •••• •••• •••• ••••
                                        </div>
                                        <div className="d-flex justify-content-between">
                                            <div>
                                                <div className="small text-white-50">CARDHOLDER NAME</div>
                                            </div>
                                            <div>
                                                <div className="small text-white-50">VALID THRU</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Enhanced Card Benefits Box - Text Adjusted to Left */}
                                <div className="mt-5">
                                    <div className="bg-white p-5 rounded-4 shadow-lg" style={{ border: '1px solid #f0f0f0' }}>
                                        <h5 className="fw-bold mb-4 text-start" style={{ fontSize: '1.3rem', color: '#2c3e50' }}>Card Benefits</h5>
                                        <div className="mb-4">
                                            <div className="d-flex align-items-center mb-3">
                                                <div
                                                    className="me-4 d-flex align-items-center justify-content-center"
                                                    style={{
                                                        width: '32px',
                                                        height: '32px',
                                                        backgroundColor: '#e8f5e8',
                                                        borderRadius: '50%'
                                                    }}
                                                >
                                                    <FaShieldAlt className="text-success" size={16} />
                                                </div>
                                                <div className="text-start">
                                                    <div className="fw-bold" style={{ fontSize: '1.1rem', color: '#2c3e50' }}>Insurance Coverage</div>
                                                    <div className="text-muted" style={{ fontSize: '1rem' }}>Comprehensive travel insurance protection</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="mb-4">
                                            <div className="d-flex align-items-center mb-3">
                                                <div
                                                    className="me-4 d-flex align-items-center justify-content-center"
                                                    style={{
                                                        width: '32px',
                                                        height: '32px',
                                                        backgroundColor: '#e8f5e8',
                                                        borderRadius: '50%'
                                                    }}
                                                >
                                                    <FaGlobe className="text-success" size={16} />
                                                </div>
                                                <div className="text-start">
                                                    <div className="fw-bold" style={{ fontSize: '1.1rem', color: '#2c3e50' }}>No Foreign Fees</div>
                                                    <div className="text-muted" style={{ fontSize: '1rem' }}>Zero transaction fees abroad</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="mb-0">
                                            <div className="d-flex align-items-center mb-3">
                                                <div
                                                    className="me-4 d-flex align-items-center justify-content-center"
                                                    style={{
                                                        width: '32px',
                                                        height: '32px',
                                                        backgroundColor: '#e8f5e8',
                                                        borderRadius: '50%'
                                                    }}
                                                >
                                                    <FaCreditCard className="text-success" size={16} />
                                                </div>
                                                <div className="text-start">
                                                    <div className="fw-bold" style={{ fontSize: '1.1rem', color: '#2c3e50' }}>Easy Management</div>
                                                    <div className="text-muted" style={{ fontSize: '1rem' }}>Mobile app for balance tracking</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* Services Section - Full Page */}
            <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }} className="bg-light">
                <Container>
                    <div className="text-center mb-5">
                        <h2 className="fw-bold mb-4" style={{ fontSize: '3rem', color: '#2c3e50' }}>
                            Services Provided by Our Website
                        </h2>
                        <p className="text-muted mx-auto" style={{ maxWidth: '700px', fontSize: '1.3rem', lineHeight: '1.8' }}>
                            We offer comprehensive forex and travel services designed to make your international
                            transactions seamless and cost-effective.
                        </p>
                    </div>
                    <Row className="justify-content-center">
                        <Col lg={3} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px' }}>
                                <Card.Body className="text-center p-5">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '100px',
                                                height: '100px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaCreditCard size={40} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-4" style={{ fontSize: '1.5rem', color: '#2c3e50' }}>Forex Cards</h5>
                                    <p className="text-muted" style={{ fontSize: '1.1rem', lineHeight: '1.6' }}>
                                        Multi-currency prepaid cards for international travel and
                                        online transactions with competitive exchange rates.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={3} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px' }}>
                                <Card.Body className="text-center p-5">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '100px',
                                                height: '100px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaExchangeAlt size={40} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-4" style={{ fontSize: '1.5rem', color: '#2c3e50' }}>Currency Exchange</h5>
                                    <p className="text-muted" style={{ fontSize: '1.1rem', lineHeight: '1.6' }}>
                                        Get the best exchange rates for over 50+ currencies with
                                        transparent pricing and no hidden fees.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={3} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px' }}>
                                <Card.Body className="text-center p-5">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '100px',
                                                height: '100px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaShieldAlt size={40} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-4" style={{ fontSize: '1.5rem', color: '#2c3e50' }}>Travel Insurance</h5>
                                    <p className="text-muted" style={{ fontSize: '1.1rem', lineHeight: '1.6' }}>
                                        Comprehensive travel insurance coverage for
                                        medical emergencies, trip cancellations, and lost
                                        luggage.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={3} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px' }}>
                                <Card.Body className="text-center p-5">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '100px',
                                                height: '100px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaHeadset size={40} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-4" style={{ fontSize: '1.5rem', color: '#2c3e50' }}>24/7 Support</h5>
                                    <p className="text-muted" style={{ fontSize: '1.1rem', lineHeight: '1.6' }}>
                                        Round-the-clock customer support for all your forex and
                                        travel-related queries and assistance.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* Card Options Section - Full Page */}
            <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
                <Container>
                    <div className="text-center mb-5">
                        <h2 className="fw-bold mb-4" style={{ fontSize: '3rem', color: '#2c3e50' }}>
                            The Forex Card <span className="text-success">Options</span>
                        </h2>
                        <p className="text-muted mx-auto" style={{ maxWidth: '800px', fontSize: '1.3rem', lineHeight: '1.8' }}>
                            Choose from our range of forex cards designed to meet different travel and business needs.
                            Each card comes with unique benefits and features tailored for your requirements.
                        </p>
                    </div>

                    <Row className="justify-content-center align-items-end">
                        {/* Travel Card */}
                        <Col lg={4} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg" style={{ borderRadius: '25px', transform: 'scale(0.95)' }}>
                                <Card.Body className="text-center p-5">
                                    <div className="mb-5">
                                        <div
                                            className="mx-auto"
                                            style={{
                                                width: '320px',
                                                height: '200px',
                                                background: 'linear-gradient(135deg, #4ecdc4 0%, #44a08d 100%)',
                                                borderRadius: '20px',
                                                color: 'white',
                                                padding: '25px',
                                                position: 'relative'
                                            }}
                                        >
                                            <div className="d-flex justify-content-between align-items-start mb-4">
                                                <div
                                                    style={{
                                                        width: '45px',
                                                        height: '32px',
                                                        backgroundColor: '#FFD700',
                                                        borderRadius: '8px'
                                                    }}
                                                />
                                                <h6 className="fw-bold mb-0" style={{ fontSize: '1.1rem' }}>TRAVEL CARD</h6>
                                            </div>
                                            <div className="mt-4">
                                                <div className="h5 mb-4" style={{ fontSize: '1.2rem', letterSpacing: '2px' }}>
                                                    •••• •••• •••• ••••
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <h4 className="fw-bold mb-4" style={{ fontSize: '1.8rem', color: '#2c3e50' }}>Travel</h4>
                                    <p className="text-muted mb-5" style={{ fontSize: '1.1rem', lineHeight: '1.6' }}>
                                        Perfect for leisure travelers with basic international transaction needs and
                                        competitive rates.
                                    </p>
                                    <ul className="list-unstyled text-start">
                                        <li className="mb-3 d-flex align-items-center">
                                            <span className="text-success me-3 fw-bold" style={{ fontSize: '1.2rem' }}>•</span>
                                            <span style={{ fontSize: '1rem' }}>Only Your Current to USD, EUR, GBP</span>
                                        </li>
                                        <li className="mb-3 d-flex align-items-center">
                                            <span className="text-success me-3 fw-bold" style={{ fontSize: '1.2rem' }}>•</span>
                                            <span style={{ fontSize: '1rem' }}>Only Valid in Your Country</span>
                                        </li>
                                        <li className="mb-3 d-flex align-items-center">
                                            <span className="text-success me-3 fw-bold" style={{ fontSize: '1.2rem' }}>•</span>
                                            <span style={{ fontSize: '1rem' }}>Unlimited Transactions</span>
                                        </li>
                                    </ul>
                                </Card.Body>
                            </Card>
                        </Col>

                        {/* Business Card - Larger and Popped Up */}
                        <Col lg={4} md={6} className="mb-5">
                            <div className="position-relative" style={{ marginTop: '-40px' }}>
                                <div
                                    className="position-absolute top-0 start-50 translate-middle-x"
                                    style={{
                                        backgroundColor: '#4ecdc4',
                                        color: 'white',
                                        padding: '10px 25px',
                                        borderRadius: '25px',
                                        fontSize: '1rem',
                                        fontWeight: '600',
                                        zIndex: 10
                                    }}
                                >
                                    Most Popular
                                </div>
                                <Card className="h-100 border-0 shadow-xl" style={{
                                    borderRadius: '25px',
                                    transform: 'scale(1.05)',
                                    zIndex: 5,
                                    position: 'relative'
                                }}>
                                    <Card.Body className="text-center p-5">
                                        <div className="mb-5">
                                            <div
                                                className="mx-auto"
                                                style={{
                                                    width: '340px',
                                                    height: '220px',
                                                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                                    borderRadius: '20px',
                                                    color: 'white',
                                                    padding: '25px',
                                                    position: 'relative'
                                                }}
                                            >
                                                <div className="d-flex justify-content-between align-items-start mb-4">
                                                    <div
                                                        style={{
                                                            width: '50px',
                                                            height: '35px',
                                                            backgroundColor: '#FFD700',
                                                            borderRadius: '8px'
                                                        }}
                                                    />
                                                    <h6 className="fw-bold mb-0" style={{ fontSize: '1.2rem' }}>BUSINESS CARD</h6>
                                                </div>
                                                <div className="mt-4">
                                                    <div className="h5 mb-4" style={{ fontSize: '1.3rem', letterSpacing: '2px' }}>
                                                        •••• •••• •••• ••••
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <h4 className="fw-bold mb-4" style={{ fontSize: '2rem', color: '#2c3e50' }}>Business</h4>
                                        <p className="text-muted mb-5" style={{ fontSize: '1.2rem', lineHeight: '1.6' }}>
                                            Designed for business travelers with enhanced limits, priority support, and
                                            global acceptance.
                                        </p>
                                        <ul className="list-unstyled text-start">
                                            <li className="mb-3 d-flex align-items-center">
                                                <span className="text-success me-3 fw-bold" style={{ fontSize: '1.3rem' }}>•</span>
                                                <span style={{ fontSize: '1.1rem' }}>Your Current to USD, EUR, CNY</span>
                                            </li>
                                            <li className="mb-3 d-flex align-items-center">
                                                <span className="text-success me-3 fw-bold" style={{ fontSize: '1.3rem' }}>•</span>
                                                <span style={{ fontSize: '1.1rem' }}>Valid in 50+ Countries</span>
                                            </li>
                                            <li className="mb-3 d-flex align-items-center">
                                                <span className="text-success me-3 fw-bold" style={{ fontSize: '1.3rem' }}>•</span>
                                                <span style={{ fontSize: '1.1rem' }}>Unlimited Transactions</span>
                                            </li>
                                        </ul>
                                    </Card.Body>
                                </Card>
                            </div>
                        </Col>

                        {/* Premium Card */}
                        <Col lg={4} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg" style={{ borderRadius: '25px', transform: 'scale(0.95)' }}>
                                <Card.Body className="text-center p-5">
                                    <div className="mb-5">
                                        <div
                                            className="mx-auto"
                                            style={{
                                                width: '320px',
                                                height: '200px',
                                                background: 'linear-gradient(135deg, #2c3e50 0%, #34495e 100%)',
                                                borderRadius: '20px',
                                                color: 'white',
                                                padding: '25px',
                                                position: 'relative'
                                            }}
                                        >
                                            <div className="d-flex justify-content-between align-items-start mb-4">
                                                <div
                                                    style={{
                                                        width: '45px',
                                                        height: '32px',
                                                        backgroundColor: '#FFD700',
                                                        borderRadius: '8px'
                                                    }}
                                                />
                                                <h6 className="fw-bold mb-0" style={{ fontSize: '1.1rem' }}>PREMIUM CARD</h6>
                                            </div>
                                            <div className="mt-4">
                                                <div className="h5 mb-4" style={{ fontSize: '1.2rem', letterSpacing: '2px' }}>
                                                    •••• •••• •••• ••••
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <h4 className="fw-bold mb-4" style={{ fontSize: '1.8rem', color: '#2c3e50' }}>Premium</h4>
                                    <p className="text-muted mb-5" style={{ fontSize: '1.1rem', lineHeight: '1.6' }}>
                                        Premium card for frequent travelers with exclusive benefits, concierge
                                        service, and VIP treatment.
                                    </p>
                                    <ul className="list-unstyled text-start">
                                        <li className="mb-3 d-flex align-items-center">
                                            <span className="text-success me-3 fw-bold" style={{ fontSize: '1.2rem' }}>•</span>
                                            <span style={{ fontSize: '1rem' }}>Accept All Currency</span>
                                        </li>
                                        <li className="mb-3 d-flex align-items-center">
                                            <span className="text-success me-3 fw-bold" style={{ fontSize: '1.2rem' }}>•</span>
                                            <span style={{ fontSize: '1rem' }}>Valid in 150+ Countries</span>
                                        </li>
                                        <li className="mb-3 d-flex align-items-center">
                                            <span className="text-success me-3 fw-bold" style={{ fontSize: '1.2rem' }}>•</span>
                                            <span style={{ fontSize: '1rem' }}>Unlimited Transactions</span>
                                        </li>
                                    </ul>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* How to Get Card Section - Full Page */}
            <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }} className="bg-light">
                <Container>
                    <div className="text-center mb-5">
                        <h2 className="fw-bold mb-4" style={{ fontSize: '3rem', color: '#2c3e50' }}>
                            How to Get The <span className="text-success">Card</span>
                        </h2>
                        <p className="text-muted mx-auto" style={{ maxWidth: '800px', fontSize: '1.3rem', lineHeight: '1.8' }}>
                            Getting your forex card is simple and straightforward. Follow these easy steps to start your
                            seamless international payment experience.
                        </p>
                    </div>
                    <Row className="justify-content-center">
                        <Col lg={4} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg" style={{ borderRadius: '25px' }}>
                                <Card.Body className="text-center p-5">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '120px',
                                                height: '80px',
                                                backgroundColor: '#4ecdc4',
                                                borderRadius: '20px',
                                                color: 'white',
                                                fontSize: '2rem',
                                                fontWeight: 'bold'
                                            }}
                                        >
                                            01.
                                        </div>
                                    </div>
                                    <div className="mb-5">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '100px',
                                                height: '100px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaUser size={40} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-4" style={{ fontSize: '1.6rem', color: '#2c3e50' }}>Login and Register</h5>
                                    <p className="text-muted" style={{ fontSize: '1.1rem', lineHeight: '1.7' }}>
                                        Create your account on our platform with your email and
                                        basic details. Verify your identity through our secure registration
                                        process.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={4} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg" style={{ borderRadius: '25px' }}>
                                <Card.Body className="text-center p-5">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '120px',
                                                height: '80px',
                                                backgroundColor: '#4ecdc4',
                                                borderRadius: '20px',
                                                color: 'white',
                                                fontSize: '2rem',
                                                fontWeight: 'bold'
                                            }}
                                        >
                                            02.
                                        </div>
                                    </div>
                                    <div className="mb-5">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '100px',
                                                height: '100px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaEdit size={40} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-4" style={{ fontSize: '1.6rem', color: '#2c3e50' }}>Submit The Form</h5>
                                    <p className="text-muted" style={{ fontSize: '1.1rem', lineHeight: '1.7' }}>
                                        Complete the application form with your personal and travel
                                        details. Upload required documents including passport,
                                        visa, and address proof.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={4} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg" style={{ borderRadius: '25px' }}>
                                <Card.Body className="text-center p-5">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '120px',
                                                height: '80px',
                                                backgroundColor: '#4ecdc4',
                                                borderRadius: '20px',
                                                color: 'white',
                                                fontSize: '2rem',
                                                fontWeight: 'bold'
                                            }}
                                        >
                                            03.
                                        </div>
                                    </div>
                                    <div className="mb-5">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '100px',
                                                height: '100px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaCheckCircle size={40} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-4" style={{ fontSize: '1.6rem', color: '#2c3e50' }}>Wait Till Approved</h5>
                                    <p className="text-muted" style={{ fontSize: '1.1rem', lineHeight: '1.7' }}>
                                        Your application will be processed within 24-48 hours.
                                        Once approved, your forex card will be dispatched and delivered
                                        to your address.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* What is Forex Card Section - Full Page */}
            <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
                <Container>
                    <Row className="align-items-center">
                        <Col lg={6} className="pe-lg-5">
                            <h2 className="fw-bold mb-5" style={{ fontSize: '2.8rem', lineHeight: '1.3', color: '#2c3e50' }}>
                                What is a <span className="text-success">Forex Card</span> and Why is it
                                Useful?
                            </h2>
                            <p className="mb-5" style={{ fontSize: '1.2rem', lineHeight: '1.8', color: '#666', textAlign: 'justify' }}>
                                A Forex card is a prepaid travel card that allows you to load multiple
                                foreign currencies and use them for transactions abroad. It's the
                                most convenient and cost-effective way to manage your
                                international expenses.
                            </p>
                            <p className="mb-5" style={{ fontSize: '1.2rem', lineHeight: '1.8', color: '#666', textAlign: 'justify' }}>
                                Unlike cash or credit cards, forex cards offer better exchange rates,
                                enhanced security, and are widely accepted worldwide. They help
                                you avoid dynamic currency conversion charges and provide better
                                control over your travel budget.
                            </p>
                            <ul className="list-unstyled mb-5">
                                <li className="mb-4">
                                    <FaCheckCircle className="text-success me-4" size={20} />
                                    <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>RBI approved and regulated</span>
                                </li>
                                <li className="mb-4">
                                    <FaCheckCircle className="text-success me-4" size={20} />
                                    <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>Zero markup on currency conversion</span>
                                </li>
                                <li className="mb-4">
                                    <FaCheckCircle className="text-success me-4" size={20} />
                                    <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>Global acceptance worldwide</span>
                                </li>
                                <li className="mb-4">
                                    <FaCheckCircle className="textsuccess me-4" size={20} />
                                    <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>Real-time transaction notifications</span>
                                </li>
                            </ul>
                        </Col>
                        <Col lg={6} className="ps-lg-5">
                            <Card className="bg-light border-0 shadow-lg" style={{ borderRadius: '25px', height: '600px' }}>
                                <Card.Body className="p-5 d-flex flex-column justify-content-center">
                                    <h5 className="fw-bold mb-5" style={{ fontSize: '1.5rem', color: '#2c3e50' }}>Why Choose Our Forex Cards?</h5>

                                    <div className="mb-5">
                                        <div className="d-flex align-items-start mb-4">
                                            <div
                                                className="me-4 d-flex align-items-center justify-content-center flex-shrink-0"
                                                style={{
                                                    width: '60px',
                                                    height: '60px',
                                                    backgroundColor: '#e8f5e8',
                                                    borderRadius: '50%'
                                                }}
                                            >
                                                <FaShieldAlt className="text-success" size={24} />
                                            </div>
                                            <div>
                                                <h6 className="fw-bold mb-2" style={{ fontSize: '1.2rem', color: '#2c3e50' }}>Secure & Protected</h6>
                                                <p className="text-muted mb-0" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                                    Advanced security measures to keep your transactions safe
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mb-5">
                                        <div className="d-flex align-items-start mb-4">
                                            <div
                                                className="me-4 d-flex align-items-center justify-content-center flex-shrink-0"
                                                style={{
                                                    width: '60px',
                                                    height: '60px',
                                                    backgroundColor: '#e8f5e8',
                                                    borderRadius: '50%'
                                                }}
                                            >
                                                <FaGlobe className="text-success" size={24} />
                                            </div>
                                            <div>
                                                <h6 className="fw-bold mb-2" style={{ fontSize: '1.2rem', color: '#2c3e50' }}>Global Access</h6>
                                                <p className="text-muted mb-0" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                                    Use your card anywhere around the world with ease
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mb-0">
                                        <div className="d-flex align-items-start">
                                            <div
                                                className="me-4 d-flex align-items-center justify-content-center flex-shrink-0"
                                                style={{
                                                    width: '60px',
                                                    height: '60px',
                                                    backgroundColor: '#e8f5e8',
                                                    borderRadius: '50%'
                                                }}
                                            >
                                                <FaCreditCard className="text-success" size={24} />
                                            </div>
                                            <div>
                                                <h6 className="fw-bold mb-2" style={{ fontSize: '1.2rem', color: '#2c3e50' }}>Easy Management</h6>
                                                <p className="text-muted mb-0" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                                    Simple loading and tracking through our mobile app
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* Key Features Section - Full Page */}
            <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }} className="bg-light">
                <Container>
                    <div className="text-center mb-5">
                        <h2 className="fw-bold mb-4" style={{ fontSize: '3rem', color: '#2c3e50' }}>
                            Key <span className="text-success">Features</span>
                        </h2>
                        <p className="text-muted mx-auto" style={{ maxWidth: '800px', fontSize: '1.3rem', lineHeight: '1.8' }}>
                            Discover the powerful features that make our forex cards the preferred choice for
                            international travelers and businesses.
                        </p>
                    </div>
                    <Row>
                        <Col lg={4} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px', minHeight: '280px' }}>
                                <Card.Body className="text-center p-5 d-flex flex-column justify-content-between">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '90px',
                                                height: '90px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaBolt size={36} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-3" style={{ fontSize: '1.4rem', color: '#2c3e50' }}>Instant Activation</h5>
                                    <p className="text-muted" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                        Get your forex card activated instantly and
                                        start using it immediately for all your international transactions.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={4} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px', minHeight: '280px' }}>
                                <Card.Body className="text-center p-5 d-flex flex-column justify-content-between">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '90px',
                                                height: '90px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaLock size={36} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-3" style={{ fontSize: '1.4rem', color: '#2c3e50' }}>Advanced Security</h5>
                                    <p className="text-muted" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                        Chip and PIN technology with 24/7 fraud
                                        monitoring and instant blocking for maximum security.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={4} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px', minHeight: '280px' }}>
                                <Card.Body className="text-center p-5 d-flex flex-column justify-content-between">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '90px',
                                                height: '90px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaClock size={36} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-3" style={{ fontSize: '1.4rem', color: '#2c3e50' }}>24/7 Support</h5>
                                    <p className="text-muted" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                        Round-the-clock customer support for all
                                        your queries and assistance whenever you need help.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={4} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px', minHeight: '280px' }}>
                                <Card.Body className="text-center p-5 d-flex flex-column justify-content-between">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '90px',
                                                height: '90px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaGlobe size={36} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-3" style={{ fontSize: '1.4rem', color: '#2c3e50' }}>Global Acceptance</h5>
                                    <p className="text-muted" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                        Accepted at millions of locations
                                        worldwide including ATMs, shops, restaurants, and online stores.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={4} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px', minHeight: '280px' }}>
                                <Card.Body className="text-center p-5 d-flex flex-column justify-content-between">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '90px',
                                                height: '90px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaBell size={36} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-3" style={{ fontSize: '1.4rem', color: '#2c3e50' }}>Real-time Alerts</h5>
                                    <p className="text-muted" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                        Instant SMS and email notifications for all
                                        transactions and balance updates to keep you informed.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={4} md={6} className="mb-5">
                            <Card className="h-100 border-0 shadow-lg bg-white" style={{ borderRadius: '20px', minHeight: '280px' }}>
                                <Card.Body className="text-center p-5 d-flex flex-column justify-content-between">
                                    <div className="mb-4">
                                        <div
                                            className="mx-auto d-flex align-items-center justify-content-center"
                                            style={{
                                                width: '90px',
                                                height: '90px',
                                                backgroundColor: '#e8f5e8',
                                                borderRadius: '50%'
                                            }}
                                        >
                                            <FaCheckCircle size={36} className="text-success" />
                                        </div>
                                    </div>
                                    <h5 className="fw-bold mb-3" style={{ fontSize: '1.4rem', color: '#2c3e50' }}>Zero Foreign Fees</h5>
                                    <p className="text-muted" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                                        Complete protection with zero foreign
                                        transactions and currency conversion fees for better savings.
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* FAQ Section - Full Page */}
            <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
                <Container>
                    <div className="text-center mb-5">
                        <h2 className="fw-bold mb-4" style={{ fontSize: '3rem', color: '#2c3e50' }}>
                            Frequently Asked <span className="text-success">Questions</span>
                        </h2>
                        <p className="text-muted mx-auto" style={{ maxWidth: '700px', fontSize: '1.3rem', lineHeight: '1.8' }}>
                            Get answers to common questions about our forex card services and application process.
                        </p>
                    </div>

                    <Row className="justify-content-center">
                        <Col lg={10}>
                            <Accordion>
                                <Accordion.Item eventKey="0" className="mb-4 border-0 shadow-sm rounded-4">
                                    <Accordion.Header style={{ borderRadius: '15px' }}>
                                        <strong style={{ fontSize: '1.2rem' }}>What is a Forex Card and how does it work?</strong>
                                    </Accordion.Header>
                                    <Accordion.Body style={{ fontSize: '1.1rem', lineHeight: '1.8', color: '#666' }}>
                                        A Forex card is a prepaid travel card that allows you to load multiple foreign currencies
                                        and use them for transactions abroad. It works like a debit card but with better exchange
                                        rates and lower fees for international transactions.
                                    </Accordion.Body>
                                </Accordion.Item>

                                <Accordion.Item eventKey="1" className="mb-4 border-0 shadow-sm rounded-4">
                                    <Accordion.Header style={{ borderRadius: '15px' }}>
                                        <strong style={{ fontSize: '1.2rem' }}>How do I apply for a Forex Card?</strong>
                                    </Accordion.Header>
                                    <Accordion.Body style={{ fontSize: '1.1rem', lineHeight: '1.8', color: '#666' }}>
                                        You can apply online through our website by creating an account, filling out the application
                                        form, and uploading required documents like passport, visa, and address proof. Your card
                                        will be processed and delivered within 24-48 hours.
                                    </Accordion.Body>
                                </Accordion.Item>

                                <Accordion.Item eventKey="2" className="mb-4 border-0 shadow-sm rounded-4">
                                    <Accordion.Header style={{ borderRadius: '15px' }}>
                                        <strong style={{ fontSize: '1.2rem' }}>What are the charges for using a Forex Card?</strong>
                                    </Accordion.Header>
                                    <Accordion.Body style={{ fontSize: '1.1rem', lineHeight: '1.8', color: '#666' }}>
                                        Our forex cards have zero markup on currency conversion, no foreign transaction fees,
                                        and competitive exchange rates. There may be minimal charges for ATM withdrawals and
                                        card replacement, which are clearly mentioned in our fee structure.
                                    </Accordion.Body>
                                </Accordion.Item>

                                <Accordion.Item eventKey="3" className="mb-4 border-0 shadow-sm rounded-4">
                                    <Accordion.Header style={{ borderRadius: '15px' }}>
                                        <strong style={{ fontSize: '1.2rem' }}>Can I reload my Forex Card while traveling?</strong>
                                    </Accordion.Header>
                                    <Accordion.Body style={{ fontSize: '1.1rem', lineHeight: '1.8', color: '#666' }}>
                                        Yes, you can easily reload your forex card online through our website or mobile app
                                        from anywhere in the world. Funds are typically available within a few hours of reloading.
                                    </Accordion.Body>
                                </Accordion.Item>

                                <Accordion.Item eventKey="4" className="mb-4 border-0 shadow-sm rounded-4">
                                    <Accordion.Header style={{ borderRadius: '15px' }}>
                                        <strong style={{ fontSize: '1.2rem' }}>Is my money safe with a Forex Card?</strong>
                                    </Accordion.Header>
                                    <Accordion.Body style={{ fontSize: '1.1rem', lineHeight: '1.8', color: '#666' }}>
                                        Absolutely! Your forex card is protected by advanced chip and PIN technology, 24/7 fraud
                                        monitoring, and instant blocking features. All transactions are encrypted and secured with
                                        bank-level security protocols.
                                    </Accordion.Body>
                                </Accordion.Item>

                                <Accordion.Item eventKey="5" className="mb-4 border-0 shadow-sm rounded-4">
                                    <Accordion.Header style={{ borderRadius: '15px' }}>
                                        <strong style={{ fontSize: '1.2rem' }}>Which currencies can I load on my Forex Card?</strong>
                                    </Accordion.Header>
                                    <Accordion.Body style={{ fontSize: '1.1rem', lineHeight: '1.8', color: '#666' }}>
                                        You can load over 15 major currencies including USD, EUR, GBP, AUD, CAD, JPY, SGD,
                                        and many more. The card automatically uses the appropriate currency based on the
                                        country you're visiting.
                                    </Accordion.Body>
                                </Accordion.Item>
                            </Accordion>
                        </Col>
                    </Row>
                </Container>
            </section>
        </div>
    );
};

export default Home;