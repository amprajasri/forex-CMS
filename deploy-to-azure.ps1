# Azure Deployment Automation Script for Forex CMS (PowerShell)
# This script automates the complete Azure deployment process

param(
    [string]$ResourceGroup = "forex-cms-prod",
    [string]$Location = "East US",
    [switch]$SkipBuild,
    [switch]$Help
)

# Configuration variables
$DB_SERVER_NAME = "forex-cms-db-server"
$REDIS_NAME = "forex-cms-redis"
$KEYVAULT_NAME = "forex-cms-keyvault"
$ACR_NAME = "forexcmsregistry"
$CONTAINER_ENV_NAME = "forex-cms-env"

function Write-ColorOutput {
    param(
        [string]$Message,
        [string]$Color = "White"
    )
    $originalColor = $Host.UI.RawUI.ForegroundColor
    $Host.UI.RawUI.ForegroundColor = $Color
    Write-Output $Message
    $Host.UI.RawUI.ForegroundColor = $originalColor
}

function Write-Status { Write-ColorOutput "✅ $args" "Green" }
function Write-Info { Write-ColorOutput "ℹ️  $args" "Cyan" }
function Write-Warning { Write-ColorOutput "⚠️  $args" "Yellow" }
function Write-Error { Write-ColorOutput "❌ $args" "Red" }

function Show-Help {
    Write-Output @"
Azure Deployment Script for Forex CMS

USAGE:
    .\deploy-to-azure.ps1 [OPTIONS]

OPTIONS:
    -ResourceGroup <name>    Resource group name (default: forex-cms-prod)
    -Location <location>     Azure region (default: East US)
    -SkipBuild              Skip Docker build and push steps
    -Help                   Show this help message

EXAMPLES:
    .\deploy-to-azure.ps1
    .\deploy-to-azure.ps1 -ResourceGroup "my-forex-cms" -Location "West US 2"
    .\deploy-to-azure.ps1 -SkipBuild

PREREQUISITES:
    - Azure CLI installed and logged in
    - Docker Desktop installed and running
    - PowerShell 5.1 or higher
"@
}

function Test-Prerequisites {
    Write-Info "Checking prerequisites..."
    
    # Check Azure CLI
    try {
        $azVersion = az version --output json | ConvertFrom-Json
        Write-Status "Azure CLI version $($azVersion.'azure-cli') found"
    }
    catch {
        Write-Error "Azure CLI is not installed or not in PATH"
        Write-Info "Install from: https://docs.microsoft.com/en-us/cli/azure/install-azure-cli"
        exit 1
    }
    
    # Check Docker
    try {
        docker version --format json | Out-Null
        Write-Status "Docker is running"
    }
    catch {
        Write-Error "Docker is not running or not installed"
        Write-Info "Install Docker Desktop from: https://docs.docker.com/desktop/"
        exit 1
    }
    
    # Check Azure login
    try {
        az account show --output json | Out-Null
        Write-Status "Azure CLI is authenticated"
    }
    catch {
        Write-Warning "Not logged in to Azure"
        $login = Read-Host "Would you like to login now? (y/n)"
        if ($login -eq 'y' -or $login -eq 'Y') {
            az login
        }
        else {
            Write-Error "Azure authentication required"
            exit 1
        }
    }
}

function Get-UserSecrets {
    Write-Info "Please provide the following secrets for production deployment:"
    
    # Database password
    do {
        $dbPassword = Read-Host "Database admin password (minimum 8 characters)" -AsSecureString
        $dbPasswordPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($dbPassword))
    } while ($dbPasswordPlain.Length -lt 8)
    
    # JWT secret
    do {
        $jwtSecret = Read-Host "JWT secret (minimum 32 characters)" -AsSecureString
        $jwtSecretPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($jwtSecret))
    } while ($jwtSecretPlain.Length -lt 32)
    
    # SMTP details
    $smtpPassword = Read-Host "SMTP password" -AsSecureString
    $smtpPasswordPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($smtpPassword))
    
    $smtpHost = Read-Host "SMTP host (e.g., smtp.gmail.com)"
    $smtpUser = Read-Host "SMTP username/email"
    $corsOrigin = Read-Host "Your domain for CORS (e.g., https://yourdomain.com)"
    
    Write-Status "Secrets collected successfully"
    
    return @{
        DbPassword = $dbPasswordPlain
        JwtSecret = $jwtSecretPlain
        SmtpPassword = $smtpPasswordPlain
        SmtpHost = $smtpHost
        SmtpUser = $smtpUser
        CorsOrigin = $corsOrigin
    }
}

function New-AzureResources {
    param($secrets)
    
    Write-Info "Creating Azure resources..."
    
    # Create resource group
    Write-Info "Creating resource group: $ResourceGroup"
    az group create --name $ResourceGroup --location $Location --output table
    
    # Create PostgreSQL server
    Write-Info "Creating PostgreSQL server (this may take a few minutes)..."
    az postgres flexible-server create `
        --resource-group $ResourceGroup `
        --name $DB_SERVER_NAME `
        --location $Location `
        --admin-user forexadmin `
        --admin-password $secrets.DbPassword `
        --sku-name Standard_B1ms `
        --tier Burstable `
        --storage-size 32 `
        --version 15 `
        --output table
    
    # Create database
    Write-Info "Creating database..."
    az postgres flexible-server db create `
        --resource-group $ResourceGroup `
        --server-name $DB_SERVER_NAME `
        --database-name forexcms_db `
        --output table
    
    # Configure firewall
    Write-Info "Configuring database firewall..."
    az postgres flexible-server firewall-rule create `
        --resource-group $ResourceGroup `
        --name $DB_SERVER_NAME `
        --rule-name AllowAzureServices `
        --start-ip-address 0.0.0.0 `
        --end-ip-address 0.0.0.0 `
        --output table
    
    # Create Redis cache
    Write-Info "Creating Redis cache..."
    az redis create `
        --resource-group $ResourceGroup `
        --name $REDIS_NAME `
        --location $Location `
        --sku Basic `
        --vm-size c0 `
        --output table
    
    # Create Key Vault
    Write-Info "Creating Key Vault..."
    az keyvault create `
        --resource-group $ResourceGroup `
        --name $KEYVAULT_NAME `
        --location $Location `
        --output table
    
    # Create Container Registry
    Write-Info "Creating Container Registry..."
    az acr create `
        --resource-group $ResourceGroup `
        --name $ACR_NAME `
        --sku Basic `
        --admin-enabled true `
        --output table
    
    # Create Container Apps environment
    Write-Info "Creating Container Apps environment..."
    az extension add --name containerapp --upgrade --yes
    az containerapp env create `
        --name $CONTAINER_ENV_NAME `
        --resource-group $ResourceGroup `
        --location $Location `
        --output table
    
    Write-Status "Azure resources created successfully"
}

function Set-KeyVaultSecrets {
    param($secrets)
    
    Write-Info "Storing secrets in Key Vault..."
    
    az keyvault secret set --vault-name $KEYVAULT_NAME --name db-password --value $secrets.DbPassword --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name jwt-secret --value $secrets.JwtSecret --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name smtp-password --value $secrets.SmtpPassword --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name smtp-host --value $secrets.SmtpHost --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name smtp-user --value $secrets.SmtpUser --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name cors-origin --value $secrets.CorsOrigin --output none
    
    Write-Status "Secrets stored in Key Vault"
}

function Build-AndPushImages {
    if ($SkipBuild) {
        Write-Info "Skipping Docker build as requested"
        return
    }
    
    Write-Info "Building and pushing Docker images..."
    
    # Get ACR login server
    $acrLoginServer = az acr show --resource-group $ResourceGroup --name $ACR_NAME --query loginServer -o tsv
    
    # Login to ACR
    az acr login --name $ACR_NAME
    
    # Define services
    $services = @("auth-service", "transaction-service", "exchange-rate-service", "reconciliation-service", "report-service", "alert-service", "chatbot-service")
    
    foreach ($service in $services) {
        Write-Info "Building $service..."
        
        # Build image
        docker build -t "$acrLoginServer/forex-cms/$service`:latest" "backend/$service/"
        
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Failed to build $service"
            exit 1
        }
        
        # Push image
        Write-Info "Pushing $service to registry..."
        docker push "$acrLoginServer/forex-cms/$service`:latest"
        
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Failed to push $service"
            exit 1
        }
        
        Write-Status "$service image pushed successfully"
    }
    
    # Build frontend
    Write-Info "Building frontend..."
    docker build -t "$acrLoginServer/forex-cms/frontend:latest" "frontend/"
    docker push "$acrLoginServer/forex-cms/frontend:latest"
    Write-Status "Frontend image pushed successfully"
}

function Deploy-DatabaseSchema {
    param($secrets)
    
    Write-Info "Deploying database schema..."
    
    # Get database connection details
    $dbHost = az postgres flexible-server show --resource-group $ResourceGroup --name $DB_SERVER_NAME --query fullyQualifiedDomainName -o tsv
    
    # Check if psql is available
    try {
        psql --version | Out-Null
        
        # Deploy schema
        $env:PGPASSWORD = $secrets.DbPassword
        psql -h $dbHost -p 5432 -d forexcms_db -U forexadmin -f "database/schema.sql"
        psql -h $dbHost -p 5432 -d forexcms_db -U forexadmin -f "database/production-optimization.sql"
        
        Write-Status "Database schema deployed successfully"
    }
    catch {
        Write-Warning "psql not found. Please install PostgreSQL client and run schema manually:"
        Write-Output "Host: $dbHost"
        Write-Output "Database: forexcms_db"
        Write-Output "Username: forexadmin"
        Write-Output "Files: database/schema.sql, database/production-optimization.sql"
    }
}

function Deploy-ContainerApps {
    Write-Info "Deploying container applications..."
    
    # Get ACR credentials
    $acrLoginServer = az acr show --resource-group $ResourceGroup --name $ACR_NAME --query loginServer -o tsv
    $acrUsername = az acr credential show --name $ACR_NAME --query username -o tsv
    $acrPassword = az acr credential show --name $ACR_NAME --query passwords[0].value -o tsv
    
    # Get database host
    $dbHost = az postgres flexible-server show --resource-group $ResourceGroup --name $DB_SERVER_NAME --query fullyQualifiedDomainName -o tsv
    
    # Deploy Auth Service
    Write-Info "Deploying Auth Service..."
    az containerapp create `
        --name auth-service `
        --resource-group $ResourceGroup `
        --environment $CONTAINER_ENV_NAME `
        --image "$acrLoginServer/forex-cms/auth-service:latest" `
        --registry-server $acrLoginServer `
        --registry-username $acrUsername `
        --registry-password $acrPassword `
        --target-port 3001 `
        --ingress external `
        --min-replicas 1 `
        --max-replicas 3 `
        --cpu 0.5 `
        --memory 1Gi `
        --env-vars NODE_ENV=production PORT=3001 DB_HOST=$dbHost DB_PORT=5432 DB_NAME=forexcms_db DB_USER=forexadmin `
        --output table
    
    Write-Status "Auth Service deployed successfully"
    
    # Deploy other services
    $services = @(
        @{name="transaction-service"; port=3002},
        @{name="exchange-rate-service"; port=3003},
        @{name="reconciliation-service"; port=3004},
        @{name="report-service"; port=3007},
        @{name="alert-service"; port=3005},
        @{name="chatbot-service"; port=3006}
    )
    
    foreach ($service in $services) {
        Write-Info "Deploying $($service.name)..."
        az containerapp create `
            --name $service.name `
            --resource-group $ResourceGroup `
            --environment $CONTAINER_ENV_NAME `
            --image "$acrLoginServer/forex-cms/$($service.name):latest" `
            --registry-server $acrLoginServer `
            --registry-username $acrUsername `
            --registry-password $acrPassword `
            --target-port $service.port `
            --ingress external `
            --min-replicas 1 `
            --max-replicas 2 `
            --cpu 0.5 `
            --memory 1Gi `
            --env-vars NODE_ENV=production PORT=$($service.port) DB_HOST=$dbHost DB_PORT=5432 DB_NAME=forexcms_db DB_USER=forexadmin `
            --output table
        
        Write-Status "$($service.name) deployed successfully"
    }
}

function Test-HealthChecks {
    Write-Info "Running health checks..."
    
    Start-Sleep -Seconds 30
    
    $services = @("auth-service", "transaction-service", "exchange-rate-service", "reconciliation-service", "report-service", "alert-service", "chatbot-service")
    
    foreach ($service in $services) {
        try {
            $serviceUrl = az containerapp show --name $service --resource-group $ResourceGroup --query properties.configuration.ingress.fqdn -o tsv 2>$null
            
            if ($serviceUrl) {
                $response = Invoke-WebRequest -Uri "https://$serviceUrl/health" -TimeoutSec 10 -ErrorAction SilentlyContinue
                if ($response.StatusCode -eq 200) {
                    Write-Status "$service health check passed"
                } else {
                    Write-Warning "$service health check failed"
                }
            } else {
                Write-Warning "Could not get URL for $service"
            }
        }
        catch {
            Write-Warning "$service health check failed: $($_.Exception.Message)"
        }
    }
}

function Show-DeploymentSummary {
    Write-Info "Deployment Summary"
    Write-Output "===================="
    
    try {
        $authUrl = az containerapp show --name auth-service --resource-group $ResourceGroup --query properties.configuration.ingress.fqdn -o tsv 2>$null
    }
    catch {
        $authUrl = "Not available"
    }
    
    Write-Status "Deployment completed successfully!"
    Write-Output ""
    Write-Output "🌐 Service URLs:"
    Write-Output "   Auth Service: https://$authUrl"
    Write-Output ""
    Write-Output "🗄️ Database:"
    Write-Output "   Server: $DB_SERVER_NAME.postgres.database.azure.com"
    Write-Output "   Database: forexcms_db"
    Write-Output ""
    Write-Output "🔐 Secrets stored in Key Vault: $KEYVAULT_NAME"
    Write-Output ""
    Write-Output "📊 Next steps:"
    Write-Output "   1. Test your API endpoints"
    Write-Output "   2. Configure your frontend to use the API URLs"
    Write-Output "   3. Set up custom domain (optional)"
    Write-Output "   4. Configure monitoring and alerts"
    Write-Output ""
    Write-Output "💡 Useful commands:"
    Write-Output "   View logs: az containerapp logs show --name auth-service --resource-group $ResourceGroup"
    Write-Output "   Scale app: az containerapp update --name auth-service --resource-group $ResourceGroup --min-replicas 2"
    Write-Output "   Delete all: az group delete --name $ResourceGroup"
}

# Main function
function Main {
    if ($Help) {
        Show-Help
        return
    }
    
    Write-ColorOutput "🚀 Forex CMS Azure Deployment Automation" "Cyan"
    Write-Output "=========================================="
    Write-Output ""
    
    Test-Prerequisites
    $secrets = Get-UserSecrets
    New-AzureResources -secrets $secrets
    Set-KeyVaultSecrets -secrets $secrets
    Build-AndPushImages
    Deploy-DatabaseSchema -secrets $secrets
    Deploy-ContainerApps
    Test-HealthChecks
    Show-DeploymentSummary
    
    Write-Output ""
    Write-Status "🎉 Deployment completed successfully!"
}

# Run main function
Main