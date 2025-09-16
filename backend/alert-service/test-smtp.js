#!/usr/bin/env node

require('dotenv').config();
const nodemailer = require('nodemailer');
const { logger } = require('../shared');

const serviceLogger = logger.createLogger('smtp-test');

async function testSMTPConnection() {
  console.log('🔍 Testing SMTP Configuration...\n');
  
  // Display current configuration (without showing password)
  console.log('Current SMTP Settings:');
  console.log(`  Host: ${process.env.SMTP_HOST || 'smtp.gmail.com'}`);
  console.log(`  Port: ${process.env.SMTP_PORT || 587}`);
  console.log(`  User: ${process.env.SMTP_USER || 'NOT SET'}`);
  console.log(`  Password: ${process.env.SMTP_PASSWORD ? '✓ SET' : '✗ NOT SET'}`);
  console.log(`  Secure: ${process.env.SMTP_SECURE || 'false'}\n`);

  if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    console.error('❌ SMTP_USER or SMTP_PASSWORD not configured!');
    console.log('\n📝 To fix this:');
    console.log('1. Enable 2FA on your Gmail account');
    console.log('2. Generate an app password in Google Account Settings');
    console.log('3. Set SMTP_USER=your_email@gmail.com in .env');
    console.log('4. Set SMTP_PASSWORD=your_16_char_app_password in .env');
    return;
  }

  try {
    // Create transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
      }
    });

    console.log('🔄 Testing SMTP connection...');
    
    // Verify connection
    await transporter.verify();
    console.log('✅ SMTP connection successful!\n');

    // Send test email
    console.log('📧 Sending test email...');
    const testResult = await transporter.sendMail({
      from: process.env.FROM_EMAIL || process.env.SMTP_USER,
      to: process.env.SMTP_USER, // Send to self for testing
      subject: '🧪 Forex-CMS Alert Service Test',
      html: `
        <h2>✅ Alert Service Email Test Successful!</h2>
        <p>This email confirms that your SMTP configuration is working correctly.</p>
        <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
        <p><strong>Service:</strong> Forex-CMS Alert Service</p>
        <hr>
        <p><em>You can now expect to receive card expiry and transaction limit alerts.</em></p>
      `
    });

    console.log(`✅ Test email sent successfully!`);
    console.log(`   Message ID: ${testResult.messageId}`);
    console.log(`   Check your inbox at: ${process.env.SMTP_USER}\n`);

    console.log('🎉 SMTP configuration is working correctly!');
    console.log('   Card expiry and transaction limit alerts should now work.');

  } catch (error) {
    console.error('❌ SMTP test failed:', error.message);
    
    if (error.code === 'EAUTH') {
      console.log('\n🔧 Authentication Error - Possible fixes:');
      console.log('1. Verify 2FA is enabled on your Gmail account');
      console.log('2. Generate a new app password:');
      console.log('   - Go to Google Account Settings > Security');
      console.log('   - Click "App passwords" under 2-Step Verification');
      console.log('   - Select "Mail" and "Other (custom name)"');
      console.log('   - Enter "Forex CMS Alert Service"');
      console.log('   - Copy the 16-character password');
      console.log('3. Update your .env file with the new app password');
      console.log('4. Restart the alert service');
    } else if (error.code === 'ECONNECTION') {
      console.log('\n🔧 Connection Error - Possible fixes:');
      console.log('1. Check your internet connection');
      console.log('2. Verify SMTP_HOST and SMTP_PORT settings');
      console.log('3. Check if your firewall is blocking port 587');
    }
  }
}

// Run the test
testSMTPConnection()
  .then(() => {
    console.log('\n🏁 SMTP test completed.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Unexpected error:', error);
    process.exit(1);
  });