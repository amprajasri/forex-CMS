const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const socketIo = require('socket.io');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const logger = require('./services/logger');
const database = require('../shared/database');
const auth = require('../shared/auth');

// Initialize database
database.initializeDatabase();

// Import routes
const chatRoutes = require('./routes/chat');
const knowledgeRoutes = require('./routes/knowledge');

const app = express();
const server = http.createServer(app);

// Socket.IO setup with CORS
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

const PORT = process.env.CHATBOT_PORT || 5006;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api', limiter);

// Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'chatbot-service',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API Routes
app.use('/api/chat', chatRoutes);
app.use('/api/knowledge', knowledgeRoutes);

// Socket.IO connection handling
io.on('connection', (socket) => {
  logger.info('New socket connection established', { socketId: socket.id });

  // Join user to their personal room for targeted messages
  socket.on('join_user_room', (userId) => {
    socket.join(`user_${userId}`);
    logger.info('User joined room', { userId, socketId: socket.id });
  });

  // Handle real-time chat messages
  socket.on('chat_message', async (data) => {
    try {
      const { sessionId, message, userId } = data;
      
      // Broadcast typing stopped
      socket.to(`user_${userId}`).emit('typing_stopped');
      
      // Process message through chat controller
      const ChatController = require('./controllers/ChatController');
      const response = await ChatController.processMessage(sessionId, message, userId);
      
      // Send response back to user
      socket.emit('bot_response', response);
      
      logger.info('Real-time message processed', { sessionId, userId });
    } catch (error) {
      logger.error('Socket message processing error', error);
      socket.emit('error', { message: 'Failed to process message' });
    }
  });

  // Handle typing indicators
  socket.on('typing_start', (data) => {
    socket.to(`user_${data.userId}`).emit('typing_start', data);
  });

  socket.on('typing_stop', (data) => {
    socket.to(`user_${data.userId}`).emit('typing_stopped', data);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    logger.info('Socket disconnected', { socketId: socket.id });
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error', error);
  
  res.status(error.status || 500).json({
    success: false,
    message: error.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

// Start server
server.listen(PORT, () => {
  logger.info(`Chatbot service running on port ${PORT}`, {
    environment: process.env.NODE_ENV || 'development',
    port: PORT
  });
});

module.exports = { app, io };