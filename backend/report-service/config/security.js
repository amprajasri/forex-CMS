/**
 * Security Configuration for report-service
 * Service-specific security settings and overrides
 */

const SecurityConfig = require('../../shared/SecurityConfig');

class ReportSecurityConfig extends SecurityConfig {
  constructor(options = {}) {
    super({
      serviceName: 'report-service',
      rateLimitMax: 150,
      enableCompression: true,
      enableStrictCors: false,
      ...options
    });
  }

  
  // Report-specific compression
  getCompressionConfig() {
    return {
      filter: (req, res) => {
        // Compress all responses except small JSON
        return req.headers['accept-encoding'] && req.headers['accept-encoding'].includes('gzip');
      },
      threshold: 1024 // Only compress if larger than 1KB
    };
  }
}

module.exports = ReportSecurityConfig;