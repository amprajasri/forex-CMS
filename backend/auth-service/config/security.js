/**
 * Security Configuration for auth-service
 * Service-specific security settings and overrides
 */

const SecurityConfig = require('../../shared/SecurityConfig');

class AuthSecurityConfig extends SecurityConfig {
  constructor(options = {}) {
    super({
      serviceName: 'auth-service',
      rateLimitMax: 50,
      enableCompression: false,
      enableStrictCors: true,
      ...options
    });
  }

  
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
  }
}

module.exports = AuthSecurityConfig;