const natural = require('natural');
const stringSimilarity = require('string-similarity');
const logger = require('../services/logger');
const KnowledgeService = require('../services/KnowledgeService');
const database = require('../../shared/database');

class ChatController {
  constructor() {
    this.pool = database.getDatabase();
    this.knowledgeService = new KnowledgeService(this.pool);
    this.stemmer = natural.PorterStemmer;
    this.tokenizer = new natural.WordTokenizer();
  }

  // Start a new chat session
  startSession = async (req, res) => {
    try {
      const { id: userId } = req.user;
      const { sessionName } = req.body;

      const query = `
        INSERT INTO chat_sessions (user_id, session_name)
        VALUES ($1, $2)
        RETURNING *
      `;
      
      const result = await this.pool.query(query, [userId, sessionName || 'New Chat']);
      const session = result.rows[0];

      // Send welcome message
      await this.addMessage(session.id, 'bot', this.getWelcomeMessage());

      logger.info('New chat session started', { sessionId: session.id, userId });

      res.json({
        success: true,
        data: {
          session,
          welcomeMessage: this.getWelcomeMessage()
        }
      });
    } catch (error) {
      logger.error('Error starting chat session', error);
      res.status(500).json({
        success: false,
        message: 'Failed to start chat session'
      });
    }
  }

  // Process user message and generate bot response
  async processMessage(sessionId, messageText, userId) {
    try {
      const startTime = Date.now();

      // Add user message to database
      await this.addMessage(sessionId, 'user', messageText);

      // Analyze message and find best response
      const response = await this.generateResponse(messageText, sessionId);
      
      // Add bot response to database
      const botMessage = await this.addMessage(sessionId, 'bot', response.text, response.knowledgeBaseId, response.confidence);

      // Update session activity
      await this.updateSessionActivity(sessionId);

      // Log analytics
      const responseTime = Date.now() - startTime;
      await this.logAnalytics(sessionId, messageText, response, responseTime);

      logger.info('Message processed', { 
        sessionId, 
        userId, 
        responseTime,
        confidence: response.confidence 
      });

      return {
        success: true,
        data: {
          message: botMessage,
          suggestions: response.suggestions,
          quickReplies: response.quickReplies
        }
      };
    } catch (error) {
      logger.error('Error processing message', error);
      return {
        success: false,
        message: 'Failed to process message'
      };
    }
  }

  // Send message endpoint
  sendMessage = async (req, res) => {
    try {
      const { sessionId, message } = req.body;
      const { id: userId } = req.user;

      const result = await this.processMessage(sessionId, message, userId);
      res.json(result);
    } catch (error) {
      logger.error('Error in sendMessage endpoint', error);
      res.status(500).json({
        success: false,
        message: 'Failed to send message'
      });
    }
  }

  // Get chat history
  getChatHistory = async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { id: userId } = req.user;
      const { limit = 50, offset = 0 } = req.query;

      // Verify session belongs to user
      const sessionQuery = `
        SELECT id FROM chat_sessions 
        WHERE id = $1 AND user_id = $2
      `;
      const sessionResult = await this.pool.query(sessionQuery, [sessionId, userId]);
      
      if (sessionResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Chat session not found'
        });
      }

      const messagesQuery = `
        SELECT cm.*, kb.category as kb_category
        FROM chat_messages cm
        LEFT JOIN knowledge_base kb ON cm.knowledge_base_id = kb.id
        WHERE cm.session_id = $1
        ORDER BY cm.sent_at ASC
        LIMIT $2 OFFSET $3
      `;
      
      const result = await this.pool.query(messagesQuery, [sessionId, limit, offset]);

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      logger.error('Error getting chat history', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get chat history'
      });
    }
  }

  // Get user's chat sessions
  getUserSessions = async (req, res) => {
    try {
      const { id: userId } = req.user;
      const { limit = 20, offset = 0 } = req.query;

      const query = `
        SELECT cs.*, 
               COUNT(cm.id) as message_count,
               MAX(cm.sent_at) as last_message_time
        FROM chat_sessions cs
        LEFT JOIN chat_messages cm ON cs.id = cm.session_id
        WHERE cs.user_id = $1
        GROUP BY cs.id
        ORDER BY cs.last_activity DESC
        LIMIT $2 OFFSET $3
      `;
      
      const result = await this.pool.query(query, [userId, limit, offset]);

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      logger.error('Error getting user sessions', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get chat sessions'
      });
    }
  }

  // Generate intelligent response
  async generateResponse(messageText, sessionId) {
    try {
      const cleanMessage = messageText.toLowerCase().trim();
      
      // Check for common greetings
      if (this.isGreeting(cleanMessage)) {
        return {
          text: this.getGreetingResponse(),
          confidence: 1.0,
          type: 'greeting',
          quickReplies: await this.getQuickReplies('welcome')
        };
      }

      // Search knowledge base
      const knowledgeResult = await this.knowledgeService.findBestMatch(cleanMessage);
      
      if (knowledgeResult && knowledgeResult.confidence > 0.6) {
        return {
          text: knowledgeResult.answer,
          confidence: knowledgeResult.confidence,
          knowledgeBaseId: knowledgeResult.id,
          type: 'knowledge_base',
          quickReplies: await this.getRelatedQuickReplies(knowledgeResult.category)
        };
      }

      // Check for specific intents
      const intent = this.detectIntent(cleanMessage);
      if (intent) {
        return await this.handleIntent(intent, cleanMessage);
      }

      // Fallback response
      return {
        text: this.getFallbackResponse(),
        confidence: 0.3,
        type: 'fallback',
        suggestions: await this.getSuggestions(),
        quickReplies: await this.getQuickReplies('support')
      };
    } catch (error) {
      logger.error('Error generating response', error);
      return {
        text: "I'm sorry, I'm having trouble understanding right now. Please try again or contact support.",
        confidence: 0.1,
        type: 'error'
      };
    }
  }

  // Helper methods
  async addMessage(sessionId, senderType, messageText, knowledgeBaseId = null, confidence = null) {
    const query = `
      INSERT INTO chat_messages (session_id, sender_type, message_text, knowledge_base_id, confidence_score)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    
    const result = await this.pool.query(query, [sessionId, senderType, messageText, knowledgeBaseId, confidence]);
    return result.rows[0];
  }

  async updateSessionActivity(sessionId) {
    const query = `
      UPDATE chat_sessions 
      SET last_activity = CURRENT_TIMESTAMP 
      WHERE id = $1
    `;
    await this.pool.query(query, [sessionId]);
  }

  async logAnalytics(sessionId, userQuestion, response, responseTime) {
    const query = `
      INSERT INTO chat_analytics (session_id, question_category, user_question, bot_response_type, response_time_ms)
      VALUES ($1, $2, $3, $4, $5)
    `;
    
    await this.pool.query(query, [
      sessionId,
      response.category || 'unknown',
      userQuestion,
      response.type,
      responseTime
    ]);
  }

  isGreeting(message) {
    const greetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'start', 'begin'];
    return greetings.some(greeting => message.includes(greeting));
  }

  detectIntent(message) {
    const intents = {
      'transaction': ['transaction', 'add money', 'send money', 'transfer', 'payment'],
      'rates': ['exchange rate', 'currency rate', 'rate', 'price', 'current rate'],
      'reports': ['report', 'statement', 'summary', 'export', 'download'],
      'account': ['profile', 'account', 'settings', 'password', 'email'],
      'help': ['help', 'support', 'problem', 'issue', 'not working']
    };

    for (const [intent, keywords] of Object.entries(intents)) {
      if (keywords.some(keyword => message.includes(keyword))) {
        return intent;
      }
    }
    return null;
  }

  async handleIntent(intent, message) {
    const intentResponses = {
      'transaction': {
        text: "I can help you with transactions! You can add new transactions from the Transactions page. For amounts over the limit, you'll need email verification. Would you like me to guide you through the process?",
        quickReplies: await this.getQuickReplies('transactions')
      },
      'rates': {
        text: "Our exchange rates are updated in real-time. You can view current rates on your dashboard. We support major currency pairs like USD, EUR, GBP, JPY, and many others. Which currency pair are you interested in?",
        quickReplies: await this.getQuickReplies('rates')
      },
      'reports': {
        text: "You can generate various reports from the Reports section including transaction summaries and profit/loss statements. Reports can be exported in PDF or Excel format. What type of report do you need?",
        quickReplies: await this.getQuickReplies('reports')
      },
      'account': {
        text: "I can help with account-related questions. You can update your profile, change passwords, and manage settings from your account page. What would you like to know?",
        quickReplies: await this.getQuickReplies('account')
      },
      'help': {
        text: "I'm here to help! You can ask me about transactions, exchange rates, reports, account settings, or any other features of Forex CMS. What specific issue are you facing?",
        quickReplies: await this.getQuickReplies('support')
      }
    };

    return {
      ...intentResponses[intent],
      confidence: 0.8,
      type: 'intent'
    };
  }

  getWelcomeMessage() {
    return "Hello! Welcome to Forex CMS Support. I'm here to help you with any questions about our platform. You can ask me about transactions, exchange rates, reports, account settings, or any other features. How can I assist you today?";
  }

  getGreetingResponse() {
    const responses = [
      "Hello! How can I help you with Forex CMS today?",
      "Hi there! What can I assist you with?",
      "Welcome! I'm here to help with any questions about our platform.",
      "Hello! Feel free to ask me anything about Forex CMS."
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  getFallbackResponse() {
    return "I'm not sure I understand that question. Could you please rephrase it or try asking about transactions, exchange rates, reports, or account settings? You can also contact our support team for more detailed assistance.";
  }

  async getQuickReplies(category) {
    try {
      const query = `
        SELECT title, response_text 
        FROM quick_replies 
        WHERE category = $1 AND is_active = true 
        ORDER BY order_index
      `;
      const result = await this.pool.query(query, [category]);
      return result.rows;
    } catch (error) {
      logger.error('Error getting quick replies', error);
      return [];
    }
  }

  async getRelatedQuickReplies(category) {
    return await this.getQuickReplies(category);
  }

  async getSuggestions() {
    return [
      "How do I add a transaction?",
      "What are the current exchange rates?",
      "How do I generate a report?",
      "How do I contact support?"
    ];
  }
}

module.exports = new ChatController();