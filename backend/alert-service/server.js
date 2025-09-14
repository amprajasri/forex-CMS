require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

// Import shared utilities
const { 
  database, 
  logger, 
  middleware 
} = require('../shared');

// Import routes
const alertRoutes = require('./routes/alerts');

// Import services
const AlertService = require('./services/AlertService');
const NotificationService = require('./services/NotificationService');
const AlertSchedulerService = require('./services/AlertSchedulerService');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3005;
const SERVICE_NAME = 'alert-service';

// Initialize logger
const serviceLogger = logger.createLogger(SERVICE_NAME);

// Initialize database
database.initializeDatabase();

// Initialize services
AlertService.initialize(io);
NotificationService.initialize();
AlertSchedulerService.initialize();

// Security middleware
app.use(middleware.helmet);
app.use(middleware.cors);
app.use('/api', middleware.apiRateLimiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    service: SERVICE_NAME,
    timestamp: new Date().toISOString(),
    websocket: io.engine.clientsCount > 0 ? 'connected' : 'disconnected'
  });
});

// WebSocket connection handling
io.on('connection', (socket) => {
  serviceLogger.info(`Client connected: ${socket.id}`);
  
  socket.on('join-user-room', (userId) => {
    socket.join(`user-${userId}`);
    serviceLogger.info(`User ${userId} joined room`);
  });

  socket.on('disconnect', () => {
    serviceLogger.info(`Client disconnected: ${socket.id}`);
  });
});

// Make io available to routes
app.set('io', io);

// Routes
app.use('/api/alerts', alertRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  serviceLogger.error('Alert Service Error:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  res.status(err.status || 500).json({
    error: {
      message: process.env.NODE_ENV === 'production' 
        ? 'Internal server error' 
        : err.message,
      status: err.status || 500
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    service: SERVICE_NAME 
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  serviceLogger.info('SIGTERM received, shutting down gracefully');
  
  // Stop the alert scheduler
  AlertSchedulerService.stopScheduler();
  
  server.close(() => {
    serviceLogger.info('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  serviceLogger.info('SIGINT received, shutting down gracefully');
  
  // Stop the alert scheduler
  AlertSchedulerService.stopScheduler();
  
  server.close(() => {
    serviceLogger.info('Process terminated');
    process.exit(0);
  });
});

server.listen(PORT, () => {
  serviceLogger.info(`Alert Service running on port ${PORT}`);
  serviceLogger.info(`WebSocket server initialized`);
});

module.exports = { app, server, io };
