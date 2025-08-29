const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const logger = require('../../shared/utils/logger');

let wss = null;
const clients = new Map(); // userId -> WebSocket connection

function setupWebSocket(server) {
  wss = new WebSocket.Server({ 
    server,
    path: '/ws/alerts',
    verifyClient: (info) => {
      // Basic verification - in production, add more robust auth
      return true;
    }
  });

  wss.on('connection', (ws, request) => {
    logger.info('New WebSocket connection established');

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message);
        
        if (data.type === 'auth') {
          await authenticateWebSocketClient(ws, data.token);
        } else if (data.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
        }
      } catch (error) {
        logger.error('Error handling WebSocket message:', error);
        ws.send(JSON.stringify({ 
          type: 'error', 
          message: 'Invalid message format' 
        }));
      }
    });

    ws.on('close', () => {
      // Remove client from active connections
      for (const [userId, client] of clients.entries()) {
        if (client === ws) {
          clients.delete(userId);
          logger.info(`WebSocket connection closed for user ${userId}`);
          break;
        }
      }
    });

    ws.on('error', (error) => {
      logger.error('WebSocket error:', error);
    });

    // Send initial connection message
    ws.send(JSON.stringify({ 
      type: 'connected', 
      message: 'WebSocket connection established',
      timestamp: Date.now()
    }));
  });

  // Heartbeat to keep connections alive
  setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        return ws.terminate();
      }
      
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000); // 30 seconds

  logger.info('WebSocket server setup complete');
}

async function authenticateWebSocketClient(ws, token) {
  try {
    if (!token) {
      ws.send(JSON.stringify({ 
        type: 'auth_error', 
        message: 'Authentication token required' 
      }));
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    // Store the authenticated connection
    clients.set(userId, ws);
    ws.userId = userId;
    ws.isAlive = true;

    // Handle pong responses
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.send(JSON.stringify({ 
      type: 'auth_success', 
      message: 'Authentication successful',
      userId: userId
    }));

    logger.info(`WebSocket client authenticated for user ${userId}`);
  } catch (error) {
    logger.error('WebSocket authentication error:', error);
    ws.send(JSON.stringify({ 
      type: 'auth_error', 
      message: 'Invalid authentication token' 
    }));
  }
}

function broadcastAlert(userId, alertData) {
  try {
    const client = clients.get(userId);
    
    if (client && client.readyState === WebSocket.OPEN) {
      const message = {
        type: 'alert',
        data: alertData,
        timestamp: Date.now()
      };

      client.send(JSON.stringify(message));
      logger.info(`Alert broadcasted to user ${userId} via WebSocket`);
    } else {
      logger.debug(`No active WebSocket connection for user ${userId}`);
    }
  } catch (error) {
    logger.error('Error broadcasting alert via WebSocket:', error);
  }
}

function broadcastToAll(message) {
  try {
    const broadcastMessage = {
      type: 'broadcast',
      data: message,
      timestamp: Date.now()
    };

    clients.forEach((client, userId) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(broadcastMessage));
      }
    });

    logger.info('Message broadcasted to all connected clients');
  } catch (error) {
    logger.error('Error broadcasting to all clients:', error);
  }
}

function broadcastSystemAlert(alertData) {
  try {
    const message = {
      type: 'system_alert',
      data: alertData,
      timestamp: Date.now()
    };

    clients.forEach((client, userId) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });

    logger.info('System alert broadcasted to all connected clients');
  } catch (error) {
    logger.error('Error broadcasting system alert:', error);
  }
}

function getConnectedUsersCount() {
  return clients.size;
}

function getConnectedUsers() {
  return Array.from(clients.keys());
}

function isUserConnected(userId) {
  const client = clients.get(userId);
  return client && client.readyState === WebSocket.OPEN;
}

function disconnectUser(userId) {
  const client = clients.get(userId);
  if (client) {
    client.close();
    clients.delete(userId);
    logger.info(`User ${userId} disconnected from WebSocket`);
  }
}

function sendDirectMessage(userId, message) {
  try {
    const client = clients.get(userId);
    
    if (client && client.readyState === WebSocket.OPEN) {
      const directMessage = {
        type: 'direct_message',
        data: message,
        timestamp: Date.now()
      };

      client.send(JSON.stringify(directMessage));
      logger.info(`Direct message sent to user ${userId}`);
      return true;
    }
    
    return false;
  } catch (error) {
    logger.error('Error sending direct message:', error);
    return false;
  }
}

module.exports = {
  setupWebSocket,
  broadcastAlert,
  broadcastToAll,
  broadcastSystemAlert,
  getConnectedUsersCount,
  getConnectedUsers,
  isUserConnected,
  disconnectUser,
  sendDirectMessage
};
