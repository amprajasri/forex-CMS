#!/usr/bin/env node

/**
 * Security Testing Script
 * Tests security configurations across all services
 */

const http = require('http');
const https = require('https');

class SecurityTester {
  constructor() {
    this.services = [
      { name: 'auth-service', port: 3001 },
      { name: 'transaction-service', port: 3002 },
      { name: 'exchange-rate-service', port: 3003 },
      { name: 'reconciliation-service', port: 3004 },
      { name: 'alert-service', port: 3005 },
      { name: 'chatbot-service', port: 3006 },
      { name: 'report-service', port: 3007 }
    ];
  }

  async testSecurityHeaders(service) {
    return new Promise((resolve) => {
      const options = {
        hostname: 'localhost',
        port: service.port,
        path: '/health',
        method: 'GET'
      };

      const req = http.request(options, (res) => {
        const headers = res.headers;
        const securityChecks = {
          'x-content-type-options': headers['x-content-type-options'] === 'nosniff',
          'x-frame-options': !!headers['x-frame-options'],
          'x-xss-protection': !!headers['x-xss-protection'],
          'strict-transport-security': !!headers['strict-transport-security'],
          'content-security-policy': !!headers['content-security-policy']
        };

        resolve({ service: service.name, headers: securityChecks });
      });

      req.on('error', () => {
        resolve({ service: service.name, error: 'Service not running' });
      });

      req.setTimeout(5000, () => {
        req.abort();
        resolve({ service: service.name, error: 'Timeout' });
      });

      req.end();
    });
  }

  async testRateLimit(service) {
    return new Promise((resolve) => {
      let requestCount = 0;
      const maxRequests = 150; // Exceed typical rate limit
      let rateLimited = false;

      const makeRequest = () => {
        if (requestCount >= maxRequests || rateLimited) {
          resolve({ 
            service: service.name, 
            rateLimitWorking: rateLimited,
            requestsBeforeLimit: requestCount 
          });
          return;
        }

        const options = {
          hostname: 'localhost',
          port: service.port,
          path: '/health',
          method: 'GET'
        };

        const req = http.request(options, (res) => {
          requestCount++;
          if (res.statusCode === 429) {
            rateLimited = true;
          }
          setTimeout(makeRequest, 10); // Quick succession
        });

        req.on('error', () => {
          resolve({ service: service.name, error: 'Service not running' });
        });

        req.end();
      };

      makeRequest();
    });
  }

  async runAllTests() {
    console.log('🧪 Running security tests...\n');

    for (const service of this.services) {
      console.log(`Testing ${service.name}...`);
      
      // Test security headers
      const headerTest = await this.testSecurityHeaders(service);
      if (headerTest.error) {
        console.log(`  ❌ ${headerTest.error}`);
        continue;
      }

      const passedHeaders = Object.values(headerTest.headers).filter(Boolean).length;
      const totalHeaders = Object.keys(headerTest.headers).length;
      console.log(`  🛡️  Security headers: ${passedHeaders}/${totalHeaders} passed`);

      // Test rate limiting
      const rateLimitTest = await this.testRateLimit(service);
      if (rateLimitTest.error) {
        console.log(`  ❌ Rate limit test failed: ${rateLimitTest.error}`);
      } else {
        const status = rateLimitTest.rateLimitWorking ? '✅' : '❌';
        console.log(`  ${status} Rate limiting: ${rateLimitTest.rateLimitWorking ? 'Working' : 'Not working'}`);
      }

      console.log();
    }

    console.log('✅ Security testing completed!');
  }
}

const tester = new SecurityTester();
tester.runAllTests().catch(console.error);
