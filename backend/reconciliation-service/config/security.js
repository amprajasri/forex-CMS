/**
 * Security Configuration for reconciliation-service
 * Service-specific security settings and overrides
 */

const SecurityConfig = require('../../shared/SecurityConfig');

class ReconciliationSecurityConfig extends SecurityConfig {
  constructor(options = {}) {
    super({
      serviceName: 'reconciliation-service',
      rateLimitMax: 80,
      enableCompression: false,
      enableStrictCors: false,
      ...options
    });
  }

  
  // Service-specific security methods can be added here
  getServiceConfig() {
    return {
      serviceName: 'reconciliation-service',
      rateLimitMax: 80
    };
  }
}

module.exports = ReconciliationSecurityConfig;