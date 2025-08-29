const axios = require('axios');

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';

class AuthService {
  static async verifyToken(token) {
    try {
      const response = await axios.post(`${AUTH_SERVICE_URL}/api/auth/verify-token`, {
        token
      }, {
        timeout: 5000
      });

      if (!response.data.success) {
        throw new Error(response.data.message || 'Token verification failed');
      }

      return response.data.data.user;
    } catch (error) {
      if (error.response) {
        throw new Error(error.response.data.message || 'Token verification failed');
      }
      if (error.code === 'ECONNREFUSED') {
        throw new Error('Auth service unavailable');
      }
      throw new Error('Token verification failed');
    }
  }
}

module.exports = AuthService;
