#!/usr/bin/env node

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
    
    content.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...valueParts] = trimmed.split('=');
        env[key.trim()] = valueParts.join('=').trim();
      }
    });
    
    return env;
  }

  validateAllServices() {
    console.log('🔍 Validating production environment configuration...\n');
    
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
        console.log(`✅ ${service} configuration valid`);
      } else {
        console.error(`❌ ${service} configuration errors:`);
        errors.forEach(error => console.error(`   - ${error}`));
        hasErrors = true;
      }
      
      if (warnings.length > 0) {
        console.warn(`⚠️  ${service} warnings:`);
        warnings.forEach(warning => console.warn(`   - ${warning}`));
      }
    });
    
    if (hasErrors) {
      console.error('\n❌ Environment validation failed. Please fix errors above.');
      process.exit(1);
    } else {
      console.log('\n✅ All environment configurations are valid!');
    }
  }
}

const validator = new EnvValidator();
validator.validateAllServices();
