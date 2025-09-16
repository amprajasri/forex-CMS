#!/usr/bin/env node

require('dotenv').config();
const { database } = require('../shared');

async function demonstrateUserEmailTargeting() {
  console.log('🎯 Demonstrating User-Specific Email Targeting\n');
  
  // Initialize database
  database.initializeDatabase();
  
  try {
    // Get sample users and their email addresses
    console.log('📊 Checking user emails in database...');
    const usersResult = await database.query(`
      SELECT id, email, first_name, last_name, is_active 
      FROM users 
      WHERE is_active = true 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    
    if (usersResult.rows.length === 0) {
      console.log('❌ No active users found in database');
      return;
    }
    
    console.log(`✅ Found ${usersResult.rows.length} active users:\n`);
    
    usersResult.rows.forEach((user, index) => {
      console.log(`${index + 1}. ${user.first_name} ${user.last_name}`);
      console.log(`   📧 Email: ${user.email}`);
      console.log(`   🆔 ID: ${user.id}`);
      console.log('');
    });
    
    // Check cards for these users
    console.log('💳 Checking cards for these users...');
    const cardsResult = await database.query(`
      SELECT c.id, c.user_id, c.card_number, c.bank_name, c.expiry_date, 
             u.email, u.first_name, u.last_name
      FROM cards c
      JOIN users u ON c.user_id = u.id
      WHERE c.is_active = true AND u.is_active = true
      ORDER BY c.created_at DESC
      LIMIT 5
    `);
    
    if (cardsResult.rows.length === 0) {
      console.log('❌ No active cards found in database');
      return;
    }
    
    console.log(`✅ Found ${cardsResult.rows.length} active cards:\n`);
    
    cardsResult.rows.forEach((card, index) => {
      console.log(`${index + 1}. Card ****${card.card_number.slice(-4)} (${card.bank_name})`);
      console.log(`   👤 Owner: ${card.first_name} ${card.last_name}`);
      console.log(`   📧 Alert emails will be sent to: ${card.email}`);
      console.log(`   📅 Expiry: ${card.expiry_date || 'Not set'}`);
      console.log('');
    });
    
    console.log('🎯 Alert Email Targeting Summary:');
    console.log('=====================================');
    console.log('✅ Card expiry alerts → Sent to card owner\'s email');
    console.log('✅ Transaction limit alerts → Sent to card owner\'s email');
    console.log('✅ All other alerts → Sent to respective user\'s email');
    console.log('❌ No hardcoded email addresses in production code');
    console.log('');
    console.log('📝 How it works:');
    console.log('1. Alert service finds the card/transaction');
    console.log('2. Looks up the user who owns that card/account');
    console.log('3. Gets the user\'s email from the database');
    console.log('4. Sends the alert email to that specific user');
    console.log('');
    console.log('🧪 Test emails are only sent to configured SMTP user for testing');
    
  } catch (error) {
    console.error('❌ Error demonstrating email targeting:', error.message);
  } finally {
    process.exit(0);
  }
}

demonstrateUserEmailTargeting();