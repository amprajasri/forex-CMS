# 🚀 Quick Azure Deployment Guide

## One-Click Deployment

Your Forex CMS is ready to deploy to Azure! Choose your preferred method:

### Option 1: With Existing Neon Database (Recommended)

**PowerShell (Windows):**
```powershell
# Open PowerShell as Administrator and run:
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.\deploy-to-azure-neon.ps1
```

**Bash (Linux/Mac/WSL):**
```bash
# Make script executable and run:
chmod +x deploy-to-azure-neon.sh
./deploy-to-azure-neon.sh
```

### Option 2: With New Azure PostgreSQL Database

**PowerShell:**
```powershell
.\deploy-to-azure.ps1
```

**Bash:**
```bash
./deploy-to-azure.sh
```

### Option 3: Manual Step-by-Step
Follow the detailed guide in `AZURE_DEPLOYMENT.md`

## 📋 Prerequisites (5 minutes)

1. **Install Azure CLI**: https://docs.microsoft.com/en-us/cli/azure/install-azure-cli
2. **Install Docker Desktop**: https://docs.docker.com/desktop/
3. **Login to Azure**: `az login`

## 🔧 What You'll Need

The script will ask for these details:

**For Neon Database Deployment:**
- **Neon Connection String**: Your existing Neon PostgreSQL connection string
- **JWT Secret**: Random string (32+ characters) 
- **SMTP Details**: Email service credentials for notifications
- **Domain**: Your website domain for CORS settings

**For New Azure Database Deployment:**
- **Database Password**: Secure password (8+ characters)
- **JWT Secret**: Random string (32+ characters) 
- **SMTP Details**: Email service credentials for notifications
- **Domain**: Your website domain for CORS settings

## 💰 Expected Azure Costs

**With Neon Database**: ~$30-60/month
- Redis Cache (Basic)
- Container Apps (Pay-per-use)
- Key Vault (Standard)
- *No Azure PostgreSQL costs!*

**With Azure Database**: ~$50-100/month
- PostgreSQL Flexible Server (Basic)
- Redis Cache (Basic)
- Container Apps (Pay-per-use)
- Key Vault (Standard)

## 🎯 Deployment Process

The automated script will:
1. ✅ Create Azure resource group
2. ✅ Set up PostgreSQL database
3. ✅ Create Redis cache
4. ✅ Configure Key Vault for secrets
5. ✅ Build and push Docker images
6. ✅ Deploy all microservices
7. ✅ Run health checks
8. ✅ Provide service URLs

**Total Time**: 15-30 minutes

## 🌐 After Deployment

You'll get URLs like:
- **Auth API**: `https://auth-service-xxx.azurecontainerapps.io`
- **Transaction API**: `https://transaction-service-xxx.azurecontainerapps.io`
- **Report API**: `https://report-service-xxx.azurecontainerapps.io`

## 🔍 Testing Your Deployment

```bash
# Test auth service health
curl https://your-auth-service-url.azurecontainerapps.io/health

# Test API endpoint
curl -X POST https://your-auth-service-url.azurecontainerapps.io/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}'
```

## 🛠️ Useful Azure Commands

```bash
# View all resources
az resource list --resource-group forex-cms-prod --output table

# Check service logs
az containerapp logs show --name auth-service --resource-group forex-cms-prod

# Scale a service
az containerapp update --name auth-service --resource-group forex-cms-prod --min-replicas 2

# Delete everything (be careful!)
az group delete --name forex-cms-prod
```

## 🆘 Troubleshooting

### Common Issues:
1. **Docker not running**: Start Docker Desktop
2. **Azure login expired**: Run `az login` again  
3. **Build fails**: Check Docker daemon and try again
4. **Database connection fails**: Check firewall rules

### Get Help:
- **Azure CLI docs**: https://docs.microsoft.com/en-us/cli/azure/
- **Container Apps docs**: https://docs.microsoft.com/en-us/azure/container-apps/
- **PostgreSQL docs**: https://docs.microsoft.com/en-us/azure/postgresql/

## 🎉 Success!

Once deployed, your Forex CMS will be:
- ✅ **Production-ready** with security, monitoring, and error handling
- ✅ **Scalable** with auto-scaling container apps
- ✅ **Secure** with Azure Key Vault and security middleware
- ✅ **Monitored** with health checks and logging
- ✅ **Cost-effective** with pay-per-use pricing

Your microservices architecture is now running in the cloud! 🚀

## 📞 Need Help?

If you encounter any issues:
1. Check the detailed `AZURE_DEPLOYMENT.md` guide
2. Review the script output for error messages
3. Use Azure portal to check resource status
4. Test individual services using the health endpoints

Happy deploying! 🎊