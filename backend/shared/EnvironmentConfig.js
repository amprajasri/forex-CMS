/**
 * Centralized Environment Configuration Manager
 * Provides secure environment variable handling for production
 */

class EnvironmentConfig {
  constructor() {
    this.requiredVars = {
      // Database
      'DB_HOST': { default: null, required: true, description: 'Database host' },
      'DB_PORT': { default: '5432', required: false, description: 'Database port' },
      'DB_NAME': { default: 'forexcms_db', required: false, description: 'Database name' },
      'DB_USER': { default: null, required: true, description: 'Database user' },
      'DB_PASSWORD': { default: null, required: true, description: 'Database password' },
      
      // JWT
      'JWT_SECRET': { default: null, required: true, description: 'JWT signing secret' },
      'JWT_EXPIRES_IN': { default: '24h', required: false, description: 'JWT expiration time' },
      
      // Security
      'CORS_ORIGIN': { default: null, required: true, description: 'Allowed CORS origins' },
      'RATE_LIMIT_WINDOW': { default: '15', required: false, description: 'Rate limit window in minutes' },
      'RATE_LIMIT_MAX': { default: '100', required: false, description: 'Max requests per window' },
      
      // Logging
      'LOG_LEVEL': { default: 'info', required: false, description: 'Logging level' },
      'LOG_FILE': { default: 'true', required: false, description: 'Enable file logging' }
    };
    
    this.serviceSpecificVars = {
      'auth-service': {
        'SMTP_HOST': { default: null, required: true, description: 'SMTP server host' },
        'SMTP_PORT': { default: '587', required: false, description: 'SMTP server port' },
        'SMTP_USER': { default: null, required: true, description: 'SMTP username' },
        'SMTP_PASS': { default: null, required: true, description: 'SMTP password' },
        'EMAIL_FROM': { default: null, required: true, description: 'From email address' }
      },
      'exchange-rate-service': {
        'EXCHANGE_API_KEY': { default: null, required: true, description: 'Exchange rate API key' },
        'UPDATE_INTERVAL': { default: '300000', required: false, description: 'Rate update interval in ms' },
        'BACKUP_API_KEY': { default: null, required: false, description: 'Backup API key' }
      },
      'alert-service': {
        'SMS_API_KEY': { default: null, required: false, description: 'SMS service API key' },
        'PUSHOVER_TOKEN': { default: null, required: false, description: 'Pushover app token' },
        'SLACK_WEBHOOK': { default: null, required: false, description: 'Slack webhook URL' }
      },
      'chatbot-service': {
        'OPENAI_API_KEY': { default: null, required: false, description: 'OpenAI API key' },
        'CHATBOT_NAME': { default: 'Forex Assistant', required: false, description: 'Chatbot display name' },
        'MAX_TOKENS': { default: '1000', required: false, description: 'Max tokens per response' }
      }
    };
  }

  /**
   * Validate environment variables for a specific service
   */
  validateService(serviceName, env = process.env) {
    const errors = [];
    const warnings = [];
    
    // Check required common variables
    for (const [varName, config] of Object.entries(this.requiredVars)) {
      const value = env[varName];
      
      if (config.required && !value) {
        errors.push(`Missing required environment variable: ${varName} - ${config.description}`);
      } else if (!value && config.default) {
        warnings.push(`Using default value for ${varName}: ${config.default}`);
      }
    }
    
    // Check service-specific variables
    const serviceVars = this.serviceSpecificVars[serviceName] || {};
    for (const [varName, config] of Object.entries(serviceVars)) {
      const value = env[varName];
      
      if (config.required && !value) {
        errors.push(`Missing required ${serviceName} variable: ${varName} - ${config.description}`);
      } else if (!value && config.default) {
        warnings.push(`Using default value for ${varName}: ${config.default}`);
      }
    }
    
    return { errors, warnings };
  }

  /**
   * Get configuration for a service with defaults applied
   */
  getConfig(serviceName, env = process.env) {
    const config = {};
    
    // Apply common variables
    for (const [varName, varConfig] of Object.entries(this.requiredVars)) {
      config[varName] = env[varName] || varConfig.default;
    }
    
    // Apply service-specific variables
    const serviceVars = this.serviceSpecificVars[serviceName] || {};
    for (const [varName, varConfig] of Object.entries(serviceVars)) {
      config[varName] = env[varName] || varConfig.default;
    }
    
    return config;
  }

  /**
   * Generate .env template for a service
   */
  generateEnvTemplate(serviceName) {
    let template = `# Environment Configuration for ${serviceName}\n`;
    template += `# Generated on ${new Date().toISOString()}\n\n`;
    
    template += `# Application\n`;
    template += `NODE_ENV=production\n`;
    template += `PORT=${this.getServicePort(serviceName)}\n\n`;
    
    template += `# Common Configuration\n`;
    for (const [varName, config] of Object.entries(this.requiredVars)) {
      const required = config.required ? ' (REQUIRED)' : '';
      template += `# ${config.description}${required}\n`;
      
      if (config.required) {
        template += `${varName}=\${${varName}}\n`;
      } else {
        template += `${varName}=${config.default || ''}\n`;
      }
      template += '\n';
    }
    
    // Add service-specific variables
    const serviceVars = this.serviceSpecificVars[serviceName];
    if (serviceVars) {
      template += `# ${serviceName} Specific Configuration\n`;
      for (const [varName, config] of Object.entries(serviceVars)) {
        const required = config.required ? ' (REQUIRED)' : '';
        template += `# ${config.description}${required}\n`;
        
        if (config.required) {
          template += `${varName}=\${${varName}}\n`;
        } else {
          template += `${varName}=${config.default || ''}\n`;
        }
        template += '\n';
      }
    }
    
    return template;
  }

  /**
   * Get service port mapping
   */
  getServicePort(serviceName) {
    const ports = {
      'auth-service': 3001,
      'transaction-service': 3002,
      'exchange-rate-service': 3003,
      'reconciliation-service': 3004,
      'alert-service': 3005,
      'chatbot-service': 3006,
      'report-service': 3007
    };
    return ports[serviceName] || 3000;
  }

  /**
   * Validate all required secrets are set for production
   */
  validateProductionSecrets(env = process.env) {
    const secrets = [
      'DB_PASSWORD',
      'JWT_SECRET',
      'SMTP_PASS'
    ];
    
    const missingSecrets = secrets.filter(secret => !env[secret]);
    
    if (missingSecrets.length > 0) {
      throw new Error(`Missing production secrets: ${missingSecrets.join(', ')}`);
    }
    
    // Validate secret strength
    if (env.JWT_SECRET && env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long');
    }
    
    return true;
  }
}

module.exports = EnvironmentConfig;