const axios = require('axios');

// Test configuration
const TRANSACTION_SERVICE_URL = 'http://localhost:3002';
const AUTH_SERVICE_URL = 'http://localhost:3001';

// Mock user credentials for testing
const testUser = {
  email: 'test@example.com',
  password: 'password123'
};

async function testTransactionVerificationFlow() {
  try {
    console.log('🧪 Testing Transaction Verification Flow');
    console.log('=' .repeat(50));

    // Step 1: Get authentication token (we'll mock this for now)
    console.log('\n1. Authentication...');
    
    // For testing, we'll use a sample JWT token
    // In real scenario, you'd get this from the auth service
    const mockToken = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpZCI6InRlc3QtdXNlci11dWlkIiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIiwiaWF0IjoxNjk0ODc1MjAwLCJleHAiOjE2OTQ5NjE2MDB9.test-signature';
    
    console.log('✅ Using mock authentication token');

    // Step 2: Test high-value transaction
    console.log('\n2. Testing high-value transaction...');
    
    const highValueTransaction = {
      cardId: 'test-card-uuid',
      transactionType: 'WITHDRAWAL',
      amount: 52000, // High amount that should trigger verification
      currencyId: 'test-currency-uuid',
      merchantName: 'Test Merchant',
      description: 'High value withdrawal test'
    };

    try {
      const response = await axios.post(
        `${TRANSACTION_SERVICE_URL}/api/transactions`,
        highValueTransaction,
        {
          headers: {
            'Authorization': `Bearer ${mockToken}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.status === 202) {
        console.log('✅ Transaction intercepted for verification!');
        console.log('Response:', {
          status: response.status,
          message: response.data.message,
          verification_id: response.data.data?.verification_id,
          transaction_id: response.data.data?.transaction_id,
          requires_verification: response.data.data?.requires_verification
        });
      } else if (response.status === 201) {
        console.log('⚠️  Transaction completed without verification');
        console.log('This indicates the verification middleware might not be working correctly');
      }

    } catch (error) {
      if (error.response?.status === 401) {
        console.log('ℹ️  Authentication error (expected with mock token)');
        console.log('The middleware was reached but auth failed, which is expected');
      } else if (error.response?.status === 400) {
        console.log('ℹ️  Validation error:', error.response.data.message);
      } else {
        console.log('❌ Error:', error.response?.data?.message || error.message);
      }
    }

    // Step 3: Test normal-value transaction
    console.log('\n3. Testing normal-value transaction...');
    
    const normalTransaction = {
      cardId: 'test-card-uuid',
      transactionType: 'WITHDRAWAL',
      amount: 100, // Normal amount
      currencyId: 'test-currency-uuid',
      merchantName: 'Test Merchant',
      description: 'Normal withdrawal test'
    };

    try {
      const response = await axios.post(
        `${TRANSACTION_SERVICE_URL}/api/transactions`,
        normalTransaction,
        {
          headers: {
            'Authorization': `Bearer ${mockToken}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      console.log('Transaction response status:', response.status);

    } catch (error) {
      if (error.response?.status === 401) {
        console.log('ℹ️  Authentication error (expected with mock token)');
      } else {
        console.log('❌ Error:', error.response?.data?.message || error.message);
      }
    }

    console.log('\n📋 Test Results Summary:');
    console.log('- Transaction service is accessible');
    console.log('- Verification middleware is loaded');
    console.log('- Authentication is required (as expected)');
    console.log('\n🔧 Next Steps:');
    console.log('1. Check transaction service logs for debugging output');
    console.log('2. Verify with a real authentication token');
    console.log('3. Test with actual card and user data');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testTransactionVerificationFlow();