# Forex-CMS Fraud Detection & Transaction Validation System

## Overview

This system provides comprehensive fraud detection and transaction validation with email verification capabilities for the Forex-CMS platform. It includes real-time risk assessment, machine learning-based pattern recognition, and automated email verification workflows.

## 🔧 System Architecture

### Core Components

1. **TransactionValidationService** - Core fraud detection engine
2. **EmailVerificationService** - Professional email templates and verification workflows  
3. **EnhancedReconciliationController** - API endpoints for transaction processing
4. **Verification Routes** - Email verification response handling
5. **Enhanced Database Schema** - Tracking tables for fraud detection and verification

### Fraud Detection Features

- **Multi-layered Validation**: Amount thresholds, velocity checks, pattern recognition, location verification
- **Risk Scoring**: 1-100 scale with LOW/MEDIUM/HIGH/CRITICAL levels
- **Real-time Alerts**: Instant email notifications for suspicious transactions
- **Behavioral Analysis**: User spending pattern analysis and anomaly detection
- **Administrative Dashboard**: Fraud statistics and rule management

## 🚀 Setup Instructions

### 1. Database Setup

Execute the enhanced schema to create required tables:

```bash
# Run the enhanced schema
psql -U your_user -d forex_cms -f backend/reconciliation-service/enhanced-schema.sql
```

Key tables created:
- `transaction_verifications` - Email verification tracking
- `fraud_detection_rules` - Configurable fraud rules
- `transaction_risk_scores` - Risk assessment details
- `user_behavior_patterns` - Behavioral analysis data

### 2. Environment Variables

Add these variables to your `.env` file:

```env
# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=Forex-CMS Security <noreply@forex-cms.com>

# Frontend URL for verification links
FRONTEND_URL=http://localhost:3000

# Reconciliation Service
RECONCILIATION_SERVICE_PORT=3006
```

### 3. Install Dependencies

```bash
cd backend/reconciliation-service
npm install axios crypto
```

### 4. Start Services

```bash
# Start reconciliation service
cd backend/reconciliation-service
npm start

# Verify service is running
curl http://localhost:3006/health
```

## 📚 API Documentation

### Transaction Validation

**POST** `/api/enhanced-reconciliation/validate-transaction`

Submit a transaction for fraud detection analysis.

```json
{
  "amount": 250.00,
  "currency": "USD",
  "merchantName": "Amazon.com",
  "merchantId": "AMAZON_001",
  "type": "purchase",
  "cardNumber": "1234",
  "location": {
    "country": "US",
    "city": "Seattle",
    "latitude": 47.6062,
    "longitude": -122.3321
  },
  "deviceInfo": {
    "userAgent": "Mozilla/5.0...",
    "platform": "Windows",
    "language": "en-US"
  },
  "userIp": "192.168.1.100"
}
```

**Response:**
```json
{
  "success": true,
  "transaction": {
    "amount": 250.00,
    "currency": "USD",
    "merchantName": "Amazon.com",
    "type": "purchase"
  },
  "validation": {
    "isLegitimate": true,
    "riskScore": 35,
    "riskLevel": "MEDIUM",
    "requiresVerification": true,
    "triggeredRules": [
      {
        "type": "large_amount",
        "severity": "MEDIUM",
        "message": "Transaction amount exceeds 50% of daily limit"
      }
    ]
  },
  "verification": {
    "verificationId": "12345",
    "status": "pending_verification",
    "expiresAt": "2024-01-01T12:30:00Z",
    "message": "Transaction requires verification. Please check your email."
  }
}
```

### Transaction History

**GET** `/api/enhanced-reconciliation/transactions`

Get user's transaction history with risk analysis.

**Query Parameters:**
- `status` - Filter by transaction status
- `riskLevel` - Filter by risk level (LOW, MEDIUM, HIGH, CRITICAL)
- `dateFrom` / `dateTo` - Date range filter
- `limit` / `offset` - Pagination

### Email Verification

**GET** `/api/verification/verify/:token?action=verify`

Handle email verification responses.

**Query Parameters:**
- `action` - Either `verify` (approve) or `deny` (block)

**GET** `/api/verification/pending`

Get user's pending verifications.

**GET** `/api/verification/status/:verificationId`

Check verification status.

### Admin Endpoints

**GET** `/api/enhanced-reconciliation/fraud-statistics`

Get fraud detection statistics (Admin only).

**PUT** `/api/enhanced-reconciliation/fraud-rules`

Update fraud detection rules (Admin only).

## 🛡️ Fraud Detection Rules

### Default Rules

1. **Large Amount**: Transactions >50% of spending limits
2. **High Velocity**: Multiple transactions in short timeframe
3. **Unusual Time**: Transactions outside normal hours (11 PM - 6 AM)
4. **Multiple Failures**: Repeated failed transaction attempts
5. **Foreign Transaction**: Transactions from different countries
6. **Duplicate Transaction**: Identical transactions within short period

### Risk Scoring

- **0-25**: LOW risk - Auto-approve
- **26-60**: MEDIUM risk - May require verification
- **61-85**: HIGH risk - Requires verification
- **86-100**: CRITICAL risk - Auto-block or manual review

## 📧 Email Verification System

### Email Types

1. **Large Payment Verification**
   - Professional blue theme
   - Clear transaction details
   - Simple verify/deny buttons
   - 30-minute expiration

2. **Suspicious Activity Alert**
   - Orange warning theme
   - Risk factors listed
   - Immediate action required
   - Security recommendations

3. **Critical Fraud Alert**
   - Red critical theme
   - Animated attention elements
   - Emergency hotline information
   - Account security instructions

### Verification Workflow

1. User submits transaction
2. Fraud detection analysis runs
3. If verification required:
   - Verification record created
   - Email sent with unique token
   - Transaction held in pending status
4. User clicks email link
5. Verification processed
6. Transaction approved/blocked
7. Confirmation email sent

## 🧪 Testing

### Automated Testing

Run the comprehensive test suite:

```bash
cd backend/reconciliation-service
node test-fraud-detection.js
```

**Before running tests:**
1. Replace `TEST_USER_TOKEN` with valid JWT
2. Ensure service is running on port 3006
3. Configure SMTP settings

### Test Scenarios

1. **Low Risk**: Small amounts, known merchants
2. **Medium Risk**: Large amounts, trusted merchants  
3. **High Risk**: Large amounts, unknown merchants, foreign locations
4. **Critical Risk**: Multiple fraud indicators
5. **Velocity Attack**: Rapid transaction sequence

### Manual Testing

Use tools like Postman or curl to test specific scenarios:

```bash
# Test low-risk transaction
curl -X POST http://localhost:3006/api/enhanced-reconciliation/validate-transaction \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 25.50,
    "currency": "USD", 
    "merchantName": "Starbucks",
    "type": "purchase"
  }'
```

## 🔧 Configuration

### Fraud Rule Customization

Update rules via admin API or database:

```sql
-- Update large amount threshold
UPDATE fraud_detection_rules 
SET threshold_value = 1000.00 
WHERE rule_type = 'large_amount';

-- Disable velocity checking
UPDATE fraud_detection_rules 
SET is_active = false 
WHERE rule_type = 'high_velocity';
```

### Email Template Customization

Modify templates in `EmailVerificationService.js`:
- Update colors and styling
- Add company branding
- Customize message content
- Add additional security features

## 📊 Monitoring & Analytics

### Key Metrics

- Transaction volume and approval rates
- Fraud detection accuracy
- False positive rates
- Average risk scores
- Email verification response rates

### Logging

All activities are logged with structured data:
- Transaction validations
- Risk score calculations
- Email sending status
- Verification responses
- Admin actions

### Performance Optimization

- Database indexing on commonly queried fields
- Caching of fraud rules and user patterns
- Async email sending
- Rate limiting on API endpoints

## 🛠️ Troubleshooting

### Common Issues

1. **Email not sending**
   - Check SMTP configuration
   - Verify email credentials
   - Check spam folders

2. **High false positives**
   - Adjust fraud rule thresholds
   - Review risk scoring algorithm
   - Analyze user behavior patterns

3. **Verification links not working**
   - Check FRONTEND_URL configuration
   - Verify token expiration settings
   - Check database connectivity

### Debug Mode

Enable detailed logging:

```env
NODE_ENV=development
LOG_LEVEL=debug
```

## 🔒 Security Considerations

### Data Protection

- Sensitive data encrypted in database
- PCI compliance for card data
- Secure token generation
- HTTPS for all communications

### Access Control

- JWT-based authentication
- Role-based authorization
- Admin-only endpoints protected
- Rate limiting on all endpoints

### Email Security

- Verification tokens expire in 30 minutes
- Unique tokens per verification
- Secure email templates
- No sensitive data in email content

## 🚀 Future Enhancements

### Planned Features

1. **Machine Learning Integration**
   - ML-based risk scoring
   - Behavioral pattern learning
   - Adaptive fraud rules

2. **Advanced Analytics**
   - Real-time dashboards
   - Fraud trend analysis
   - Predictive modeling

3. **Integration Enhancements**
   - Mobile app notifications
   - SMS verification backup
   - Third-party fraud services

4. **User Experience**
   - In-app verification
   - Biometric verification
   - Streamlined workflows

## 📞 Support

For technical support or questions:
- Email: dev-support@forex-cms.com
- Documentation: `/docs/fraud-detection`
- Issue Tracker: GitHub Issues

---

**Version:** 1.0.0  
**Last Updated:** January 2024  
**Maintainer:** Forex-CMS Development Team