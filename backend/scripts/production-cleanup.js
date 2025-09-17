#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Production Cleanup Script
 * Removes console.log statements and debug code from all backend services
 */

class ProductionCleaner {
  constructor() {
    this.stats = {
      filesProcessed: 0,
      consolesRemoved: 0,
      debugCodeRemoved: 0,
      errors: []
    };
  }

  // Patterns to remove in production
  getRemovalPatterns() {
    return [
      // Console statements
      /console\.(log|debug|info|warn)\([^)]*\);?\s*\n/g,
      
      // Debug comments
      /\/\/ DEBUG.*\n/g,
      /\/\* DEBUG.*\*\/\s*\n/g,
      
      // Development-only blocks
      /\/\/ DEV START[\s\S]*?\/\/ DEV END\s*\n/g,
      
      // Specific debug patterns
      /.*🔍.*console\..*\n/g,
      /.*📊.*console\..*\n/g,
      /.*✅.*console\..*\n/g,
      /.*❌.*console\..*\n/g,
      /.*🔧.*console\..*\n/g,
      
      // Empty lines (more than 2 consecutive)
      /\n{3,}/g
    ];
  }

  // Clean a single file
  cleanFile(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      let cleanedContent = content;
      let removals = 0;

      // Apply each removal pattern
      const patterns = this.getRemovalPatterns();
      patterns.forEach((pattern, index) => {
        const matches = cleanedContent.match(pattern);
        if (matches) {
          removals += matches.length;
        }
        // Special handling for multiple newlines pattern (last pattern)
        const replacement = (index === patterns.length - 1) ? '\n\n' : '';
        cleanedContent = cleanedContent.replace(pattern, replacement);
      });

      // Only write if changes were made
      if (removals > 0) {
        fs.writeFileSync(filePath, cleanedContent);
        console.log(`✅ Cleaned ${filePath} (${removals} removals)`);
        this.stats.consolesRemoved += removals;
      }

      this.stats.filesProcessed++;
    } catch (error) {
      this.stats.errors.push({ file: filePath, error: error.message });
      console.error(`❌ Error cleaning ${filePath}:`, error.message);
    }
  }

  // Recursively process directory
  processDirectory(dirPath, extensions = ['.js']) {
    try {
      const files = fs.readdirSync(dirPath);
      
      files.forEach(file => {
        const fullPath = path.join(dirPath, file);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
          // Skip node_modules and logs directories
          if (!['node_modules', 'logs', '.git'].includes(file)) {
            this.processDirectory(fullPath, extensions);
          }
        } else if (extensions.some(ext => file.endsWith(ext))) {
          // Skip test files and backup files
          if (!file.includes('test') && !file.includes('backup') && !file.includes('_broken')) {
            this.cleanFile(fullPath);
          }
        }
      });
    } catch (error) {
      console.error(`❌ Error processing directory ${dirPath}:`, error.message);
    }
  }

  // Create production environment files
  createProductionEnvFiles() {
    const services = [
      'auth-service',
      'transaction-service', 
      'exchange-rate-service',
      'reconciliation-service',
      'report-service',
      'alert-service',
      'chatbot-service'
    ];

    services.forEach(service => {
      const envPath = path.join(__dirname, '..', service, '.env.production');
      
      if (!fs.existsSync(envPath)) {
        const envContent = `# Production Environment Variables for ${service}
NODE_ENV=production
PORT=${this.getServicePort(service)}

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=forexcms_db
DB_USER=forexcms_user
DB_PASSWORD=\${DB_PASSWORD}

# JWT Configuration
JWT_SECRET=\${JWT_SECRET}
JWT_EXPIRES_IN=24h

# Logging
LOG_LEVEL=error
LOG_FILE=true

# Security
CORS_ORIGIN=\${CORS_ORIGIN}
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100

# Service-specific configurations
${this.getServiceSpecificEnv(service)}
`;
        
        fs.writeFileSync(envPath, envContent);
              }
    });
  }

  getServicePort(service) {
    const ports = {
      'auth-service': 3001,
      'transaction-service': 3002,
      'exchange-rate-service': 3003,
      'reconciliation-service': 3004,
      'report-service': 3007,
      'alert-service': 3005,
      'chatbot-service': 5006
    };
    return ports[service] || 3000;
  }

  getServiceSpecificEnv(service) {
    const configs = {
      'auth-service': `# Email Configuration
SMTP_HOST=\${SMTP_HOST}
SMTP_PORT=\${SMTP_PORT}
SMTP_USER=\${SMTP_USER}
SMTP_PASS=\${SMTP_PASS}`,
      
      'exchange-rate-service': `# Exchange Rate API
EXCHANGE_API_KEY=\${EXCHANGE_API_KEY}
UPDATE_INTERVAL=300000`,
      
      'alert-service': `# Alert Configuration
EMAIL_FROM=\${EMAIL_FROM}
SMS_API_KEY=\${SMS_API_KEY}`,
      
      'chatbot-service': `# Chatbot Configuration
OPENAI_API_KEY=\${OPENAI_API_KEY}
CHATBOT_NAME=Forex Assistant`
    };
    
    return configs[service] || '# No additional configuration';
  }

  // Run the complete cleanup process
  run() {
        // Clean backend services
    const backendPath = path.join(__dirname, '..');
    this.processDirectory(backendPath);
    
    // Create production env files
    this.createProductionEnvFiles();
    
    // Print summary
                    if (this.stats.errors.length > 0) {
            this.stats.errors.forEach(error => {
              });
    }
    
      }
}

// Run if called directly
if (require.main === module) {
  const cleaner = new ProductionCleaner();
  cleaner.run();
}

module.exports = ProductionCleaner;