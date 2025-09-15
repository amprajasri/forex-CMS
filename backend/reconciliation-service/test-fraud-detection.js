const axios = require('axios');
const crypto = require('crypto');

// Test configuration
const BASE_URL = 'http://localhost:3006/api';
const TEST_USER_TOKEN = 'your-test-jwt-token-here'; // Replace with actual JWT token

// Test scenarios
const testScenarios = [
  {
    name: 'Low Risk Transaction',
    description: 'Small amount, regular merchant, normal time',
    data: {
      amount: 25.50,
      currency: 'USD',
      merchantName: 'Starbucks Coffee',
      merchantId: 'STARBUCKS_001',
      type: 'purchase',
      cardNumber: '1234',
      location: {
        country: 'US',
        city: 'New York',
        latitude: 40.7128,
        longitude: -74.0060
      },
      deviceInfo: {
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        platform: 'Windows',
        language: 'en-US'
      },
      userIp: '192.168.1.100'
    },
    expectedRiskLevel: 'LOW'
  },
  {
    name: 'Medium Risk Transaction',
    description: 'Large amount but known merchant',
    data: {
      amount: 500.00,
      currency: 'USD',
      merchantName: 'Amazon.com',
      merchantId: 'AMAZON_001',
      type: 'purchase',
      cardNumber: '1234',
      location: {
        country: 'US',
        city: 'Seattle',
        latitude: 47.6062,
        longitude: -122.3321
      },
      deviceInfo: {
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_6 like Mac OS X)',
        platform: 'iOS',
        language: 'en-US'
      },
      userIp: '10.0.0.50'
    },
    expectedRiskLevel: 'MEDIUM'
  },
  {
    name: 'High Risk Transaction',
    description: 'Very large amount, unknown merchant, foreign location',
    data: {
      amount: 2500.00,
      currency: 'EUR',
      merchantName: 'Unknown Electronics Store',
      merchantId: 'UNKNOWN_999',
      type: 'purchase',
      cardNumber: '5678',
      location: {
        country: 'RO', // Romania - foreign location
        city: 'Bucharest',
        latitude: 44.4268,
        longitude: 26.1025
      },
      deviceInfo: {
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
        platform: 'Linux',
        language: 'ro-RO'
      },
      userIp: '185.234.567.89' // Romanian IP
    },
    expectedRiskLevel: 'HIGH'
  },
  {
    name: 'Critical Risk Transaction',
    description: 'Multiple fraud indicators: large amount, unusual time, foreign location, velocity',
    data: {
      amount: 5000.00,
      currency: 'USD',
      merchantName: 'Suspicious ATM Withdrawal',
      merchantId: 'ATM_999999',
      type: 'withdrawal',
      cardNumber: '9999',
      location: {
        country: 'NG', // Nigeria - high-risk country
        city: 'Lagos',
        latitude: 6.5244,
        longitude: 3.3792
      },
      deviceInfo: {
        userAgent: 'Mozilla/5.0 (Android 4.4.2; Mobile; rv:41.0)',
        platform: 'Android',
        language: 'en-NG'
      },
      userIp: '197.149.xxx.xxx' // Nigerian IP range
    },
    expectedRiskLevel: 'CRITICAL'
  },
  {
    name: 'Velocity Attack Simulation',
    description: 'Multiple rapid transactions to trigger velocity rules',
    data: {
      amount: 100.00,
      currency: 'USD',
      merchantName: 'Quick Shop',
      merchantId: 'QUICK_001',
      type: 'purchase',
      cardNumber: '1234',
      location: {
        country: 'US',
        city: 'Los Angeles',
        latitude: 34.0522,
        longitude: -118.2437
      },
      deviceInfo: {
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        platform: 'Windows',
        language: 'en-US'
      },
      userIp: '192.168.1.100'
    },
    count: 5, // Submit 5 transactions rapidly
    expectedRiskLevel: 'HIGH'
  }
];

class FraudDetectionTester {
  constructor() {
    this.results = [];
    this.headers = {
      'Authorization': `Bearer ${TEST_USER_TOKEN}`,
      'Content-Type': 'application/json'
    };
  }

  async runAllTests() {
    console.log('🚀 Starting Fraud Detection System Tests\\n');
    console.log('=' .repeat(60));

    for (const scenario of testScenarios) {
      console.log(`\\n📋 Testing: ${scenario.name}`);
      console.log(`Description: ${scenario.description}`);
      console.log('-'.repeat(40));

      try {
        if (scenario.count && scenario.count > 1) {
          await this.testVelocityScenario(scenario);
        } else {
          await this.testSingleTransaction(scenario);
        }
      } catch (error) {
        console.error(`❌ Test failed: ${error.message}`);
        this.results.push({
          scenario: scenario.name,
          status: 'FAILED',
          error: error.message
        });
      }

      // Wait between tests to avoid overwhelming the system
      await this.sleep(2000);
    }

    this.printSummary();
  }

  async testSingleTransaction(scenario) {
    try {
      const response = await axios.post(
        `${BASE_URL}/enhanced-reconciliation/validate-transaction`,
        scenario.data,
        { headers: this.headers }
      );

      const result = response.data;
      
      console.log(`✅ Response received`);
      console.log(`🎯 Risk Score: ${result.validation.riskScore}/100`);
      console.log(`📊 Risk Level: ${result.validation.riskLevel}`);
      console.log(`🔒 Requires Verification: ${result.validation.requiresVerification}`);
      
      if (result.validation.triggeredRules.length > 0) {
        console.log(`⚠️  Triggered Rules:`);
        result.validation.triggeredRules.forEach(rule => {
          console.log(`   - ${rule.type}: ${rule.message} (${rule.severity})`);
        });
      }

      // Validate expected risk level
      const expectedMatches = result.validation.riskLevel === scenario.expectedRiskLevel;
      console.log(`🎯 Expected Risk Level: ${scenario.expectedRiskLevel} | Actual: ${result.validation.riskLevel} | ${expectedMatches ? '✅ MATCH' : '❌ MISMATCH'}`);

      this.results.push({
        scenario: scenario.name,
        status: 'PASSED',
        riskScore: result.validation.riskScore,
        riskLevel: result.validation.riskLevel,
        expectedRiskLevel: scenario.expectedRiskLevel,
        requiresVerification: result.validation.requiresVerification,
        triggeredRules: result.validation.triggeredRules.length,
        matched: expectedMatches
      });

      // If verification required, test verification endpoints
      if (result.verification && result.verification.verificationId) {
        await this.testVerificationEndpoints(result.verification.verificationId);
      }

    } catch (error) {
      throw new Error(`Transaction validation failed: ${error.response?.data?.message || error.message}`);
    }
  }

  async testVelocityScenario(scenario) {
    console.log(`📈 Testing velocity with ${scenario.count} rapid transactions`);
    
    const promises = [];
    
    // Submit multiple transactions rapidly
    for (let i = 0; i < scenario.count; i++) {
      const transactionData = {
        ...scenario.data,
        amount: scenario.data.amount + (i * 0.01) // Slightly vary amounts
      };
      
      promises.push(
        axios.post(
          `${BASE_URL}/enhanced-reconciliation/validate-transaction`,
          transactionData,
          { headers: this.headers }
        )
      );
    }

    try {
      const responses = await Promise.all(promises);
      
      console.log(`✅ All ${scenario.count} transactions submitted`);
      
      // Analyze results
      const riskScores = responses.map(r => r.data.validation.riskScore);
      const maxRiskScore = Math.max(...riskScores);
      const avgRiskScore = riskScores.reduce((a, b) => a + b, 0) / riskScores.length;
      
      console.log(`📊 Risk Scores: Min=${Math.min(...riskScores)}, Max=${maxRiskScore}, Avg=${avgRiskScore.toFixed(1)}`);
      
      // Check if velocity was detected (later transactions should have higher risk)
      const velocityDetected = riskScores[riskScores.length - 1] > riskScores[0];
      console.log(`🚨 Velocity Detection: ${velocityDetected ? '✅ DETECTED' : '❌ NOT DETECTED'}`);

      this.results.push({
        scenario: scenario.name,
        status: 'PASSED',
        riskScore: maxRiskScore,
        averageRiskScore: avgRiskScore,
        velocityDetected: velocityDetected,
        transactionCount: scenario.count
      });

    } catch (error) {
      throw new Error(`Velocity test failed: ${error.response?.data?.message || error.message}`);
    }
  }

  async testVerificationEndpoints(verificationId) {
    try {
      console.log(`🔍 Testing verification endpoints for ID: ${verificationId}`);
      
      // Test get verification status
      const statusResponse = await axios.get(
        `${BASE_URL}/verification/status/${verificationId}`,
        { headers: this.headers }
      );
      
      console.log(`📋 Verification Status: ${statusResponse.data.verification.status}`);
      
      // Test get pending verifications
      const pendingResponse = await axios.get(
        `${BASE_URL}/verification/pending`,
        { headers: this.headers }
      );
      
      console.log(`📋 Pending Verifications: ${pendingResponse.data.count}`);
      
    } catch (error) {
      console.log(`⚠️  Verification endpoint test failed: ${error.message}`);
    }
  }

  async testFraudStatistics() {
    try {
      console.log(`\\n📊 Testing Fraud Statistics Endpoint`);
      console.log('-'.repeat(40));
      
      const response = await axios.get(
        `${BASE_URL}/enhanced-reconciliation/fraud-statistics?period=30`,
        { headers: this.headers }
      );
      
      const stats = response.data.data;
      
      console.log(`📈 Total Transactions: ${stats.overview.totalTransactions}`);
      console.log(`🚫 Blocked Transactions: ${stats.overview.blockedTransactions}`);
      console.log(`📊 Block Rate: ${stats.overview.blockRate}%`);
      console.log(`⚠️  Average Risk Score: ${stats.overview.averageRiskScore}`);
      
      if (stats.ruleEffectiveness.length > 0) {
        console.log(`\\n🎯 Most Effective Rules:`);
        stats.ruleEffectiveness.slice(0, 3).forEach(rule => {
          console.log(`   - ${rule.ruleType}: ${rule.effectivenessRate}% effective`);
        });
      }
      
    } catch (error) {
      console.log(`⚠️  Admin endpoints require admin privileges: ${error.response?.status}`);
    }
  }

  printSummary() {
    console.log('\\n' + '='.repeat(60));
    console.log('🏁 TEST SUMMARY');
    console.log('='.repeat(60));
    
    const passed = this.results.filter(r => r.status === 'PASSED').length;
    const failed = this.results.filter(r => r.status === 'FAILED').length;
    
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`📊 Total: ${this.results.length}`);
    
    console.log('\\n📋 Detailed Results:');
    this.results.forEach(result => {
      const icon = result.status === 'PASSED' ? '✅' : '❌';
      console.log(`${icon} ${result.scenario} - ${result.status}`);
      
      if (result.riskScore !== undefined) {
        console.log(`   Risk Score: ${result.riskScore}/100`);
      }
      
      if (result.matched !== undefined) {
        console.log(`   Expected Match: ${result.matched ? '✅' : '❌'}`);
      }
      
      if (result.error) {
        console.log(`   Error: ${result.error}`);
      }
    });

    console.log('\\n🔧 Setup Instructions:');
    console.log('1. Replace TEST_USER_TOKEN with a valid JWT token');
    console.log('2. Ensure the reconciliation service is running on port 3006');
    console.log('3. Make sure the database is set up with the enhanced schema');
    console.log('4. Configure SMTP settings for email verification tests');
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new FraudDetectionTester();
  
  console.log('🔧 Fraud Detection System Test Suite');
  console.log('⚠️  Make sure to replace TEST_USER_TOKEN with a valid JWT token\\n');
  
  tester.runAllTests()
    .then(() => {
      console.log('\\n🎉 All tests completed!');
      process.exit(0);
    })
    .catch(error => {
      console.error('\\n💥 Test suite failed:', error.message);
      process.exit(1);
    });
}

module.exports = FraudDetectionTester;