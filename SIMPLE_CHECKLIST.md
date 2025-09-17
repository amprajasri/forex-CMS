# ✅ Simple Deployment Checklist

## Before You Start (5 minutes)

### Download and Install:
- [ ] **Azure CLI**: https://aka.ms/installazurecliwindows
- [ ] **Docker Desktop**: https://www.docker.com/products/docker-desktop/
- [ ] **Restart your computer** after installing

### Login to Azure:
- [ ] Open PowerShell as Administrator (Windows + X)
- [ ] Type: `az login` and press Enter
- [ ] Login in the browser that opens
- [ ] Close browser when done

---

## Get Your Information Ready

### Your Neon Database:
- [ ] Go to: https://console.neon.tech/
- [ ] Copy your connection string (starts with `postgresql://`)

### Create JWT Secret:
- [ ] Go to: https://generate-random.org/string-generator
- [ ] Set length to 32, generate, and copy

### Email Settings (for Gmail):
- [ ] Host: `smtp.gmail.com`
- [ ] Username: Your Gmail address
- [ ] Password: Create App Password in Gmail settings

---

## Deploy to Azure (15 minutes)

### Run the Script:
- [ ] Open PowerShell as Administrator
- [ ] Type: `cd "D:\Source Codes\Forex-CMS"`
- [ ] Type: `.\deploy-to-azure-neon-fixed.ps1`
- [ ] Enter the information when asked
- [ ] Wait 15-20 minutes (don't close PowerShell!)

### Success!
- [ ] Copy the service URLs that appear at the end
- [ ] Test by visiting: `https://your-auth-service-url/health`

---

## Quick Test

Open your browser and go to each of these URLs (replace with your actual URLs):
- [ ] `https://auth-service-xxx.azurecontainerapps.io/health`
- [ ] `https://transaction-service-xxx.azurecontainerapps.io/health`
- [ ] `https://report-service-xxx.azurecontainerapps.io/health`

Each should show: `{"status":"OK"}`

---

## If Something Goes Wrong

**Docker not running?**
- Start Docker Desktop from your desktop

**Azure login failed?**
- Run `az login` again

**Script failed?**
- Make sure Docker Desktop is running
- Try running the script again

**Need help?**
- Take a screenshot of any error
- Check the detailed guide: `BEGINNER_AZURE_GUIDE.md`

---

## 🎉 You're Done!

Your Forex CMS is now running on Azure! 

**Monthly cost**: ~$30-60
**Your URLs**: Save the service URLs for your frontend