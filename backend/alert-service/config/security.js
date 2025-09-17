/**
 * Security Configuration for alert-service
 * Service-specific security settings and overrides
 */

const SecurityConfig = require('../../shared/SecurityConfig');

class AlertSecurityConfig extends SecurityConfig {
  constructor(options = {}) {
    super({
      serviceName: 'alert-service',
      rateLimitMax: 60,
      enableCompression: false,
      enableStrictCors: false,
      ...options
    });
  }

  
  // Service-specific security methods can be added here
  getServiceConfig() {
    return {
      serviceName: 'alert-service',
      rateLimitMax: 60
    };
  }
}

module.exports = AlertSecurityConfig;