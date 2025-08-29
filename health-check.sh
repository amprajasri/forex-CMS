#!/bin/bash

# Forex CMS - Health Check Script
echo "🏥 Forex Card Management System Health Check"
echo "=============================================="

# Check if Docker is running
if ! docker info >/dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

echo "✅ Docker is running"

# Check if services are up
echo ""
echo "🔍 Checking service status..."

services=("auth-service" "transaction-service" "exchange-rate-service" "report-service" "alert-service" "frontend" "nginx")
for service in "${services[@]}"; do
    if docker-compose ps | grep -q "$service.*Up"; then
        echo "✅ $service is running"
    else
        echo "❌ $service is not running"
    fi
done

echo ""
echo "🌐 Testing API endpoints..."

# Test health endpoints
endpoints=(
    "http://localhost:8080/api/auth/health"
    "http://localhost:8080/api/transactions/health"
    "http://localhost:8080/api/exchange-rates/health"
    "http://localhost:8080/api/reports/health"
    "http://localhost:8080/api/alerts/health"
)

for endpoint in "${endpoints[@]}"; do
    if curl -s -f "$endpoint" >/dev/null; then
        echo "✅ $(echo $endpoint | sed 's/.*\/api\/\([^\/]*\)\/.*/\1/') API is healthy"
    else
        echo "❌ $(echo $endpoint | sed 's/.*\/api\/\([^\/]*\)\/.*/\1/') API is not responding"
    fi
done

echo ""
echo "🔗 Testing frontend..."
if curl -s -f "http://localhost:8080" >/dev/null; then
    echo "✅ Frontend is accessible"
else
    echo "❌ Frontend is not accessible"
fi

echo ""
echo "📊 System URLs:"
echo "Frontend: http://localhost:8080"
echo "API Gateway: http://localhost:8080/api"
echo ""
echo "Direct service access:"
echo "Auth: http://localhost:3001"
echo "Transactions: http://localhost:3002"
echo "Exchange Rates: http://localhost:3003"
echo "Reports: http://localhost:3004"
echo "Alerts: http://localhost:3005"
