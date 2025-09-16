const axios = require('axios');

// Test if middleware is being called with detailed debugging
async function debugMiddleware() {
  console.log('🔍 Testing if verification middleware is being called...\n');

  // Test with various endpoints that should trigger the middleware
  const testCases = [
    {
      name: 'POST /api/transactions',
      method: 'POST',
      url: 'http://localhost:3002/api/transactions',
      data: {
        cardId: 'test-card-uuid',
        transactionType: 'WITHDRAWAL',
        amount: 52000,
        currencyId: 'test-currency-uuid',
        merchantName: 'Test Merchant',
        description: 'Test transaction'
      }
    },
    {
      name: 'PUT /api/transactions/test-id',
      method: 'PUT', 
      url: 'http://localhost:3002/api/transactions/test-id',
      data: {
        status: 'COMPLETED'
      }
    }
  ];

  for (const testCase of testCases) {
    console.log(`Testing: ${testCase.name}`);
    
    try {
      const response = await axios({
        method: testCase.method,
        url: testCase.url,
        data: testCase.data,
        headers: {
          'Authorization': 'Bearer fake-token-for-testing',
          'Content-Type': 'application/json'
        },
        timeout: 5000,
        validateStatus: () => true // Accept any status code
      });

      console.log(`  Status: ${response.status}`);
      console.log(`  Message: ${response.data?.message || 'No message'}`);
      
      if (response.status === 202) {
        console.log('  ✅ VERIFICATION TRIGGERED! Transaction requires verification');
      } else if (response.status === 401) {
        console.log('  ✅ Auth required (middleware reached)');
      } else if (response.status === 400) {
        console.log('  ✅ Validation error (middleware reached)');
      } else {
        console.log('  ⚠️  Unexpected response');
      }

    } catch (error) {
      console.log(`  Error: ${error.message}`);
    }
    
    console.log(''); // Empty line
  }
}

debugMiddleware();