/**
 * Security Configuration for exchange-rate-service
 * Service-specific security settings and overrides
 */

const SecurityConfig = require('../../shared/SecurityConfig');

class Exchange-rateSecurityConfig extends SecurityConfig {
  constructor(options = {}) {
    super({
      serviceName: 'exchange-rate-service',
      rateLimitMax: 200,
      enableCompression: false,
      enableStrictCors: false,
      ...options
    });
  }

  
  // Service-specific security methods can be added here
  getServiceConfig() {
    return {
      serviceName: 'exchange-rate-service',
      rateLimitMax: 200
    };
  }
}

module.exports = Exchange-rateSecurityConfig;