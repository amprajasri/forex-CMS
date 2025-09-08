import React, { useState } from 'react';
import { Container, Row, Col, Card, Accordion } from 'react-bootstrap';

const FAQ = () => {
  return (
    <section className="py-5 bg-light">
      <Container>
        <div className="text-center mb-5">
          <h2 className="fw-bold">Frequently Asked <span className="text-success">Questions</span></h2>
          <p className="text-muted">
            Get answers to common questions about our forex card services and application process.
          </p>
        </div>
        
        <Row className="justify-content-center">
          <Col lg={8}>
            <Accordion>
              <Accordion.Item eventKey="0">
                <Accordion.Header>
                  <strong>What is a Forex Card and how does it work?</strong>
                </Accordion.Header>
                <Accordion.Body>
                  A Forex card is a prepaid travel card that allows you to load multiple foreign currencies 
                  and use them for transactions abroad. It works like a debit card but with better exchange 
                  rates and lower fees for international transactions.
                </Accordion.Body>
              </Accordion.Item>

              <Accordion.Item eventKey="1">
                <Accordion.Header>
                  <strong>How do I apply for a Forex Card?</strong>
                </Accordion.Header>
                <Accordion.Body>
                  You can apply online through our website by creating an account, filling out the application 
                  form, and uploading required documents like passport, visa, and address proof. Your card 
                  will be processed and delivered within 24-48 hours.
                </Accordion.Body>
              </Accordion.Item>

              <Accordion.Item eventKey="2">
                <Accordion.Header>
                  <strong>What are the charges for using a Forex Card?</strong>
                </Accordion.Header>
                <Accordion.Body>
                  Our forex cards have zero markup on currency conversion, no foreign transaction fees, 
                  and competitive exchange rates. There may be minimal charges for ATM withdrawals and 
                  card replacement, which are clearly mentioned in our fee structure.
                </Accordion.Body>
              </Accordion.Item>

              <Accordion.Item eventKey="3">
                <Accordion.Header>
                  <strong>Can I reload my Forex Card while traveling?</strong>
                </Accordion.Header>
                <Accordion.Body>
                  Yes, you can easily reload your forex card online through our website or mobile app 
                  from anywhere in the world. Funds are typically available within a few hours of reloading.
                </Accordion.Body>
              </Accordion.Item>

              <Accordion.Item eventKey="4">
                <Accordion.Header>
                  <strong>Is my money safe with a Forex Card?</strong>
                </Accordion.Header>
                <Accordion.Body>
                  Absolutely! Your forex card is protected by advanced chip and PIN technology, 24/7 fraud 
                  monitoring, and instant blocking features. All transactions are encrypted and secured with 
                  bank-level security protocols.
                </Accordion.Body>
              </Accordion.Item>

              <Accordion.Item eventKey="5">
                <Accordion.Header>
                  <strong>Which currencies can I load on my Forex Card?</strong>
                </Accordion.Header>
                <Accordion.Header>
                  You can load over 15 major currencies including USD, EUR, GBP, AUD, CAD, JPY, SGD, 
                  and many more. The card automatically uses the appropriate currency based on the 
                  country you're visiting.
                </Accordion.Header>
              </Accordion.Item>
            </Accordion>
          </Col>
        </Row>
      </Container>
    </section>
  );
};

export default FAQ;