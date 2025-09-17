#!/bin/bash

# Azure Deployment Automation Script for Forex CMS
# This script automates the complete Azure deployment process

set -e  # Exit on any error

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration variables
RESOURCE_GROUP="forex-cms-prod"
LOCATION="East US"
DB_SERVER_NAME="forex-cms-db-server"
REDIS_NAME="forex-cms-redis"
KEYVAULT_NAME="forex-cms-keyvault"
ACR_NAME="forexcmsregistry"
CONTAINER_ENV_NAME="forex-cms-env"

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Function to check if Azure CLI is installed
check_prerequisites() {
    print_info "Checking prerequisites..."
    
    if ! command -v az &> /dev/null; then
        print_error "Azure CLI is not installed. Please install it first."
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install it first."
        exit 1
    fi
    
    # Check if logged in to Azure
    if ! az account show &> /dev/null; then
        print_warning "Not logged in to Azure. Please run 'az login' first."
        read -p "Would you like to login now? (y/n): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            az login
        else
            exit 1
        fi
    fi
    
    print_status "Prerequisites check passed"
}

# Function to get user input for secrets
get_secrets() {
    print_info "Please provide the following secrets for production deployment:"
    
    echo -n "Database admin password (minimum 8 characters): "
    read -s DB_PASSWORD
    echo
    
    echo -n "JWT secret (minimum 32 characters): "
    read -s JWT_SECRET
    echo
    
    echo -n "SMTP password: "
    read -s SMTP_PASSWORD
    echo
    
    echo -n "SMTP host (e.g., smtp.gmail.com): "
    read SMTP_HOST
    
    echo -n "SMTP username/email: "
    read SMTP_USER
    
    echo -n "Your domain for CORS (e.g., https://yourdomain.com): "
    read CORS_ORIGIN
    
    # Validate inputs
    if [ ${#DB_PASSWORD} -lt 8 ]; then
        print_error "Database password must be at least 8 characters"
        exit 1
    fi
    
    if [ ${#JWT_SECRET} -lt 32 ]; then
        print_error "JWT secret must be at least 32 characters"
        exit 1
    fi
    
    print_status "Secrets collected successfully"
}

# Function to create Azure resources
create_azure_resources() {
    print_info "Creating Azure resources..."
    
    # Create resource group
    print_info "Creating resource group: $RESOURCE_GROUP"
    az group create \
        --name $RESOURCE_GROUP \
        --location "$LOCATION" \
        --output table
    
    # Create PostgreSQL server
    print_info "Creating PostgreSQL server (this may take a few minutes)..."
    az postgres flexible-server create \
        --resource-group $RESOURCE_GROUP \
        --name $DB_SERVER_NAME \
        --location "$LOCATION" \
        --admin-user forexadmin \
        --admin-password "$DB_PASSWORD" \
        --sku-name Standard_B1ms \
        --tier Burstable \
        --storage-size 32 \
        --version 15 \
        --output table
    
    # Create database
    print_info "Creating database..."
    az postgres flexible-server db create \
        --resource-group $RESOURCE_GROUP \
        --server-name $DB_SERVER_NAME \
        --database-name forexcms_db \
        --output table
    
    # Configure firewall
    print_info "Configuring database firewall..."
    az postgres flexible-server firewall-rule create \
        --resource-group $RESOURCE_GROUP \
        --name $DB_SERVER_NAME \
        --rule-name AllowAzureServices \
        --start-ip-address 0.0.0.0 \
        --end-ip-address 0.0.0.0 \
        --output table
    
    # Create Redis cache
    print_info "Creating Redis cache..."
    az redis create \
        --resource-group $RESOURCE_GROUP \
        --name $REDIS_NAME \
        --location "$LOCATION" \
        --sku Basic \
        --vm-size c0 \
        --output table
    
    # Create Key Vault
    print_info "Creating Key Vault..."
    az keyvault create \
        --resource-group $RESOURCE_GROUP \
        --name $KEYVAULT_NAME \
        --location "$LOCATION" \
        --output table
    
    # Create Container Registry
    print_info "Creating Container Registry..."
    az acr create \
        --resource-group $RESOURCE_GROUP \
        --name $ACR_NAME \
        --sku Basic \
        --admin-enabled true \
        --output table
    
    # Create Container Apps environment
    print_info "Creating Container Apps environment..."
    az extension add --name containerapp --upgrade --yes
    az containerapp env create \
        --name $CONTAINER_ENV_NAME \
        --resource-group $RESOURCE_GROUP \
        --location "$LOCATION" \
        --output table
    
    print_status "Azure resources created successfully"
}

# Function to store secrets in Key Vault
store_secrets() {
    print_info "Storing secrets in Key Vault..."
    
    az keyvault secret set \
        --vault-name $KEYVAULT_NAME \
        --name db-password \
        --value "$DB_PASSWORD" \
        --output none
    
    az keyvault secret set \
        --vault-name $KEYVAULT_NAME \
        --name jwt-secret \
        --value "$JWT_SECRET" \
        --output none
    
    az keyvault secret set \
        --vault-name $KEYVAULT_NAME \
        --name smtp-password \
        --value "$SMTP_PASSWORD" \
        --output none
    
    az keyvault secret set \
        --vault-name $KEYVAULT_NAME \
        --name smtp-host \
        --value "$SMTP_HOST" \
        --output none
    
    az keyvault secret set \
        --vault-name $KEYVAULT_NAME \
        --name smtp-user \
        --value "$SMTP_USER" \
        --output none
    
    az keyvault secret set \
        --vault-name $KEYVAULT_NAME \
        --name cors-origin \
        --value "$CORS_ORIGIN" \
        --output none
    
    print_status "Secrets stored in Key Vault"
}

# Function to build and push Docker images
build_and_push_images() {
    print_info "Building and pushing Docker images..."
    
    # Get ACR login server
    ACR_LOGIN_SERVER=$(az acr show \
        --resource-group $RESOURCE_GROUP \
        --name $ACR_NAME \
        --query loginServer -o tsv)
    
    # Login to ACR
    az acr login --name $ACR_NAME
    
    # Define services
    SERVICES=("auth-service" "transaction-service" "exchange-rate-service" "reconciliation-service" "report-service" "alert-service" "chatbot-service")
    
    for service in "${SERVICES[@]}"; do
        print_info "Building $service..."
        
        # Build image
        docker build -t $ACR_LOGIN_SERVER/forex-cms/$service:latest backend/$service/
        
        # Push image
        print_info "Pushing $service to registry..."
        docker push $ACR_LOGIN_SERVER/forex-cms/$service:latest
        
        print_status "$service image pushed successfully"
    done
    
    # Build frontend
    print_info "Building frontend..."
    docker build -t $ACR_LOGIN_SERVER/forex-cms/frontend:latest frontend/
    docker push $ACR_LOGIN_SERVER/forex-cms/frontend:latest
    print_status "Frontend image pushed successfully"
}

# Function to deploy database schema
deploy_database_schema() {
    print_info "Deploying database schema..."
    
    # Get database connection details
    DB_HOST=$(az postgres flexible-server show \
        --resource-group $RESOURCE_GROUP \
        --name $DB_SERVER_NAME \
        --query fullyQualifiedDomainName -o tsv)
    
    # Create connection string
    CONNECTION_STRING="host=$DB_HOST port=5432 dbname=forexcms_db user=forexadmin password=$DB_PASSWORD sslmode=require"
    
    # Deploy schema (requires psql to be installed)
    if command -v psql &> /dev/null; then
        print_info "Deploying main schema..."
        psql "$CONNECTION_STRING" -f database/schema.sql
        
        print_info "Deploying production optimizations..."
        psql "$CONNECTION_STRING" -f database/production-optimization.sql
        
        print_status "Database schema deployed successfully"
    else
        print_warning "psql not found. Please install PostgreSQL client and run schema manually:"
        echo "Connection string: $CONNECTION_STRING"
        echo "Files to run: database/schema.sql, database/production-optimization.sql"
    fi
}

# Function to deploy container apps
deploy_container_apps() {
    print_info "Deploying container applications..."
    
    # Get ACR credentials
    ACR_LOGIN_SERVER=$(az acr show --resource-group $RESOURCE_GROUP --name $ACR_NAME --query loginServer -o tsv)
    ACR_USERNAME=$(az acr credential show --name $ACR_NAME --query username -o tsv)
    ACR_PASSWORD=$(az acr credential show --name $ACR_NAME --query passwords[0].value -o tsv)
    
    # Get database host
    DB_HOST=$(az postgres flexible-server show \
        --resource-group $RESOURCE_GROUP \
        --name $DB_SERVER_NAME \
        --query fullyQualifiedDomainName -o tsv)
    
    # Deploy Auth Service
    print_info "Deploying Auth Service..."
    az containerapp create \
        --name auth-service \
        --resource-group $RESOURCE_GROUP \
        --environment $CONTAINER_ENV_NAME \
        --image $ACR_LOGIN_SERVER/forex-cms/auth-service:latest \
        --registry-server $ACR_LOGIN_SERVER \
        --registry-username $ACR_USERNAME \
        --registry-password $ACR_PASSWORD \
        --target-port 3001 \
        --ingress external \
        --min-replicas 1 \
        --max-replicas 3 \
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
            db-password=keyvault-reference:https://$KEYVAULT_NAME.vault.azure.net/secrets/db-password \
            jwt-secret=keyvault-reference:https://$KEYVAULT_NAME.vault.azure.net/secrets/jwt-secret \
            smtp-password=keyvault-reference:https://$KEYVAULT_NAME.vault.azure.net/secrets/smtp-password \
        --output table
    
    # Get auth service URL
    AUTH_SERVICE_URL=$(az containerapp show \
        --name auth-service \
        --resource-group $RESOURCE_GROUP \
        --query properties.configuration.ingress.fqdn -o tsv)
    
    print_status "Auth Service deployed at: https://$AUTH_SERVICE_URL"
    
    # Deploy other services (simplified - you can expand this)
    SERVICES=("transaction-service" "exchange-rate-service" "reconciliation-service" "report-service" "alert-service" "chatbot-service")
    PORTS=(3002 3003 3004 3007 3005 3006)
    
    for i in "${!SERVICES[@]}"; do
        service="${SERVICES[$i]}"
        port="${PORTS[$i]}"
        
        print_info "Deploying $service..."
        az containerapp create \
            --name $service \
            --resource-group $RESOURCE_GROUP \
            --environment $CONTAINER_ENV_NAME \
            --image $ACR_LOGIN_SERVER/forex-cms/$service:latest \
            --registry-server $ACR_LOGIN_SERVER \
            --registry-username $ACR_USERNAME \
            --registry-password $ACR_PASSWORD \
            --target-port $port \
            --ingress external \
            --min-replicas 1 \
            --max-replicas 2 \
            --cpu 0.5 \
            --memory 1Gi \
            --env-vars \
                NODE_ENV=production \
                PORT=$port \
                DB_HOST=$DB_HOST \
                DB_PORT=5432 \
                DB_NAME=forexcms_db \
                DB_USER=forexadmin \
            --secrets \
                db-password=keyvault-reference:https://$KEYVAULT_NAME.vault.azure.net/secrets/db-password \
                jwt-secret=keyvault-reference:https://$KEYVAULT_NAME.vault.azure.net/secrets/jwt-secret \
            --output table
        
        print_status "$service deployed successfully"
    done
}

# Function to run health checks
run_health_checks() {
    print_info "Running health checks..."
    
    # Wait for services to start
    sleep 30
    
    # Get service URLs and test health endpoints
    SERVICES=("auth-service" "transaction-service" "exchange-rate-service" "reconciliation-service" "report-service" "alert-service" "chatbot-service")
    
    for service in "${SERVICES[@]}"; do
        SERVICE_URL=$(az containerapp show \
            --name $service \
            --resource-group $RESOURCE_GROUP \
            --query properties.configuration.ingress.fqdn -o tsv 2>/dev/null || echo "")
        
        if [ -n "$SERVICE_URL" ]; then
            if curl -f -s "https://$SERVICE_URL/health" > /dev/null; then
                print_status "$service health check passed"
            else
                print_warning "$service health check failed"
            fi
        else
            print_warning "Could not get URL for $service"
        fi
    done
}

# Function to display deployment summary
show_deployment_summary() {
    print_info "Deployment Summary"
    echo "===================="
    
    # Get service URLs
    AUTH_URL=$(az containerapp show --name auth-service --resource-group $RESOURCE_GROUP --query properties.configuration.ingress.fqdn -o tsv 2>/dev/null || echo "Not available")
    
    echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
    echo ""
    echo "🌐 Service URLs:"
    echo "   Auth Service: https://$AUTH_URL"
    echo ""
    echo "🗄️ Database:"
    echo "   Server: $DB_SERVER_NAME.postgres.database.azure.com"
    echo "   Database: forexcms_db"
    echo ""
    echo "🔐 Secrets stored in Key Vault: $KEYVAULT_NAME"
    echo ""
    echo "📊 Next steps:"
    echo "   1. Test your API endpoints"
    echo "   2. Configure your frontend to use the API URLs"
    echo "   3. Set up custom domain (optional)"
    echo "   4. Configure monitoring and alerts"
    echo ""
    echo "💡 Useful commands:"
    echo "   View logs: az containerapp logs show --name auth-service --resource-group $RESOURCE_GROUP"
    echo "   Scale app: az containerapp update --name auth-service --resource-group $RESOURCE_GROUP --min-replicas 2"
    echo "   Delete all: az group delete --name $RESOURCE_GROUP"
}

# Main deployment function
main() {
    echo -e "${BLUE}🚀 Forex CMS Azure Deployment Automation${NC}"
    echo "=========================================="
    echo ""
    
    check_prerequisites
    get_secrets
    create_azure_resources
    store_secrets
    build_and_push_images
    deploy_database_schema
    deploy_container_apps
    run_health_checks
    show_deployment_summary
    
    echo ""
    echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
}

# Run main function
main "$@"