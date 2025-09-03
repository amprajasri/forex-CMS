# Forex Card Management System (CMS)

A comprehensive cloud-native microservices-based Forex Card Management System built with MERN stack, PostgreSQL, and Redis. Features real-time exchange rates, fraud detection, reporting, and alert systems with cloud database integration.

## ☁️ Cloud Infrastructure

### Database Configuration
- **PostgreSQL**: Neon Cloud Database with SSL
- **Redis Cache**: Azure Redis Cloud
- **Deployment**: Docker Compose with cloud-native configuration

### Quick Cloud Deployment
```bash
# Windows
start.bat

# Linux/Mac
chmod +x start.sh && ./start.sh
```

**Access URLs:**
- Frontend: http://localhost:8080
- API Gateway: http://localhost:8080/api

## 🚀 Features

### Core Functionality
- **Multi-Currency Forex Cards** - Support for USD, EUR, GBP, JPY, CAD, AUD, CHF, SGD
- **Real-time Exchange Rates** - Live rate updates every 5 minutes with API integration
- **Transaction Management** - Complete CRUD operations for forex transactions
- **Balance Tracking** - Multi-currency balance management with conversion
- **Card Management** - Issue, block, unblock, and manage forex cards

### Security & Fraud Detection
- **JWT Authentication** - Secure authentication with refresh tokens
- **Fraud Detection** - Real-time transaction analysis with risk scoring
- **Role-based Access Control** - Admin and user role management
- **Rate Limiting** - API protection with request throttling
- **Security Headers** - Comprehensive security middleware

### Reporting & Analytics
- **PDF/CSV Reports** - Transaction summaries, balance statements, card usage
- **Real-time Dashboard** - Interactive charts and balance overview
- **Exchange Rate History** - Historical rate tracking and trends
- **Reconciliation Reports** - Bank reconciliation and settlement

### Alerts & Notifications
- **Real-time Alerts** - WebSocket-based instant notifications
- **Email Notifications** - Automated email alerts for transactions
- **SMS Integration** - Critical security alerts via SMS
- **Fraud Alerts** - Immediate notification of suspicious activities

## 🏗 Architecture

### Microservices Design
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │     Nginx       │    │   PostgreSQL    │
│   (React)       │◄──►│  (Load Balancer)│    │   (Database)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                ▲
                                │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
┌───────▼────┐    ┌─────────▼───┐    ┌────────▼────┐    ┌─────────▼────┐
│Auth Service│    │Transaction  │    │Exchange Rate│    │Report Service│
│   :3001    │    │Service :3002│    │Service :3003│    │    :3004     │
└────────────┘    └─────────────┘    └─────────────┘    └──────────────┘
                                                                ▲
                  ┌─────────────────┐    ┌─────────────────┐   │
                  │  Alert Service  │    │     Redis       │───┘
                  │     :3005       │    │   (Caching)     │
                  └─────────────────┘    └─────────────────┘
```

### Technology Stack

**Frontend:**
- React.js with JSX
- Redux Toolkit for state management
- Bootstrap for UI components
- React Router for navigation
- Axios for API communication
- React Icons for UI icons

**Backend Services:**
- Node.js with Express.js
- PostgreSQL database
- Redis for caching and sessions
- JWT authentication
- WebSocket for real-time features

**DevOps & Deployment:**
- Docker & Docker Compose
- Nginx reverse proxy
- Health checks and monitoring
- Environment-based configuration

## 📦 Services Overview

### 1. Auth Service (Port 3001)
- User registration and login
- JWT token management
- Password reset functionality
- Profile management
- Role-based access control

### 2. Transaction Service (Port 3002)
- Transaction CRUD operations
- Forex card management
- Balance calculations
- Multi-currency support
- Transaction history

### 3. Exchange Rate Service (Port 3003)
- Live exchange rate fetching
- Currency conversion
- Rate history tracking
- Scheduled rate updates
- API integration with fallbacks

### 4. Report Service (Port 3004)
- PDF/CSV report generation
- Transaction summaries
- Balance statements
- Card usage reports
- Download management

### 5. Alert Service (Port 3005)
- Real-time fraud detection
- WebSocket notifications
- Email and SMS alerts
- Alert management
- Risk assessment

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose (optional)

### Development Setup

1. **Clone the repository**
```bash
git clone <repository-url>
cd Forex-CMS
```

2. **Database Setup**
```bash
# Install PostgreSQL and create database
createdb forex_cms
psql forex_cms < database/schema.sql
```

3. **Install Dependencies**
```bash
# Install all service dependencies
npm run install:all

# Or install individually
cd auth-service && npm install
cd ../transaction-service && npm install
cd ../exchange-rate-service && npm install
cd ../report-service && npm install
cd ../alert-service && npm install
cd ../frontend && npm install
```

4. **Environment Configuration**
```bash
# Copy environment files
cp auth-service/.env.example auth-service/.env
cp transaction-service/.env.example transaction-service/.env
cp exchange-rate-service/.env.example exchange-rate-service/.env
cp report-service/.env.example report-service/.env
cp alert-service/.env.example alert-service/.env

# Update environment variables in each .env file
```

5. **Start Services**
```bash
# Start all services in development mode
npm run dev:all

# Or start individually
cd auth-service && npm run dev
cd transaction-service && npm run dev
cd exchange-rate-service && npm run dev
cd report-service && npm run dev
cd alert-service && npm run dev
cd frontend && npm start
```

### Docker Deployment

1. **Using Docker Compose**
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

2. **Environment Variables**
Update the environment variables in `docker-compose.yml`:
- Database credentials
- JWT secrets
- Email/SMS configuration
- Exchange rate API keys

## 🔧 Configuration

### Environment Variables

**Database Configuration:**
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=forex_cms
DB_USER=admin
DB_PASSWORD=admin123
```

**Authentication:**
```env
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_EXPIRE=24h
JWT_REFRESH_EXPIRE=7d
```

**External APIs:**
```env
EXCHANGE_API_KEY=56e664039987af5dcf2eef6d
EXCHANGE_API_URL=https://v6.exchangerate-api.com/v6/56e664039987af5dcf2eef6d/latest
```

**Email Configuration:**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=noreply@forexcms.com
```

## 📊 Database Schema

### Core Tables
- **users** - User accounts and profiles
- **forex_cards** - Forex card information
- **transactions** - Transaction records
- **card_balances** - Multi-currency balances
- **exchange_rates** - Exchange rate history
- **user_alerts** - Alert and notification records
- **reports** - Generated report metadata

### Key Features
- Foreign key relationships
- Indexes for performance
- Triggers for automated updates
- Sample currency data
- Audit timestamps

## 🔐 Security Features

### Authentication & Authorization
- JWT-based authentication
- Refresh token mechanism
- Role-based access control
- Password hashing with bcrypt
- Session management

### API Security
- Rate limiting
- CORS protection
- Helmet security headers
- Input validation
- SQL injection prevention

### Fraud Detection
- Transaction amount analysis
- Frequency pattern detection
- Geographic anomaly detection
- Velocity checking
- Risk scoring algorithm

## 📈 Monitoring & Logging

### Health Checks
- Service availability monitoring
- Database connection checks
- Redis connectivity verification
- API response time tracking

### Logging
- Winston-based logging
- Structured log format
- Error tracking
- Performance monitoring
- Security event logging

## 🧪 Testing

### Running Tests
```bash
# Run all tests
npm run test:all

# Run service-specific tests
cd auth-service && npm test
cd transaction-service && npm test
```

### Test Coverage
- Unit tests for business logic
- Integration tests for APIs
- Frontend component testing
- End-to-end testing
- Security testing

## 📖 API Documentation

### Authentication Endpoints
```
POST /api/auth/register    - User registration
POST /api/auth/login       - User login
POST /api/auth/refresh     - Token refresh
GET  /api/auth/profile     - Get user profile
PUT  /api/auth/profile     - Update profile
```

### Transaction Endpoints
```
GET    /api/transactions         - Get transactions
POST   /api/transactions         - Create transaction
GET    /api/transactions/:id     - Get transaction details
PUT    /api/transactions/:id     - Update transaction
DELETE /api/transactions/:id     - Delete transaction
```

### Card Management
```
GET    /api/cards              - Get user cards
POST   /api/cards              - Create new card
GET    /api/cards/:id          - Get card details
PATCH  /api/cards/:id/status   - Update card status
POST   /api/cards/:id/load     - Load card balance
```

### Exchange Rates
```
GET /api/exchange-rates/latest       - Get latest rates
GET /api/exchange-rates/convert      - Convert currencies
GET /api/exchange-rates/history      - Get rate history
```

### Reports
```
GET  /api/reports           - Get user reports
POST /api/reports/generate  - Generate new report
GET  /api/reports/:id/download - Download report
```

### Alerts
```
GET    /api/alerts              - Get user alerts
PATCH  /api/alerts/:id/read     - Mark alert as read
DELETE /api/alerts              - Clear all alerts
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation
- Review the troubleshooting guide

## 🔄 Version History

- **v1.0.0** - Initial release with core functionality
- **v1.1.0** - Added fraud detection and alerts
- **v1.2.0** - Enhanced reporting and analytics
- **v1.3.0** - WebSocket integration and real-time features

## 🗺 Roadmap

- [ ] Mobile application
- [ ] Advanced analytics dashboard
- [ ] Machine learning fraud detection
- [ ] Multi-factor authentication
- [ ] API versioning
- [ ] Automated testing pipeline
- [ ] Performance optimization
- [ ] Microservice monitoring dashboard

## Architecture
- **Frontend**: React.js + Redux Toolkit + Bootstrap
- **Backend**: Node.js microservices (Auth, Transaction, Exchange Rate, Reconciliation, Report, Alert)
- **Database**: PostgreSQL
- **Integration**: REST APIs with JWT authentication
- **Deployment**: Azure App Service with CI/CD via GitHub Actions

## Project Structure

```
Forex-CMS/
├── backend/                    # 🎯 All Microservices (Main Implementation)
│   ├── auth-service/          # 🔐 JWT authentication & user management
│   ├── transaction-service/   # 💳 Transaction management & balance calculation
│   ├── exchange-rate-service/ # 📈 Live exchange rates & currency conversion
│   ├── report-service/        # 📊 Report generation (PDF/CSV/Analytics)
│   ├── alert-service/         # 🔔 Real-time alerts & fraud detection
│   ├── reconciliation-service/# 🔄 Bank reconciliation (placeholder)
│   └── shared/               # 🛠️ Shared utilities, database, middleware
├── frontend/                  # ⚛️ React application with Redux
├── nginx/                     # 🌐 Reverse proxy configuration
├── database/                  # 🗄️ PostgreSQL schemas & migrations
├── deployment/                # 🚀 Docker & deployment configs
├── docs/                      # 📚 API documentation & project specs
├── docker-compose.yml         # 🐳 Cloud-ready container orchestration
├── start.bat / start.sh       # 🚀 One-click deployment scripts
└── health-check.bat / .sh     # 🏥 System health monitoring
```

**Note**: All backend services are located in the `backend/` folder for proper microservices architecture and Docker deployment.

## Development Milestones

### Milestone 1: PostgreSQL + Node Backend + Base React UI
- ✅ Project structure setup
- 🔄 Auth & Transaction services
- 🔄 Basic React UI with login/register

### Milestone 2: Express + API Integration + Redux State
- 🔄 Dashboard with live balance
- 🔄 Transaction management
- 🔄 Redux state management

### Milestone 3: Microservices + Azure Deployment
- 🔄 Reconciliation service
- 🔄 Azure deployment setup
- 🔄 Microservices communication

### Milestone 4: Security + Reports + Alerts + Final Deployment
- 🔄 Report generation
- 🔄 Fraud detection & alerts
- 🔄 Production deployment with CI/CD

## Getting Started

### Prerequisites
- Node.js (v18+)
- PostgreSQL (v14+)
- Azure CLI (for deployment)

### Installation
```bash
# Clone repository
git clone <repository-url>
cd Forex-CMS

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install

# Setup database
cd ../database
# Run migration scripts
```

## API Documentation
See `/docs/api-documentation.md` for detailed API specifications.

## Contributing
Please read `/docs/contributing.md` for development guidelines.