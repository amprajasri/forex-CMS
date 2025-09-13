# SMTP Email Configuration Guide

## Gmail Setup for Password Reset and Email Verification

To enable email functionality (password reset, email verification), you need to configure Gmail SMTP settings.

### Step 1: Enable 2-Factor Authentication
1. Go to your Google Account settings
2. Navigate to Security
3. Enable 2-Step Verification

### Step 2: Generate App Password
1. In Google Account settings, go to Security
2. Under "Signing in to Google", click on "App passwords"
3. Select "Mail" and "Other (custom name)"
4. Enter "Forex CMS" as the app name
5. Copy the generated 16-character password

### Step 3: Update Environment Variables
Edit the `.env` file and update these values:

```properties
# Replace with your actual Gmail credentials
SMTP_USER=your_actual_email@gmail.com
SMTP_PASSWORD=your_16_character_app_password
```

### Step 4: Test Configuration
After updating the credentials, restart the auth service and test the forgot password functionality.

### Troubleshooting
- Make sure 2FA is enabled on your Google account
- Use the app password, not your regular Google password
- Check that SMTP_USER and SMTP_PASSWORD are correctly set
- Verify your email address is valid and accessible

### Alternative SMTP Providers
If you prefer not to use Gmail, you can use other providers:

**Outlook/Hotmail:**
```properties
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
```

**Yahoo:**
```properties
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_SECURE=false
```