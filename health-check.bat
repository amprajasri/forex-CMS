@echo off
REM Forex CMS - Windows Health Check Script
echo 🏥 Forex Card Management System Health Check
echo ==============================================

REM Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker is not running. Please start Docker first.
    pause
    exit /b 1
)

echo ✅ Docker is running

REM Check if services are up
echo.
echo 🔍 Checking service status...

docker-compose ps | findstr "auth-service" | findstr "Up" >nul && echo ✅ auth-service is running || echo ❌ auth-service is not running
docker-compose ps | findstr "transaction-service" | findstr "Up" >nul && echo ✅ transaction-service is running || echo ❌ transaction-service is not running
docker-compose ps | findstr "exchange-rate-service" | findstr "Up" >nul && echo ✅ exchange-rate-service is running || echo ❌ exchange-rate-service is not running
docker-compose ps | findstr "report-service" | findstr "Up" >nul && echo ✅ report-service is running || echo ❌ report-service is not running
docker-compose ps | findstr "alert-service" | findstr "Up" >nul && echo ✅ alert-service is running || echo ❌ alert-service is not running
docker-compose ps | findstr "frontend" | findstr "Up" >nul && echo ✅ frontend is running || echo ❌ frontend is not running
docker-compose ps | findstr "nginx" | findstr "Up" >nul && echo ✅ nginx is running || echo ❌ nginx is not running

echo.
echo 🌐 Testing API endpoints...

curl -s -f "http://localhost:8080/api/auth/health" >nul && echo ✅ Auth API is healthy || echo ❌ Auth API is not responding
curl -s -f "http://localhost:8080/api/transactions/health" >nul && echo ✅ Transactions API is healthy || echo ❌ Transactions API is not responding
curl -s -f "http://localhost:8080/api/exchange-rates/health" >nul && echo ✅ Exchange Rates API is healthy || echo ❌ Exchange Rates API is not responding
curl -s -f "http://localhost:8080/api/reports/health" >nul && echo ✅ Reports API is healthy || echo ❌ Reports API is not responding
curl -s -f "http://localhost:8080/api/alerts/health" >nul && echo ✅ Alerts API is healthy || echo ❌ Alerts API is not responding

echo.
echo 🔗 Testing frontend...
curl -s -f "http://localhost:8080" >nul && echo ✅ Frontend is accessible || echo ❌ Frontend is not accessible

echo.
echo 📊 System URLs:
echo Frontend: http://localhost:8080
echo API Gateway: http://localhost:8080/api
echo.
echo Direct service access:
echo Auth: http://localhost:3001
echo Transactions: http://localhost:3002
echo Exchange Rates: http://localhost:3003
echo Reports: http://localhost:3004
echo Alerts: http://localhost:3005

pause
