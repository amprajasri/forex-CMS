#!/bin/bash

# Forex Card Management System - Deployment Script
echo "🚀 Starting Forex Card Management System..."

# Set environment variables for cloud databases
export DATABASE_URL="postgresql://neondb_owner:UhH9Q9xEtJhqU8pjOYNY4h7xUJFq2xNa@ep-dawn-grass-a5zg8iir.us-east-2.aws.neon.tech/neondb?sslmode=require"
export REDIS_URL="redis://default:7rSrdwYyhXkBGjYiTgBPVbn66BUeL3Nd@redis-19833.c251.east-us-mz.azure.redns.redis-cloud.com:19833"

# Build and start services
echo "📦 Building Docker images..."
docker-compose build

echo "🔄 Starting services..."
docker-compose up -d

echo "⏳ Waiting for services to be ready..."
sleep 30

echo "🏥 Checking service health..."
curl -f http://localhost:8080/api/auth/health || echo "❌ Auth service not ready"
curl -f http://localhost:8080/api/transactions/health || echo "❌ Transaction service not ready"
curl -f http://localhost:8080/api/exchange-rates/health || echo "❌ Exchange rate service not ready"
curl -f http://localhost:8080/api/reports/health || echo "❌ Report service not ready"
curl -f http://localhost:8080/api/alerts/health || echo "❌ Alert service not ready"

echo "✅ Forex Card Management System is running!"
echo "🌐 Frontend: http://localhost:8080"
echo "📊 API Gateway: http://localhost:8080/api"
echo ""
echo "Services:"
echo "  🔐 Auth Service: http://localhost:3001"
echo "  💳 Transaction Service: http://localhost:3002"
echo "  📈 Exchange Rate Service: http://localhost:3003"
echo "  📋 Report Service: http://localhost:3004"
echo "  🔔 Alert Service: http://localhost:3005"
