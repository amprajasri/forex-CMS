# Azure Deployment Guide for Forex CMS

## 🚀 Azure Deployment Strategy

Your Forex CMS can be deployed to Azure using multiple approaches. Here's the recommended production-ready deployment strategy:

## 📋 Deployment Options

### Option 1: Azure Container Instances (Recommended for Start)
- **Best for**: Quick deployment, testing, small to medium workloads
- **Cost**: Low to moderate
- **Complexity**: Low
- **Scalability**: Manual scaling

### Option 2: Azure Kubernetes Service (AKS)
- **Best for**: High availability, auto-scaling, enterprise workloads
- **Cost**: Moderate to high
- **Complexity**: High
- **Scalability**: Auto-scaling

### Option 3: Azure App Service
- **Best for**: Individual microservices, managed platform
- **Cost**: Moderate
- **Complexity**: Medium
- **Scalability**: Auto-scaling

## 🏗️ Recommended Architecture (Option 1 + 2 Hybrid)

```
Internet
    ↓
Azure Load Balancer
    ↓
Azure Container Instances (Frontend + API Gateway)
    ↓
Azure Database for PostgreSQL
Azure Redis Cache
Azure Key Vault (Secrets)
Azure Storage Account (Logs, Files)
```

## 🔧 Step-by-Step Deployment

### Phase 1: Prepare Azure Resources

#### 1. Create Resource Group
```bash
# Login to Azure
az login

# Create resource group
az group create \
  --name forex-cms-prod \
  --location "East US"
```

#### 2. Create Azure Database for PostgreSQL
```bash
# Create PostgreSQL server
az postgres flexible-server create \
  --resource-group forex-cms-prod \
  --name forex-cms-db-server \
  --location "East US" \
  --admin-user forexadmin \
  --admin-password "YourSecurePassword123!" \
  --sku-name Standard_B1ms \
  --tier Burstable \
  --storage-size 32 \
  --version 15

# Create database
az postgres flexible-server db create \
  --resource-group forex-cms-prod \
  --server-name forex-cms-db-server \
  --database-name forexcms_db

# Configure firewall (allow Azure services)
az postgres flexible-server firewall-rule create \
  --resource-group forex-cms-prod \
  --name forex-cms-db-server \
  --rule-name AllowAzureServices \
  --start-ip-address 0.0.0.0 \
  --end-ip-address 0.0.0.0
```

#### 3. Create Azure Redis Cache
```bash
az redis create \
  --resource-group forex-cms-prod \
  --name forex-cms-redis \
  --location "East US" \
  --sku Basic \
  --vm-size c0
```

#### 4. Create Azure Key Vault
```bash
az keyvault create \
  --resource-group forex-cms-prod \
  --name forex-cms-keyvault \
  --location "East US"
```

#### 5. Create Azure Container Registry
```bash
az acr create \
  --resource-group forex-cms-prod \
  --name forexcmsregistry \
  --sku Basic \
  --admin-enabled true
```

### Phase 2: Configure Secrets

#### Store secrets in Key Vault
```bash
# Database secrets
az keyvault secret set \
  --vault-name forex-cms-keyvault \
  --name db-password \
  --value "YourSecurePassword123!"

# JWT Secret
az keyvault secret set \
  --vault-name forex-cms-keyvault \
  --name jwt-secret \
  --value "your-very-long-jwt-secret-at-least-32-characters-here"

# SMTP Configuration
az keyvault secret set \
  --vault-name forex-cms-keyvault \
  --name smtp-password \
  --value "your-smtp-password"

# Get Redis connection string
REDIS_CONNECTION=$(az redis show-connection-string \
  --resource-group forex-cms-prod \
  --name forex-cms-redis \
  --auth-type password \
  --query connectionString -o tsv)

az keyvault secret set \
  --vault-name forex-cms-keyvault \
  --name redis-connection \
  --value "$REDIS_CONNECTION"
```

### Phase 3: Build and Push Docker Images

#### Build images locally and push to ACR
```bash
# Get ACR login server
ACR_LOGIN_SERVER=$(az acr show \
  --resource-group forex-cms-prod \
  --name forexcmsregistry \
  --query loginServer -o tsv)

# Login to ACR
az acr login --name forexcmsregistry

# Build and push each service
cd D:\Source Codes\Forex-CMS

# Auth Service
docker build -t $ACR_LOGIN_SERVER/forex-cms/auth-service:latest backend/auth-service/
docker push $ACR_LOGIN_SERVER/forex-cms/auth-service:latest

# Transaction Service  
docker build -t $ACR_LOGIN_SERVER/forex-cms/transaction-service:latest backend/transaction-service/
docker push $ACR_LOGIN_SERVER/forex-cms/transaction-service:latest

# Exchange Rate Service
docker build -t $ACR_LOGIN_SERVER/forex-cms/exchange-rate-service:latest backend/exchange-rate-service/
docker push $ACR_LOGIN_SERVER/forex-cms/exchange-rate-service:latest

# Reconciliation Service
docker build -t $ACR_LOGIN_SERVER/forex-cms/reconciliation-service:latest backend/reconciliation-service/
docker push $ACR_LOGIN_SERVER/forex-cms/reconciliation-service:latest

# Report Service
docker build -t $ACR_LOGIN_SERVER/forex-cms/report-service:latest backend/report-service/
docker push $ACR_LOGIN_SERVER/forex-cms/report-service:latest

# Alert Service
docker build -t $ACR_LOGIN_SERVER/forex-cms/alert-service:latest backend/alert-service/
docker push $ACR_LOGIN_SERVER/forex-cms/alert-service:latest

# Chatbot Service
docker build -t $ACR_LOGIN_SERVER/forex-cms/chatbot-service:latest backend/chatbot-service/
docker push $ACR_LOGIN_SERVER/forex-cms/chatbot-service:latest

# Frontend
docker build -t $ACR_LOGIN_SERVER/forex-cms/frontend:latest frontend/
docker push $ACR_LOGIN_SERVER/forex-cms/frontend:latest
```

### Phase 4: Deploy Database Schema

#### Connect and setup database
```bash
# Get database connection details
DB_HOST=$(az postgres flexible-server show \
  --resource-group forex-cms-prod \
  --name forex-cms-db-server \
  --query fullyQualifiedDomainName -o tsv)

# Connect and run schema
psql "host=$DB_HOST port=5432 dbname=forexcms_db user=forexadmin password=YourSecurePassword123! sslmode=require" \
  -f database/schema.sql

psql "host=$DB_HOST port=5432 dbname=forexcms_db user=forexadmin password=YourSecurePassword123! sslmode=require" \
  -f database/production-optimization.sql
```

## 🐳 Container Deployment Templates

### Deploy using Azure Container Instances

I'll create individual deployment files for each service:

#### Auth Service Container
```bash
az container create \
  --resource-group forex-cms-prod \
  --name auth-service \
  --image $ACR_LOGIN_SERVER/forex-cms/auth-service:latest \
  --registry-login-server $ACR_LOGIN_SERVER \
  --registry-username forexcmsregistry \
  --registry-password $(az acr credential show --name forexcmsregistry --query passwords[0].value -o tsv) \
  --dns-name-label forex-cms-auth \
  --ports 3001 \
  --environment-variables \
    NODE_ENV=production \
    PORT=3001 \
    DB_HOST=$DB_HOST \
    DB_PORT=5432 \
    DB_NAME=forexcms_db \
    DB_USER=forexadmin \
  --secure-environment-variables \
    DB_PASSWORD=@Microsoft.KeyVault(SecretUri=https://forex-cms-keyvault.vault.azure.net/secrets/db-password/) \
    JWT_SECRET=@Microsoft.KeyVault(SecretUri=https://forex-cms-keyvault.vault.azure.net/secrets/jwt-secret/) \
    SMTP_PASS=@Microsoft.KeyVault(SecretUri=https://forex-cms-keyvault.vault.azure.net/secrets/smtp-password/) \
  --cpu 1 \
  --memory 1
```

## 🎛️ Azure Container Apps (Alternative Recommended)

Azure Container Apps is newer and better for microservices. Here's the configuration:

### Create Container Apps Environment
```bash
# Install the containerapp extension
az extension add --name containerapp --upgrade

# Create Container Apps environment
az containerapp env create \
  --name forex-cms-env \
  --resource-group forex-cms-prod \
  --location "East US"
```

### Deploy Services to Container Apps
```bash
# Auth Service
az containerapp create \
  --name auth-service \
  --resource-group forex-cms-prod \
  --environment forex-cms-env \
  --image $ACR_LOGIN_SERVER/forex-cms/auth-service:latest \
  --registry-server $ACR_LOGIN_SERVER \
  --registry-username forexcmsregistry \
  --registry-password $(az acr credential show --name forexcmsregistry --query passwords[0].value -o tsv) \
  --target-port 3001 \
  --ingress external \
  --min-replicas 1 \
  --max-replicas 5 \
  --cpu 0.5 \
  --memory 1Gi \
  --env-vars \
    NODE_ENV=production \
    PORT=3001 \
    DB_HOST=$DB_HOST \
    DB_PORT=5432 \
    DB_NAME=forexcms_db \
    DB_USER=forexadmin \
  --secrets \
    db-password=@Microsoft.KeyVault(SecretUri=https://forex-cms-keyvault.vault.azure.net/secrets/db-password/) \
    jwt-secret=@Microsoft.KeyVault(SecretUri=https://forex-cms-keyvault.vault.azure.net/secrets/jwt-secret/)
```

## 🔄 CI/CD Pipeline with GitHub Actions

Create `.github/workflows/azure-deploy.yml`:

```yaml
name: Deploy to Azure

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

env:
  AZURE_RESOURCE_GROUP: forex-cms-prod
  ACR_NAME: forexcmsregistry

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Login to Azure
      uses: azure/login@v1
      with:
        creds: ${{ secrets.AZURE_CREDENTIALS }}
    
    - name: Login to ACR
      run: az acr login --name ${{ env.ACR_NAME }}
    
    - name: Build and push auth-service
      run: |
        docker build -t ${{ env.ACR_NAME }}.azurecr.io/forex-cms/auth-service:${{ github.sha }} backend/auth-service/
        docker push ${{ env.ACR_NAME }}.azurecr.io/forex-cms/auth-service:${{ github.sha }}
    
    - name: Deploy to Container Apps
      run: |
        az containerapp update \
          --name auth-service \
          --resource-group ${{ env.AZURE_RESOURCE_GROUP }} \
          --image ${{ env.ACR_NAME }}.azurecr.io/forex-cms/auth-service:${{ github.sha }}
```

## 📊 Monitoring and Logging

### Setup Application Insights
```bash
# Create Application Insights
az monitor app-insights component create \
  --app forex-cms-insights \
  --location "East US" \
  --resource-group forex-cms-prod \
  --application-type web

# Get instrumentation key
INSTRUMENTATION_KEY=$(az monitor app-insights component show \
  --app forex-cms-insights \
  --resource-group forex-cms-prod \
  --query instrumentationKey -o tsv)
```

### Add monitoring to your services
Add to your environment variables:
```bash
APPINSIGHTS_INSTRUMENTATIONKEY=$INSTRUMENTATION_KEY
```

## 🌐 Domain and SSL

### Setup Custom Domain
```bash
# Create DNS zone (if you have a domain)
az network dns zone create \
  --resource-group forex-cms-prod \
  --name yourdomain.com

# Add CNAME record pointing to your container app
az network dns record-set cname set-record \
  --resource-group forex-cms-prod \
  --zone-name yourdomain.com \
  --record-set-name api \
  --cname auth-service.your-container-app-domain.azurecontainerapps.io
```

## 💰 Cost Optimization

### Recommended Pricing Tiers for Start
- **Database**: Basic tier (can upgrade later)
- **Redis**: Basic C0 (1GB)
- **Container Apps**: Pay-per-use
- **Key Vault**: Standard tier
- **Storage**: Standard LRS

**Estimated Monthly Cost**: $50-150 USD depending on usage

### Scaling Strategy
1. **Start Small**: Basic tiers for all services
2. **Monitor**: Use Application Insights to track performance
3. **Scale Up**: Upgrade database and Redis as needed
4. **Auto-scale**: Configure container apps to scale based on CPU/memory

## 🔒 Security Best Practices

### Network Security
```bash
# Create virtual network for isolation
az network vnet create \
  --resource-group forex-cms-prod \
  --name forex-cms-vnet \
  --address-prefix 10.0.0.0/16 \
  --subnet-name default \
  --subnet-prefix 10.0.1.0/24
```

### Enable Azure Defender
```bash
# Enable Azure Security Center
az security contact create \
  --email your-email@domain.com \
  --phone "+1234567890" \
  --alert-notifications true \
  --alerts-admins true
```

## 🚀 Quick Start Deployment Script

I'll create an automated deployment script for you:

```bash
#!/bin/bash
# Quick Azure deployment script

# Set variables
RESOURCE_GROUP="forex-cms-prod"
LOCATION="East US"
DB_PASSWORD="YourSecurePassword123!"
JWT_SECRET="your-very-long-jwt-secret-at-least-32-characters-here"

# Create everything
echo "🚀 Starting Azure deployment..."

# Create resource group
az group create --name $RESOURCE_GROUP --location "$LOCATION"

# Create database
az postgres flexible-server create \
  --resource-group $RESOURCE_GROUP \
  --name forex-cms-db-server \
  --admin-password "$DB_PASSWORD" \
  --sku-name Standard_B1ms

# Create Container Apps environment
az containerapp env create \
  --name forex-cms-env \
  --resource-group $RESOURCE_GROUP \
  --location "$LOCATION"

echo "✅ Basic infrastructure created!"
echo "🔗 Next: Build and push your Docker images"
echo "📖 Follow the detailed guide above for complete setup"
```

## 📋 Deployment Checklist

### Pre-deployment
- [ ] Azure CLI installed and authenticated
- [ ] Docker images built and tested locally
- [ ] Environment variables configured
- [ ] Database schema ready
- [ ] Domain name purchased (optional)

### Deployment
- [ ] Resource group created
- [ ] Database server created and configured
- [ ] Redis cache created
- [ ] Key Vault created with secrets
- [ ] Container registry created
- [ ] Docker images pushed to registry
- [ ] Database schema deployed
- [ ] Container apps deployed
- [ ] Custom domain configured (optional)

### Post-deployment
- [ ] Health checks passing
- [ ] SSL certificates configured
- [ ] Monitoring setup
- [ ] Backup strategy implemented
- [ ] CI/CD pipeline configured
- [ ] Load testing completed

## 🎯 Next Steps

1. **Start with Container Apps**: Most flexible and cost-effective
2. **Setup monitoring**: Critical for production
3. **Configure CI/CD**: Automate deployments
4. **Implement backup strategy**: Database and file backups
5. **Performance testing**: Load test your application
6. **Security audit**: Run security scans

Your Forex CMS is production-ready and this guide will help you deploy it successfully to Azure! 🚀