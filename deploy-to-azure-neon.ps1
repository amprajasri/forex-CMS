# Azure Deployment Automation Script for Forex CMS with Neon Database (PowerShell)
# This script automates Azure deployment while using your existing Neon database

param(
    [string]$ResourceGroup = "forex-cms-prod",
    [string]$Location = "East US",
    [switch]$SkipBuild,
    [switch]$Help
)

# Configuration variables (no PostgreSQL server needed)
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

function Write-Status { Write-ColorOutput "[SUCCESS] $args" "Green" }
function Write-Info { Write-ColorOutput "[INFO] $args" "Cyan" }
function Write-Warning { Write-ColorOutput "[WARNING] $args" "Yellow" }
function Write-Error { Write-ColorOutput "[ERROR] $args" "Red" }

function Show-Help {
    Write-Output @"
Azure Deployment Script for Forex CMS with Neon Database

USAGE:
    .\deploy-to-azure-neon.ps1 [OPTIONS]

OPTIONS:
    -ResourceGroup <name>    Resource group name (default: forex-cms-prod)
    -Location <location>     Azure region (default: East US)
    -SkipBuild              Skip Docker build and push steps
    -Help                   Show this help message

FEATURES:
    * Uses your existing Neon database
    * Creates Redis cache for sessions
    * Sets up Azure Key Vault for secrets
    * Deploys all microservices to Container Apps
    * Configures auto-scaling and health checks

EXAMPLES:
    .\deploy-to-azure-neon.ps1
    .\deploy-to-azure-neon.ps1 -ResourceGroup "my-forex-cms" -Location "West US 2"
    .\deploy-to-azure-neon.ps1 -SkipBuild
"@
}

if ($Help) {
    Show-Help
    exit 0
}

function Test-Prerequisites {
    Write-Info "Checking prerequisites..."
    
    # Check Azure CLI
    try {
        $azVersion = az version --output tsv --query '"azure-cli"' 2>$null
        if (-not $azVersion) { throw }
        Write-Status "Azure CLI found: $azVersion"
    } catch {
        Write-Error "Azure CLI not found. Please install from: https://docs.microsoft.com/en-us/cli/azure/install-azure-cli"
        exit 1
    }
    
    # Check Docker
    try {
        $dockerVersion = docker --version 2>$null
        if (-not $dockerVersion) { throw }
        Write-Status "Docker found: $dockerVersion"
    } catch {
        Write-Error "Docker not found. Please install Docker Desktop"
        exit 1
    }
    
    # Check Azure login
    try {
        $account = az account show --output tsv --query name 2>$null
        if (-not $account) { throw }
        Write-Status "Logged in to Azure as: $account"
    } catch {
        Write-Error "Not logged in to Azure. Please run 'az login'"
        exit 1
    }
    
    Write-Status "All prerequisites satisfied"
}

function Get-UserSecrets {
    Write-Info "Please provide the following configuration for your Neon database deployment:"
    
    # Neon database connection string
    Write-Warning "Your Neon database connection string should look like:"
    Write-Output "   postgresql://username:password@host/database?sslmode=require"
    Write-Output ""
    
    $neonConnectionString = Read-Host "Your Neon database connection string" -AsSecureString
    $neonConnectionStringPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($neonConnectionString))
    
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
    
    Write-Status "Configuration collected successfully"
    
    return @{
        NeonConnectionString = $neonConnectionStringPlain
        JwtSecret = $jwtSecretPlain
        SmtpPassword = $smtpPasswordPlain
        SmtpHost = $smtpHost
        SmtpUser = $smtpUser
        CorsOrigin = $corsOrigin
    }
}

function New-AzureResources {
    param($secrets)
    
    Write-Info "Creating Azure resources (using your existing Neon database)..."
    
    # Create resource group
    Write-Info "Creating resource group: $ResourceGroup"
    az group create --name $ResourceGroup --location $Location --output table
    
    # NOTE: Skipping PostgreSQL server creation - using Neon database
    Write-Status "Skipping PostgreSQL creation - using your Neon database"
    
    # Create Redis cache for sessions
    Write-Info "Creating Redis cache for sessions..."
    az redis create `
        --resource-group $ResourceGroup `
        --name $REDIS_NAME `
        --location $Location `
        --sku Basic `
        --vm-size c0 `
        --output table
    
    # Get Redis connection string
    $redisKey = az redis list-keys --resource-group $ResourceGroup --name $REDIS_NAME --query primaryKey --output tsv
    $redisConnectionString = "redis://:$redisKey@$REDIS_NAME.redis.cache.windows.net:6380?ssl=true"
    
    # Create Key Vault
    Write-Info "Creating Azure Key Vault..."
    az keyvault create `
        --resource-group $ResourceGroup `
        --name $KEYVAULT_NAME `
        --location $Location `
        --output table
    
    # Store secrets in Key Vault
    Write-Info "Storing secrets in Key Vault..."
    az keyvault secret set --vault-name $KEYVAULT_NAME --name "database-url" --value $secrets.NeonConnectionString --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name "jwt-secret" --value $secrets.JwtSecret --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name "smtp-password" --value $secrets.SmtpPassword --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name "smtp-host" --value $secrets.SmtpHost --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name "smtp-user" --value $secrets.SmtpUser --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name "cors-origin" --value $secrets.CorsOrigin --output none
    az keyvault secret set --vault-name $KEYVAULT_NAME --name "redis-url" --value $redisConnectionString --output none
    
    # Create Container Registry
    Write-Info "Creating Azure Container Registry..."
    az acr create `
        --resource-group $ResourceGroup `
        --name $ACR_NAME `
        --sku Basic `
        --admin-enabled true `
        --output table
    
    # Create Container Apps environment
    Write-Info "Creating Container Apps environment..."
    az containerapp env create `
        --resource-group $ResourceGroup `
        --name $CONTAINER_ENV_NAME `
        --location $Location `
        --output table
    
    Write-Status "Azure resources created successfully!"
    
    return @{
        RedisConnectionString = $redisConnectionString
        KeyVaultName = $KEYVAULT_NAME
        RegistryName = $ACR_NAME
        ContainerEnvName = $CONTAINER_ENV_NAME
    }
}

function Build-DockerImages {
    param($registryName)
    
    if ($SkipBuild) {
        Write-Warning "Skipping Docker build as requested"
        return
    }
    
    Write-Info "Building and pushing Docker images..."
    
    # Login to ACR
    az acr login --name $registryName
    
    $services = @(
        "auth-service",
        "transaction-service", 
        "exchange-rate-service",
        "reconciliation-service",
        "report-service",
        "alert-service"
    )
    
    foreach ($service in $services) {
        Write-Info "Building $service..."
        
        $imageName = "$registryName.azurecr.io/$service`:latest"
        
        # Build and push image
        docker build -t $imageName -f "backend/$service/Dockerfile" "backend/$service"
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Failed to build $service"
            exit 1
        }
        
        docker push $imageName
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Failed to push $service"
            exit 1
        }
        
        Write-Status "$service built and pushed successfully"
    }
}

function Deploy-ContainerApps {
    param($resources, $secrets)
    
    Write-Info "Deploying microservices to Container Apps..."
    
    $services = @(
        @{ Name = "auth-service"; Port = 3001 },
        @{ Name = "transaction-service"; Port = 3002 },
        @{ Name = "exchange-rate-service"; Port = 3003 },
        @{ Name = "reconciliation-service"; Port = 3004 },
        @{ Name = "report-service"; Port = 3005 },
        @{ Name = "alert-service"; Port = 3006 }
    )
    
    foreach ($service in $services) {
        Write-Info "Deploying $($service.Name)..."
        
        $imageName = "$($resources.RegistryName).azurecr.io/$($service.Name):latest"
        
        # Create container app with Neon database connection
        az containerapp create `
            --resource-group $ResourceGroup `
            --name $service.Name `
            --environment $resources.ContainerEnvName `
            --image $imageName `
            --target-port $service.Port `
            --ingress external `
            --min-replicas 1 `
            --max-replicas 5 `
            --cpu 0.5 `
            --memory 1Gi `
            --secrets "database-url=$($secrets.NeonConnectionString)" "jwt-secret=$($secrets.JwtSecret)" "smtp-password=$($secrets.SmtpPassword)" "redis-url=$($resources.RedisConnectionString)" `
            --env-vars "DATABASE_URL=secretref:database-url" "JWT_SECRET=secretref:jwt-secret" "SMTP_HOST=$($secrets.SmtpHost)" "SMTP_USER=$($secrets.SmtpUser)" "SMTP_PASSWORD=secretref:smtp-password" "CORS_ORIGIN=$($secrets.CorsOrigin)" "REDIS_URL=secretref:redis-url" "NODE_ENV=production" `
            --registry-server "$($resources.RegistryName).azurecr.io" `
            --output table
        
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Failed to deploy $($service.Name)"
            exit 1
        }
        
        Write-Status "$($service.Name) deployed successfully"
    }
}

function Test-Deployment {
    Write-Info "Running health checks..."
    
    $services = @("auth-service", "transaction-service", "exchange-rate-service", "reconciliation-service", "report-service", "alert-service")
    
    foreach ($service in $services) {
        $url = az containerapp show --resource-group $ResourceGroup --name $service --query properties.configuration.ingress.fqdn --output tsv
        $healthUrl = "https://$url/health"
        
        Write-Info "Testing $service health endpoint: $healthUrl"
        
        try {
            $response = Invoke-WebRequest -Uri $healthUrl -Method GET -TimeoutSec 30
            if ($response.StatusCode -eq 200) {
                Write-Status "$service health check passed"
            } else {
                Write-Warning "$service health check returned status: $($response.StatusCode)"
            }
        } catch {
            Write-Warning "$service health check failed: $($_.Exception.Message)"
        }
    }
}

function Show-DeploymentSummary {
    Write-Info "Deployment Summary"
    Write-Output ""
    Write-Status "🎉 Forex CMS deployed successfully to Azure!"
    Write-Output ""
    Write-Output "📊 Resource Group: $ResourceGroup"
    Write-Output "💾 Database: Your existing Neon database"
    Write-Output "🔴 Redis Cache: $REDIS_NAME"
    Write-Output "🔐 Key Vault: $KEYVAULT_NAME"
    Write-Output "📦 Container Registry: $ACR_NAME"
    Write-Output ""
    Write-Output "🌐 Service URLs:"
    
    $services = @("auth-service", "transaction-service", "exchange-rate-service", "reconciliation-service", "report-service", "alert-service")
    
    foreach ($service in $services) {
        $url = az containerapp show --resource-group $ResourceGroup --name $service --query properties.configuration.ingress.fqdn --output tsv
        Write-Output "   $service`: https://$url"
    }
    
    Write-Output ""
    Write-Status "💡 Next Steps:"
    Write-Output "   1. Update your frontend to use the new API URLs"
    Write-Output "   2. Test your application endpoints"
    Write-Output "   3. Set up monitoring and alerts"
    Write-Output ""
    Write-Output "🔍 Useful Commands:"
    Write-Output "   az containerapp logs show --name auth-service --resource-group $ResourceGroup"
    Write-Output "   az containerapp show --name auth-service --resource-group $ResourceGroup"
    Write-Output ""
    Write-Warning "💰 Don't forget to monitor your Azure costs and scale down if needed!"
}

# Main execution
try {
    Write-Status "🚀 Starting Azure deployment for Forex CMS with Neon Database"
    
    Test-Prerequisites
    $secrets = Get-UserSecrets
    $resources = New-AzureResources -secrets $secrets
    Build-DockerImages -registryName $resources.RegistryName
    Deploy-ContainerApps -resources $resources -secrets $secrets
    Test-Deployment
    Show-DeploymentSummary
    
    Write-Status "🎊 Deployment completed successfully!"
    
} catch {
    Write-Error "Deployment failed: $($_.Exception.Message)"
    Write-Output "Check the Azure portal for more details about any created resources."
    exit 1
}