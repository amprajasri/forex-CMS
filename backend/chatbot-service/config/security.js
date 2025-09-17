/**
 * Security Configuration for chatbot-service
 * Service-specific security settings and overrides
 */

const SecurityConfig = require('../../shared/SecurityConfig');

class ChatbotSecurityConfig extends SecurityConfig {
  constructor(options = {}) {
    super({
      serviceName: 'chatbot-service',
      rateLimitMax: 120,
      enableCompression: false,
      enableStrictCors: false,
      ...options
    });
  }

  
  // Service-specific security methods can be added here
  getServiceConfig() {
    return {
      serviceName: 'chatbot-service',
      rateLimitMax: 120
    };
  }
}

module.exports = ChatbotSecurityConfig;