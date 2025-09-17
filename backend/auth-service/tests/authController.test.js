const AuthController = require('../controllers/AuthController');
const User = require('../models/User');
const { auth } = require('../../shared');

// Mock dependencies
jest.mock('../models/User');
jest.mock('../../shared', () => ({
  auth: {
    hashPassword: jest.fn(),
    comparePasswords: jest.fn(),
    generateToken: jest.fn(),
    generateRefreshToken: jest.fn(),
    generateVerificationToken: jest.fn(),
    verifyToken: jest.fn(),
    refreshToken: jest.fn()
  },
  logger: {
    createLogger: () => ({
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn()
    })
  }
}));

// Mock middleware
jest.mock('../../shared/middleware', () => ({
  recordFailedLogin: jest.fn((req, res, next) => next()),
  clearFailedAttempts: jest.fn((req, res, next) => next())
}));

describe('AuthController', () => {
  let req, res;

  beforeEach(() => {
    req = { body: {}, user: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    jest.clearAllMocks();
  });

  test('should register a new user', async () => {
    req.body = { email: 'test@example.com', password: '123456' };
    User.findByEmail.mockResolvedValue(null);
    auth.hashPassword.mockResolvedValue('hashed');
    auth.generateVerificationToken.mockReturnValue('verify-token');
    User.create.mockResolvedValue({ id: 1, email: 'test@example.com', role: 'USER' });
    auth.generateToken.mockReturnValue('access-token');
    auth.generateRefreshToken.mockReturnValue('refresh-token');

    await AuthController.register(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      message: 'User registered successfully'
    }));
  });

  test('should fail registration if user already exists', async () => {
    req.body = { email: 'test@example.com', password: '123456' };
    User.findByEmail.mockResolvedValue({ id: 1 });

    await AuthController.register(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: 'User with this email already exists'
    }));
  });

  test('should fail login if user not found', async () => {
    req.body = { email: 'missing@example.com', password: '123456' };
    User.findByEmail.mockResolvedValue(null);

    await AuthController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: expect.stringContaining('not registered')
    }));
  });

  test('should fail login if password invalid', async () => {
    req.body = { email: 'test@example.com', password: 'wrong' };
    User.findByEmail.mockResolvedValue({ password_hash: 'hashed', email_verified: true });
    auth.comparePasswords.mockResolvedValue(false);

    await AuthController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: 'Invalid email or password'
    }));
  });

  test('should refresh token successfully', async () => {
    req.body = { refreshToken: 'rtoken' };
    auth.refreshToken.mockResolvedValue({ accessToken: 'new-access', refreshToken: 'new-refresh' });

    await AuthController.refreshToken(req, res);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      accessToken: 'new-access',
      refreshToken: 'new-refresh'
    });
  });

  test('should return error if refresh token missing', async () => {
    req.body = {};

    await AuthController.refreshToken(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: 'Refresh token is required'
    }));
  });
});