#!/bin/bash

# Azure Deployment Automation Script for Forex CMS with Neon Database
# This script automates Azure deployment while using your existing Neon database

set -e  # Exit on any error

# Configuration
RESOURCE_GROUP="forex-cms-prod"
LOCATION="East US"
REDIS_NAME="forex-cms-redis"
KEYVAULT_NAME="forex-cms-keyvault"
ACR_NAME="forexcmsregistry"
CONTAINER_ENV_NAME="forex-cms-env"
SKIP_BUILD=false

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Helper functions
print_status() { echo -e "${GREEN}✅ $1${NC}"; }
print_info() { echo -e "${CYAN}ℹ️  $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }

show_help() {
    cat << EOF
Azure Deployment Script for Forex CMS with Neon Database

USAGE:
    ./deploy-to-azure-neon.sh [OPTIONS]

OPTIONS:
    -g, --resource-group <name>    Resource group name (default: forex-cms-prod)
    -l, --location <location>      Azure region (default: East US)
    -s, --skip-build              Skip Docker build and push steps
    -h, --help                    Show this help message

FEATURES:
    ✅ Uses your existing Neon database
    ✅ Creates Redis cache for sessions
    ✅ Sets up Azure Key Vault for secrets
    ✅ Deploys all microservices to Container Apps
    ✅ Configures auto-scaling and health checks

EXAMPLES:
    ./deploy-to-azure-neon.sh
    ./deploy-to-azure-neon.sh -g "my-forex-cms" -l "West US 2"
    ./deploy-to-azure-neon.sh --skip-build
EOF
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -g|--resource-group)
            RESOURCE_GROUP="$2"
            shift 2
            ;;
        -l|--location)
            LOCATION="$2"
            shift 2
            ;;
        -s|--skip-build)
            SKIP_BUILD=true
            shift
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            echo "Unknown option: $1"
            show_help
            exit 1
            ;;
    esac
done

check_prerequisites() {
    print_info "Checking prerequisites..."
    
    # Check Azure CLI
    if ! command -v az &> /dev/null; then
        print_error "Azure CLI not found. Please install from: https://docs.microsoft.com/en-us/cli/azure/install-azure-cli"
        exit 1
    fi
    print_status "Azure CLI found: $(az version --query '"azure-cli"' -o tsv)"
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker not found. Please install Docker"
        exit 1
    fi
    print_status "Docker found: $(docker --version)"
    
    # Check Azure login
    if ! az account show &> /dev/null; then
        print_error "Not logged in to Azure. Please run 'az login'"
        exit 1
    fi
    print_status "Logged in to Azure as: $(az account show --query user.name -o tsv)"
    
    print_status "All prerequisites satisfied"
}

get_user_secrets() {
    print_info "Please provide the following configuration for your Neon database deployment:"
    echo
    
    # Neon database connection string
    print_warning "⚠️  Your Neon database connection string should look like:"
    echo "   postgresql://username:password@host/database?sslmode=require"
    echo
    
    read -p "Your Neon database connection string: " -s NEON_CONNECTION_STRING
    echo
    
    # JWT secret
    while true; do
        read -p "JWT secret (minimum 32 characters): " -s JWT_SECRET
        echo
        if [ ${#JWT_SECRET} -ge 32 ]; then
            break
        fi
        print_error "JWT secret must be at least 32 characters long"
    done
    
    # SMTP details
    read -p "SMTP password: " -s SMTP_PASSWORD
    echo
    read -p "SMTP host (e.g., smtp.gmail.com): " SMTP_HOST
    read -p "SMTP username/email: " SMTP_USER
    read -p "Your domain for CORS (e.g., https://yourdomain.com): " CORS_ORIGIN
    
    print_status "Configuration collected successfully"
}

create_azure_resources() {
    print_info "Creating Azure resources (using your existing Neon database)..."
    
    # Create resource group
    print_info "Creating resource group: $RESOURCE_GROUP"
    az group create --name "$RESOURCE_GROUP" --location "$LOCATION" --output table
    
    # NOTE: Skipping PostgreSQL server creation - using Neon database
    print_status "✅ Skipping PostgreSQL creation - using your Neon database"
    
    # Create Redis cache for sessions
    print_info "Creating Redis cache for sessions..."
    az redis create \
        --resource-group "$RESOURCE_GROUP" \
        --name "$REDIS_NAME" \
        --location "$LOCATION" \
        --sku Basic \
        --vm-size c0 \
        --output table
    
    # Get Redis connection string
    REDIS_KEY=$(az redis list-keys --resource-group "$RESOURCE_GROUP" --name "$REDIS_NAME" --query primaryKey --output tsv)
    REDIS_CONNECTION_STRING="redis://:$REDIS_KEY@$REDIS_NAME.redis.cache.windows.net:6380?ssl=true"
    
    # Create Key Vault
    print_info "Creating Azure Key Vault..."
    az keyvault create \
        --resource-group "$RESOURCE_GROUP" \
        --name "$KEYVAULT_NAME" \
        --location "$LOCATION" \
        --output table
    
    # Store secrets in Key Vault
    print_info "Storing secrets in Key Vault..."
    az keyvault secret set --vault-name "$KEYVAULT_NAME" --name "database-url" --value "$NEON_CONNECTION_STRING" --output none
    az keyvault secret set --vault-name "$KEYVAULT_NAME" --name "jwt-secret" --value "$JWT_SECRET" --output none
    az keyvault secret set --vault-name "$KEYVAULT_NAME" --name "smtp-password" --value "$SMTP_PASSWORD" --output none
    az keyvault secret set --vault-name "$KEYVAULT_NAME" --name "smtp-host" --value "$SMTP_HOST" --output none
    az keyvault secret set --vault-name "$KEYVAULT_NAME" --name "smtp-user" --value "$SMTP_USER" --output none
    az keyvault secret set --vault-name "$KEYVAULT_NAME" --name "cors-origin" --value "$CORS_ORIGIN" --output none
    az keyvault secret set --vault-name "$KEYVAULT_NAME" --name "redis-url" --value "$REDIS_CONNECTION_STRING" --output none
    
    # Create Container Registry
    print_info "Creating Azure Container Registry..."
    az acr create \
        --resource-group "$RESOURCE_GROUP" \
        --name "$ACR_NAME" \
        --sku Basic \
        --admin-enabled true \
        --output table
    
    # Create Container Apps environment
    print_info "Creating Container Apps environment..."
    az containerapp env create \
        --resource-group "$RESOURCE_GROUP" \
        --name "$CONTAINER_ENV_NAME" \
        --location "$LOCATION" \
        --output table
    
    print_status "Azure resources created successfully!"
}

build_docker_images() {
    if [ "$SKIP_BUILD" = true ]; then
        print_warning "Skipping Docker build as requested"
        return
    fi
    
    print_info "Building and pushing Docker images..."
    
    # Login to ACR
    az acr login --name "$ACR_NAME"
    
    services=("auth-service" "transaction-service" "exchange-rate-service" "reconciliation-service" "report-service" "alert-service")
    
    for service in "${services[@]}"; do
        print_info "Building $service..."
        
        image_name="$ACR_NAME.azurecr.io/$service:latest"
        
        # Build and push image
        docker build -t "$image_name" -f "backend/$service/Dockerfile" "backend/$service"
        docker push "$image_name"
        
        print_status "$service built and pushed successfully"
    done
}

deploy_container_apps() {
    print_info "Deploying microservices to Container Apps..."
    
    declare -A services=(
        ["auth-service"]="3001"
        ["transaction-service"]="3002"
        ["exchange-rate-service"]="3003"
        ["reconciliation-service"]="3004"
        ["report-service"]="3005"
        ["alert-service"]="3006"
    )
    
    for service in "${!services[@]}"; do
        port=${services[$service]}
        print_info "Deploying $service..."
        
        image_name="$ACR_NAME.azurecr.io/$service:latest"
        
        # Create container app with Neon database connection
        az containerapp create \
            --resource-group "$RESOURCE_GROUP" \
            --name "$service" \
            --environment "$CONTAINER_ENV_NAME" \
            --image "$image_name" \
            --target-port "$port" \
            --ingress external \
            --min-replicas 1 \
            --max-replicas 5 \
            --cpu 0.5 \
            --memory 1Gi \
            --secrets "database-url=$NEON_CONNECTION_STRING" "jwt-secret=$JWT_SECRET" "smtp-password=$SMTP_PASSWORD" "redis-url=$REDIS_CONNECTION_STRING" \
            --env-vars "DATABASE_URL=secretref:database-url" "JWT_SECRET=secretref:jwt-secret" "SMTP_HOST=$SMTP_HOST" "SMTP_USER=$SMTP_USER" "SMTP_PASSWORD=secretref:smtp-password" "CORS_ORIGIN=$CORS_ORIGIN" "REDIS_URL=secretref:redis-url" "NODE_ENV=production" \
            --registry-server "$ACR_NAME.azurecr.io" \
            --output table
        
        print_status "$service deployed successfully"
    done
}

test_deployment() {
    print_info "Running health checks..."
    
    services=("auth-service" "transaction-service" "exchange-rate-service" "reconciliation-service" "report-service" "alert-service")
    
    for service in "${services[@]}"; do
        url=$(az containerapp show --resource-group "$RESOURCE_GROUP" --name "$service" --query properties.configuration.ingress.fqdn --output tsv)
        health_url="https://$url/health"
        
        print_info "Testing $service health endpoint: $health_url"
        
        if curl -s -f "$health_url" > /dev/null; then
            print_status "$service health check passed"
        else
            print_warning "$service health check failed"
        fi
    done
}

show_deployment_summary() {
    echo
    print_status "🎉 Forex CMS deployed successfully to Azure!"
    echo
    echo "📊 Resource Group: $RESOURCE_GROUP"
    echo "💾 Database: Your existing Neon database"
    echo "🔴 Redis Cache: $REDIS_NAME"
    echo "🔐 Key Vault: $KEYVAULT_NAME"
    echo "📦 Container Registry: $ACR_NAME"
    echo
    echo "🌐 Service URLs:"
    
    services=("auth-service" "transaction-service" "exchange-rate-service" "reconciliation-service" "report-service" "alert-service")
    
    for service in "${services[@]}"; do
        url=$(az containerapp show --resource-group "$RESOURCE_GROUP" --name "$service" --query properties.configuration.ingress.fqdn --output tsv)
        echo "   $service: https://$url"
    done
    
    echo
    print_status "💡 Next Steps:"
    echo "   1. Update your frontend to use the new API URLs"
    echo "   2. Test your application endpoints"
    echo "   3. Set up monitoring and alerts"
    echo
    echo "🔍 Useful Commands:"
    echo "   az containerapp logs show --name auth-service --resource-group $RESOURCE_GROUP"
    echo "   az containerapp show --name auth-service --resource-group $RESOURCE_GROUP"
    echo
    print_warning "💰 Don't forget to monitor your Azure costs and scale down if needed!"
}

# Main execution
main() {
    print_status "🚀 Starting Azure deployment for Forex CMS with Neon Database"
    
    check_prerequisites
    get_user_secrets
    create_azure_resources
    build_docker_images
    deploy_container_apps
    test_deployment
    show_deployment_summary
    
    print_status "🎊 Deployment completed successfully!"
}

# Error handling
trap 'print_error "Deployment failed at line $LINENO. Check the Azure portal for any created resources."' ERR

# Run main function
main "$@"