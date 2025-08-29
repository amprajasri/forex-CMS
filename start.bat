@echo off
REM Forex Card Management System - Windows Deployment Script
echo 🚀 Starting Forex Card Management System...

REM Set environment variables for cloud databases
set DATABASE_URL=postgresql://neondb_owner:UhH9Q9xEtJhqU8pjOYNY4h7xUJFq2xNa@ep-dawn-grass-a5zg8iir.us-east-2.aws.neon.tech/neondb?sslmode=require
set REDIS_URL=redis://default:7rSrdwYyhXkBGjYiTgBPVbn66BUeL3Nd@redis-19833.c251.east-us-mz.azure.redns.redis-cloud.com:19833

REM Build and start services
echo 📦 Building Docker images...
REM docker-compose build

echo 🔄 Starting services...
REM docker-compose up -d

echo ⏳ Waiting for services to be ready...
REM timeout /t 30 /nobreak

echo 🏥 Checking service health...
REM curl -f http://localhost:8080/api/auth/health || echo ❌ Auth service not ready
REM curl -f http://localhost:8080/api/transactions/health || echo ❌ Transaction service not ready
REM curl -f http://localhost:8080/api/exchange-rates/health || echo ❌ Exchange rate service not ready
REM curl -f http://localhost:8080/api/reports/health || echo ❌ Report service not ready
REM curl -f http://localhost:8080/api/alerts/health || echo ❌ Alert service not ready

echo ⚠️ Docker commands are commented out for now
echo 📋 To run the services manually:
echo   1. Install Node.js dependencies in each service folder
echo   2. Start each service individually with 'npm start'
echo.
echo 🛠️ Manual Setup Instructions:
echo   cd backend\auth-service ^&^& npm install ^&^& npm start
echo   cd backend\transaction-service ^&^& npm install ^&^& npm start
echo   cd backend\exchange-rate-service ^&^& npm install ^&^& npm start
echo   cd backend\report-service ^&^& npm install ^&^& npm start
echo   cd backend\alert-service ^&^& npm install ^&^& npm start
echo   cd frontend ^&^& npm install ^&^& npm start

echo ✅ Environment variables set for cloud databases!
echo ⚠️ Docker is disabled - Use manual setup instructions above
REM echo 🌐 Frontend: http://localhost:8080
REM echo 📊 API Gateway: http://localhost:8080/api
echo.
echo 🔗 When services are running manually:
echo   🔐 Auth Service: http://localhost:3001
echo   💳 Transaction Service: http://localhost:3002
echo   📈 Exchange Rate Service: http://localhost:3003
echo   📋 Report Service: http://localhost:3004
echo   🔔 Alert Service: http://localhost:3005
echo   ⚛️ Frontend: http://localhost:3000

pause
