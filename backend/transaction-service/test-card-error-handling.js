#!/usr/bin/env node

require('dotenv').config();
const axios = require('axios');

async function testCardCreationErrorHandling() {
  console.log('🧪 Testing Card Creation Error Handling\n');
  
  const baseURL = 'http://localhost:3004'; // Transaction service port
  
  // Test cases with different error scenarios
  const testCases = [
    {
      name: 'Valid Card (Today\'s Date)',
      data: {
        cardNumber: '1234567890123456',
        cardType: 'FOREX',
        bankName: 'Test Bank',
        expiryDate: '2025-09-16', // Today's date (should now work)
        dailyLimit: 5000,
        monthlyLimit: 50000
      },
      expectedStatus: 201,
      description: 'Should work with today\'s expiry date'
    },
    {
      name: 'Valid Card (Future Date)',
      data: {
        cardNumber: '1234567890123457',
        cardType: 'FOREX',
        bankName: 'Test Bank',
        expiryDate: '2026-12-31', // Future date
        dailyLimit: 5000,
        monthlyLimit: 50000
      },
      expectedStatus: 201,
      description: 'Should work with future expiry date'
    },
    {
      name: 'Past Expiry Date',
      data: {
        cardNumber: '1234567890123458',
        cardType: 'FOREX',
        bankName: 'Test Bank',
        expiryDate: '2025-09-15', // Yesterday
        dailyLimit: 5000,
        monthlyLimit: 50000
      },
      expectedStatus: 400,
      description: 'Should show proper error for past date'
    },
    {
      name: 'Duplicate Card Number',
      data: {
        cardNumber: '1234567890123456', // Same as first test
        cardType: 'FOREX',
        bankName: 'Test Bank',
        expiryDate: '2026-12-31',
        dailyLimit: 5000,
        monthlyLimit: 50000
      },
      expectedStatus: 409,
      description: 'Should show proper error for duplicate card'
    },
    {
      name: 'Missing Required Fields',
      data: {
        cardNumber: '1234567890123459',
        // Missing cardType, bankName, expiryDate
        dailyLimit: 5000,
        monthlyLimit: 50000
      },
      expectedStatus: 400,
      description: 'Should show proper error for missing fields'
    }
  ];

  // You'll need to get a valid JWT token for testing
  // For now, let's just test if the service is running
  try {
    const healthCheck = await axios.get(`${baseURL}/health`);
    console.log('✅ Transaction service is running');
    console.log(`   Status: ${healthCheck.data.status}`);
    console.log(`   Service: ${healthCheck.data.service}\n`);
  } catch (error) {
    console.log('❌ Transaction service is not accessible');
    console.log('   Make sure the transaction service is running on port 3004\n');
    return;
  }

  console.log('📝 Test scenarios prepared:');
  testCases.forEach((testCase, index) => {
    console.log(`${index + 1}. ${testCase.name}`);
    console.log(`   Expected: ${testCase.expectedStatus} - ${testCase.description}`);
  });

  console.log('\n🔧 To run these tests with authentication:');
  console.log('1. Get a valid JWT token by logging in');
  console.log('2. Update this script with the token');
  console.log('3. Run the tests against the card creation endpoint');
  
  console.log('\n📋 Manual Testing Instructions:');
  console.log('1. Open the frontend application');
  console.log('2. Navigate to the card creation form');
  console.log('3. Try creating a card with today\'s date (2025-09-16) - should work now');
  console.log('4. Try creating a card with yesterday\'s date (2025-09-15) - should show clear error message');
  console.log('5. Verify error messages are user-friendly and specific');

  console.log('\n✅ Error handling improvements applied:');
  console.log('• Past expiry date: "Card expiry date must be in the future..."');
  console.log('• Duplicate card: "This card number already exists..."');
  console.log('• Missing fields: "Missing required fields: ..."');
  console.log('• Invalid date format: "Invalid date format..."');
  console.log('• Database constraint updated to allow today\'s date');
}

testCardCreationErrorHandling();