#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const EnvironmentConfig = require('../shared/EnvironmentConfig');

/**
 * Production Environment Setup Script
 * Generates production-ready environment files and validates configuration
 */

class ProductionEnvSetup {
  constructor() {
    this.envConfig = new EnvironmentConfig();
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
   * Create .env.production files for all services
   */
  createProductionEnvFiles() {
    console.log('🔧 Creating production environment files...\n');
    
    this.services.forEach(service => {
      const servicePath = path.join(__dirname, '..', service);
      const envPath = path.join(servicePath, '.env.production');
      const examplePath = path.join(servicePath, '.env.example');
      
      // Generate template
      const template = this.envConfig.generateEnvTemplate(service);
      
      // Write .env.production
      fs.writeFileSync(envPath, template);
      console.log(`✅ Created ${service}/.env.production`);
      
      // Create .env.example for reference
      fs.writeFileSync(examplePath, template);
      console.log(`✅ Created ${service}/.env.example`);
    });
  }

  /**
   * Create master environment file for docker-compose
   */
  createMasterEnvFile() {
    console.log('\n🐳 Creating master environment file for Docker...\n');
    
    const masterEnvPath = path.join(__dirname, '..', '..', '.env.production');
    
    let masterEnv = `# Production Environment Configuration
# Generated on ${new Date().toISOString()}
# This file contains all environment variables needed for docker-compose

# Database Configuration
DB_HOST=postgres
DB_PORT=5432
DB_NAME=forexcms_db
DB_USER=forexcms_user
DB_PASSWORD=\${DB_PASSWORD}

# JWT Configuration  
JWT_SECRET=\${JWT_SECRET}
JWT_EXPIRES_IN=24h

# Security Configuration
CORS_ORIGIN=\${CORS_ORIGIN}
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100

# Logging Configuration
LOG_LEVEL=warn
LOG_FILE=true

# SMTP Configuration (for auth-service)
SMTP_HOST=\${SMTP_HOST}
SMTP_PORT=587
SMTP_USER=\${SMTP_USER}
SMTP_PASS=\${SMTP_PASS}
EMAIL_FROM=\${EMAIL_FROM}

# External APIs
EXCHANGE_API_KEY=\${EXCHANGE_API_KEY}
OPENAI_API_KEY=\${OPENAI_API_KEY}

# Optional Services
SMS_API_KEY=\${SMS_API_KEY}
PUSHOVER_TOKEN=\${PUSHOVER_TOKEN}
SLACK_WEBHOOK=\${SLACK_WEBHOOK}

# Ports (for reference)
AUTH_SERVICE_PORT=3001
TRANSACTION_SERVICE_PORT=3002
EXCHANGE_RATE_SERVICE_PORT=3003
RECONCILIATION_SERVICE_PORT=3004
ALERT_SERVICE_PORT=3005
CHATBOT_SERVICE_PORT=3006
REPORT_SERVICE_PORT=3007
`;

    fs.writeFileSync(masterEnvPath, masterEnv);
    console.log('✅ Created master .env.production file');
  }

  /**
   * Create secrets template for production deployment
   */
  createSecretsTemplate() {
    console.log('\n🔐 Creating secrets template...\n');
    
    const secretsPath = path.join(__dirname, '..', '..', 'secrets.template.env');
    
    const secretsTemplate = `# Production Secrets Template
# Copy this file to .env.secrets and fill in actual values
# NEVER commit this file with real values!

# REQUIRED SECRETS
DB_PASSWORD=your_secure_database_password_here
JWT_SECRET=your_very_long_jwt_secret_at_least_32_characters_here
SMTP_PASS=your_smtp_password_here

# REQUIRED CONFIGURATION
CORS_ORIGIN=https://your-domain.com
SMTP_HOST=smtp.your-provider.com
SMTP_USER=your-email@your-domain.com
EMAIL_FROM=noreply@your-domain.com

# OPTIONAL API KEYS
EXCHANGE_API_KEY=your_exchange_rate_api_key_here
OPENAI_API_KEY=your_openai_api_key_here
SMS_API_KEY=your_sms_service_api_key_here

# INSTRUCTIONS:
# 1. Copy this file: cp secrets.template.env .env.secrets
# 2. Fill in all required values above
# 3. Generate strong passwords: openssl rand -base64 32
# 4. Test configuration: npm run validate-env
# 5. Add .env.secrets to .gitignore (already done)
`;

    fs.writeFileSync(secretsPath, secretsTemplate);
    console.log('✅ Created secrets template file');
  }

  /**
   * Create environment validation script
   */
  createValidationScript() {
    console.log('\n✅ Creating environment validation script...\n');
    
    const validationScript = `#!/usr/bin/env node

const EnvironmentConfig = require('./backend/shared/EnvironmentConfig');
const path = require('path');
const fs = require('fs');

/**
 * Validate production environment configuration
 */
class EnvValidator {
  constructor() {
    this.envConfig = new EnvironmentConfig();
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

  loadEnvFile(filePath) {
    if (!fs.existsSync(filePath)) {
      return {};
    }
    
    const content = fs.readFileSync(filePath, 'utf8');
    const env = {};
    
    content.split('\\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...valueParts] = trimmed.split('=');
        env[key.trim()] = valueParts.join('=').trim();
      }
    });
    
    return env;
  }

  validateAllServices() {
    console.log('🔍 Validating production environment configuration...\\n');
    
    let hasErrors = false;
    const envPath = path.join(__dirname, '.env.production');
    const env = this.loadEnvFile(envPath);
    
    // Validate master environment
    try {
      this.envConfig.validateProductionSecrets(env);
      console.log('✅ Production secrets validation passed');
    } catch (error) {
      console.error('❌ Production secrets validation failed:', error.message);
      hasErrors = true;
    }
    
    // Validate each service
    this.services.forEach(service => {
      const { errors, warnings } = this.envConfig.validateService(service, env);
      
      if (errors.length === 0) {
        console.log(\`✅ \${service} configuration valid\`);
      } else {
        console.error(\`❌ \${service} configuration errors:\`);
        errors.forEach(error => console.error(\`   - \${error}\`));
        hasErrors = true;
      }
      
      if (warnings.length > 0) {
        console.warn(\`⚠️  \${service} warnings:\`);
        warnings.forEach(warning => console.warn(\`   - \${warning}\`));
      }
    });
    
    if (hasErrors) {
      console.error('\\n❌ Environment validation failed. Please fix errors above.');
      process.exit(1);
    } else {
      console.log('\\n✅ All environment configurations are valid!');
    }
  }
}

const validator = new EnvValidator();
validator.validateAllServices();
`;

    const scriptPath = path.join(__dirname, '..', '..', 'validate-env.js');
    fs.writeFileSync(scriptPath, validationScript);
    console.log('✅ Created environment validation script');
  }

  /**
   * Update package.json scripts for production
   */
  updatePackageScripts() {
    console.log('\n📦 Updating package.json scripts...\n');
    
    this.services.forEach(service => {
      const packagePath = path.join(__dirname, '..', service, 'package.json');
      
      if (fs.existsSync(packagePath)) {
        const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
        
        // Add production scripts
        packageJson.scripts = {
          ...packageJson.scripts,
          'start:prod': 'NODE_ENV=production node server.js',
          'start:dev': 'NODE_ENV=development nodemon server.js',
          'validate-env': 'node ../scripts/validate-env.js',
          'logs': 'tail -f logs/*.log'
        };
        
        fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
        console.log(`✅ Updated ${service}/package.json scripts`);
      }
    });
  }

  /**
   * Create gitignore entries for sensitive files
   */
  updateGitignore() {
    console.log('\n🔒 Updating .gitignore for security...\n');
    
    const gitignorePath = path.join(__dirname, '..', '..', '.gitignore');
    const sensitivePatterns = [
      '',
      '# Production Environment Files',
      '.env.production',
      '.env.secrets',
      '.env.local',
      '*.env.local',
      '',
      '# Logs',
      'logs/',
      '*.log',
      'npm-debug.log*',
      '',
      '# Production builds',
      'dist/',
      'build/',
      '',
      '# SSL certificates',
      '*.pem',
      '*.key',
      '*.crt',
      ''
    ];
    
    let gitignoreContent = '';
    if (fs.existsSync(gitignorePath)) {
      gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
    }
    
    // Add patterns that don't already exist
    sensitivePatterns.forEach(pattern => {
      if (pattern && !gitignoreContent.includes(pattern)) {
        gitignoreContent += pattern + '\\n';
      }
    });
    
    fs.writeFileSync(gitignorePath, gitignoreContent);
    console.log('✅ Updated .gitignore with security patterns');
  }

  /**
   * Run complete setup
   */
  run() {
    console.log('🚀 Setting up production environment configuration...\\n');
    
    try {
      this.createProductionEnvFiles();
      this.createMasterEnvFile();
      this.createSecretsTemplate();
      this.createValidationScript();
      this.updatePackageScripts();
      this.updateGitignore();
      
      console.log('\\n🎉 Production environment setup completed!');
      console.log('\\n📋 Next steps:');
      console.log('   1. Copy secrets.template.env to .env.secrets');
      console.log('   2. Fill in all required secret values');
      console.log('   3. Run: node validate-env.js');
      console.log('   4. Test services individually');
      console.log('   5. Deploy with docker-compose');
      
    } catch (error) {
      console.error('❌ Setup failed:', error.message);
      process.exit(1);
    }
  }
}

// Run if called directly
if (require.main === module) {
  const setup = new ProductionEnvSetup();
  setup.run();
}

module.exports = ProductionEnvSetup;