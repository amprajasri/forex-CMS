#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Security Hardening Script
 * Applies security configurations to all backend services
 */

class SecurityHardening {
  constructor() {
    this.services = [
      'auth-service',
      'transaction-service',
      'exchange-rate-service',
      'reconciliation-service',
      'report-service',
      'alert-service',
      'chatbot-service'
    ];
  }

  /**
   * Update server.js files to include security middleware
   */
  updateServerFiles() {
    console.log('🔒 Applying security middleware to all services...\n');
    
    this.services.forEach(service => {
      const serverPath = path.join(__dirname, '..', service, 'server.js');
      
      if (fs.existsSync(serverPath)) {
        this.updateSingleServerFile(service, serverPath);
      } else {
        console.warn(`⚠️  Server file not found for ${service}`);
      }
    });
  }

  updateSingleServerFile(serviceName, serverPath) {
    try {
      let content = fs.readFileSync(serverPath, 'utf8');
      
      // Check if security is already applied
      if (content.includes('SecurityConfig')) {
        console.log(`✅ ${serviceName} already has security configuration`);
        return;
      }

      // Add security import after shared utilities import
      const sharedImportPattern = /const { ([^}]+) } = require\('\.\.[\/\\]shared'\);/;
      const sharedMatch = content.match(sharedImportPattern);
      
      if (sharedMatch) {
        const securityImport = `\n// Import security configuration\nconst SecurityConfig = require('../shared/SecurityConfig');`;
        content = content.replace(sharedImportPattern, sharedMatch[0] + securityImport);
      }

      // Add security initialization after app creation
      const appCreationRegex = /const app = express\(\);/;
      if (appCreationRegex.test(content)) {
        const portPattern = /const PORT = process\.env\.PORT \|\| (\d+);/;
        const portMatch = content.match(portPattern);
        const port = portMatch ? portMatch[1] : '3000';
        
        const securityInit = `

// Initialize security
const securityConfig = new SecurityConfig({
  serviceName: SERVICE_NAME,
  corsOrigin: process.env.CORS_ORIGIN,
  rateLimitWindow: process.env.RATE_LIMIT_WINDOW,
  rateLimitMax: process.env.RATE_LIMIT_MAX
});

// Apply security middleware
securityConfig.applySecurityMiddleware(app);`;

        content = content.replace(
          /const app = express\(\);[\s\S]*?const PORT = [^;]+;/,
          match => match + securityInit
        );
      }

      // Ensure SERVICE_NAME is defined
      if (!content.includes('const SERVICE_NAME')) {
        const serviceNameDeclaration = `const SERVICE_NAME = '${serviceName}';`;
        content = content.replace(
          /const PORT = /,
          serviceNameDeclaration + '\n'
        );
      }

      // Write updated content
      fs.writeFileSync(serverPath, content);
      console.log(`✅ Applied security configuration to ${serviceName}`);
      
    } catch (error) {
      console.error(`❌ Failed to update ${serviceName}:`, error.message);
    }
  }

  /**
   * Create security configuration files for each service
   */
  createSecurityConfigs() {
    console.log('\n🛡️  Creating service-specific security configurations...\n');
    
    this.services.forEach(service => {
      this.createServiceSecurityConfig(service);
    });
  }

  createServiceSecurityConfig(serviceName) {
    const configContent = this.getServiceSecurityConfig(serviceName);
    const configPath = path.join(__dirname, '..', serviceName, 'config', 'security.js');
    
    // Create config directory if it doesn't exist
    const configDir = path.dirname(configPath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    
    fs.writeFileSync(configPath, configContent);
    console.log(`✅ Created security config for ${serviceName}`);
  }

  getServiceSecurityConfig(serviceName) {
    const configs = {
      'auth-service': {
        rateLimitMax: 50,
        loginRateLimit: 5,
        enableStrictCors: true,
        additionalHeaders: ['X-Auth-Token']
      },
      'transaction-service': {
        rateLimitMax: 100,
        transactionRateLimit: 10,
        enableValidation: true,
        enableMonitoring: true
      },
      'exchange-rate-service': {
        rateLimitMax: 200,
        enableCaching: true,
        cacheTtl: 300
      },
      'report-service': {
        rateLimitMax: 150,
        enableCompression: true,
        reportRateLimit: 20
      },
      'reconciliation-service': {
        rateLimitMax: 80,
        enableStrictValidation: true,
        requireAuth: true
      },
      'alert-service': {
        rateLimitMax: 60,
        alertRateLimit: 10,
        enablePrioritization: true
      },
      'chatbot-service': {
        rateLimitMax: 120,
        messageRateLimit: 30,
        enableContentFilter: true
      }
    };

    const config = configs[serviceName] || { rateLimitMax: 100 };

    return `/**
 * Security Configuration for ${serviceName}
 * Service-specific security settings and overrides
 */

const SecurityConfig = require('../../shared/SecurityConfig');

class ${this.capitalize(serviceName.replace('-service', ''))}SecurityConfig extends SecurityConfig {
  constructor(options = {}) {
    super({
      serviceName: '${serviceName}',
      rateLimitMax: ${config.rateLimitMax},
      enableCompression: ${config.enableCompression || false},
      enableStrictCors: ${config.enableStrictCors || false},
      ...options
    });
  }

  ${this.getServiceSpecificMethods(serviceName, config)}
}

module.exports = ${this.capitalize(serviceName.replace('-service', ''))}SecurityConfig;`;
  }

  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  getServiceSpecificMethods(serviceName, config) {
    const methods = {
      'auth-service': `
  // Override CORS for stricter auth requirements
  getCorsConfig() {
    const baseConfig = super.getCorsConfig();
    return {
      ...baseConfig,
      credentials: true,
      allowedHeaders: [...baseConfig.allowedHeaders, 'X-Auth-Token'],
      methods: ['GET', 'POST', 'OPTIONS'] // Restrict to necessary methods
    };
  }

  // Auth-specific rate limiters
  getAuthLimiters() {
    return this.createServiceLimiters().auth;
  }`,

      'transaction-service': `
  // Transaction-specific validation
  getTransactionValidation() {
    return (req, res, next) => {
      if (req.body && req.body.amount) {
        const amount = parseFloat(req.body.amount);
        if (isNaN(amount) || amount <= 0 || amount > 1000000) {
          return res.status(400).json({
            error: 'Invalid amount',
            message: 'Amount must be a positive number less than 1,000,000'
          });
        }
      }
      next();
    };
  }`,

      'report-service': `
  // Report-specific compression
  getCompressionConfig() {
    return {
      filter: (req, res) => {
        // Compress all responses except small JSON
        return req.headers['accept-encoding'] && req.headers['accept-encoding'].includes('gzip');
      },
      threshold: 1024 // Only compress if larger than 1KB
    };
  }`
    };

    return methods[serviceName] || `
  // Service-specific security methods can be added here
  getServiceConfig() {
    return {
      serviceName: '${serviceName}',
      rateLimitMax: ${config.rateLimitMax}
    };
  }`;
  }

  /**
   * Update package.json files to include security dependencies
   */
  updatePackageFiles() {
    console.log('\n📦 Updating package.json files with security dependencies...\n');
    
    const securityDependencies = {
      "helmet": "^7.1.0",
      "express-rate-limit": "^7.1.5",
      "cors": "^2.8.5",
      "hpp": "^0.2.3",
      "compression": "^1.7.4",
      "express-slow-down": "^2.0.1"
    };

    this.services.forEach(service => {
      const packagePath = path.join(__dirname, '..', service, 'package.json');
      
      if (fs.existsSync(packagePath)) {
        try {
          const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
          
          // Add security dependencies
          packageJson.dependencies = {
            ...packageJson.dependencies,
            ...securityDependencies
          };

          // Add security scripts
          packageJson.scripts = {
            ...packageJson.scripts,
            'security:check': 'npm audit --audit-level moderate',
            'security:fix': 'npm audit fix',
            'security:test': 'node ../scripts/test-security.js'
          };

          fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
          console.log(`✅ Updated ${service}/package.json`);
          
        } catch (error) {
          console.error(`❌ Failed to update ${service}/package.json:`, error.message);
        }
      }
    });
  }

  /**
   * Create security test script
   */
  createSecurityTestScript() {
    console.log('\n🧪 Creating security test script...\n');
    
    const testScript = `#!/usr/bin/env node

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
    console.log('🧪 Running security tests...\\n');

    for (const service of this.services) {
      console.log(\`Testing \${service.name}...\`);
      
      // Test security headers
      const headerTest = await this.testSecurityHeaders(service);
      if (headerTest.error) {
        console.log(\`  ❌ \${headerTest.error}\`);
        continue;
      }

      const passedHeaders = Object.values(headerTest.headers).filter(Boolean).length;
      const totalHeaders = Object.keys(headerTest.headers).length;
      console.log(\`  🛡️  Security headers: \${passedHeaders}/\${totalHeaders} passed\`);

      // Test rate limiting
      const rateLimitTest = await this.testRateLimit(service);
      if (rateLimitTest.error) {
        console.log(\`  ❌ Rate limit test failed: \${rateLimitTest.error}\`);
      } else {
        const status = rateLimitTest.rateLimitWorking ? '✅' : '❌';
        console.log(\`  \${status} Rate limiting: \${rateLimitTest.rateLimitWorking ? 'Working' : 'Not working'}\`);
      }

      console.log();
    }

    console.log('✅ Security testing completed!');
  }
}

const tester = new SecurityTester();
tester.runAllTests().catch(console.error);
`;

    const scriptPath = path.join(__dirname, 'test-security.js');
    fs.writeFileSync(scriptPath, testScript);
    console.log('✅ Created security test script');
  }

  /**
   * Run complete security hardening
   */
  run() {
    console.log('🔐 Starting comprehensive security hardening...\\n');
    
    try {
      this.updateServerFiles();
      this.createSecurityConfigs();
      this.updatePackageFiles();
      this.createSecurityTestScript();
      
      console.log('\\n🎉 Security hardening completed!');
      console.log('\\n📋 Next steps:');
      console.log('   1. Install dependencies: npm install (in each service)');
      console.log('   2. Test security: npm run security:test');
      console.log('   3. Run security audit: npm run security:check');
      console.log('   4. Configure HTTPS certificates');
      console.log('   5. Set up Web Application Firewall (WAF)');
      
    } catch (error) {
      console.error('❌ Security hardening failed:', error.message);
      process.exit(1);
    }
  }
}

// Run if called directly
if (require.main === module) {
  const hardening = new SecurityHardening();
  hardening.run();
}

module.exports = SecurityHardening;