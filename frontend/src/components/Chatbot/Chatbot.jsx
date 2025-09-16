import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import io from 'socket.io-client';
import './Chatbot.css';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [quickReplies, setQuickReplies] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const { user, token } = useSelector(state => state.auth);
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const CHATBOT_SERVICE_URL = process.env.REACT_APP_CHATBOT_URL || 'http://localhost:5006';

  // Initialize socket connection
  useEffect(() => {
    if (user && token && isOpen) {
      socketRef.current = io(CHATBOT_SERVICE_URL, {
        auth: {
          token: token
        },
        transports: ['websocket']
      });

      socketRef.current.on('connect', () => {
        console.log('Connected to chatbot service');
        setIsConnected(true);
        socketRef.current.emit('join_user_room', user.id);
      });

      socketRef.current.on('disconnect', () => {
        console.log('Disconnected from chatbot service');
        setIsConnected(false);
      });

      socketRef.current.on('bot_response', (response) => {
        setIsLoading(false);
        setIsTyping(false);
        
        if (response.success) {
          const botMessage = {
            id: response.data.message.id,
            text: response.data.message.message_text,
            sender: 'bot',
            timestamp: new Date(),
            confidence: response.data.message.confidence_score
          };
          
          setMessages(prev => [...prev, botMessage]);
          
          if (response.data.quickReplies && response.data.quickReplies.length > 0) {
            setQuickReplies(response.data.quickReplies);
          }
        } else {
          const errorMessage = {
            id: Date.now(),
            text: response.message || 'Sorry, I encountered an error. Please try again.',
            sender: 'bot',
            timestamp: new Date(),
            isError: true
          };
          setMessages(prev => [...prev, errorMessage]);
        }
      });

      socketRef.current.on('typing_start', () => {
        setIsTyping(true);
      });

      socketRef.current.on('typing_stopped', () => {
        setIsTyping(false);
      });

      socketRef.current.on('error', (error) => {
        console.error('Socket error:', error);
        setIsLoading(false);
        setIsTyping(false);
      });

      return () => {
        if (socketRef.current) {
          socketRef.current.disconnect();
        }
      };
    }
  }, [user, token, isOpen, CHATBOT_SERVICE_URL]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Initialize chat session when opening
  useEffect(() => {
    const initSession = async () => {
      if (isOpen && user && token && !sessionId) {
        try {
          const response = await fetch(`${CHATBOT_SERVICE_URL}/api/chat/session`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              sessionName: 'Chat Session'
            })
          });

          const data = await response.json();
          
          if (data.success) {
            setSessionId(data.data.session.id);
            
            // Add welcome message
            const welcomeMessage = {
              id: Date.now(),
              text: data.data.welcomeMessage,
              sender: 'bot',
              timestamp: new Date()
            };
            setMessages([welcomeMessage]);
          }
        } catch (error) {
          console.error('Failed to initialize chat session:', error);
        }
      }
    };

    initSession();
  }, [isOpen, user, token, sessionId, CHATBOT_SERVICE_URL]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async (messageText = null) => {
    const text = messageText || inputMessage.trim();
    if (!text || !sessionId || isLoading) return;

    const userMessage = {
      id: Date.now(),
      text: text,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setQuickReplies([]);
    setIsLoading(true);

    // Send via socket for real-time response
    if (socketRef.current && isConnected) {
      socketRef.current.emit('chat_message', {
        sessionId,
        message: text,
        userId: user.id
      });
    } else {
      // Fallback to HTTP API
      try {
        const response = await fetch(`${CHATBOT_SERVICE_URL}/api/chat/message`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            sessionId,
            message: text
          })
        });

        const data = await response.json();
        setIsLoading(false);

        if (data.success) {
          const botMessage = {
            id: data.data.message.id,
            text: data.data.message.message_text,
            sender: 'bot',
            timestamp: new Date(),
            confidence: data.data.message.confidence_score
          };
          
          setMessages(prev => [...prev, botMessage]);
          
          if (data.data.quickReplies && data.data.quickReplies.length > 0) {
            setQuickReplies(data.data.quickReplies);
          }
        }
      } catch (error) {
        console.error('Failed to send message:', error);
        setIsLoading(false);
      }
    }
  };

  const handleInputChange = (e) => {
    setInputMessage(e.target.value);
    
    // Send typing indicator
    if (socketRef.current && isConnected) {
      socketRef.current.emit('typing_start', { userId: user.id });
      
      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Set timeout to stop typing indicator
      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current.emit('typing_stop', { userId: user.id });
      }, 1000);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const toggleChatbot = () => {
    setIsOpen(!isOpen);
  };

  const handleQuickReply = (reply) => {
    sendMessage(reply.response_text);
  };

  const rateMessage = async (messageId, isHelpful) => {
    try {
      await fetch(`${CHATBOT_SERVICE_URL}/api/chat/message/${messageId}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          isHelpful
        })
      });
    } catch (error) {
      console.error('Failed to rate message:', error);
    }
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  // Don't render if user is not logged in
  if (!user || !token) {
    console.log('Chatbot - Not rendering: Missing user or token', { user: !!user, token: !!token });
    return null;
  }

  console.log('Chatbot - Rendering component', { user: !!user, token: !!token, isOpen });

  return (
    <div className="chatbot-container">
      {/* Chat Button */}
      <button 
        className={`chatbot-toggle ${isOpen ? 'open' : ''}`}
        onClick={toggleChatbot}
        aria-label="Toggle chatbot"
      >
        {isOpen ? (
          <i className="fas fa-times"></i>
        ) : (
          <i className="fas fa-comments"></i>
        )}
        {!isOpen && (
          <div className="chat-badge">
            <i className="fas fa-robot"></i>
          </div>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="chatbot-window">
          {/* Header */}
          <div className="chatbot-header">
            <div className="chatbot-title">
              <i className="fas fa-robot"></i>
              <span>Forex CMS Assistant</span>
              <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
                <span className="status-dot"></span>
                {isConnected ? 'Online' : 'Offline'}
              </div>
            </div>
            <button 
              className="close-btn"
              onClick={toggleChatbot}
              aria-label="Close chatbot"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>

          {/* Messages Area */}
          <div className="chatbot-messages">
            {messages.map((message) => (
              <div 
                key={message.id} 
                className={`message ${message.sender} ${message.isError ? 'error' : ''}`}
              >
                <div className="message-content">
                  <div className="message-text">{message.text}</div>
                  <div className="message-time">
                    {formatTimestamp(message.timestamp)}
                    {message.confidence && (
                      <span className="confidence-score">
                        {Math.round(message.confidence * 100)}%
                      </span>
                    )}
                  </div>
                </div>
                
                {/* Rating buttons for bot messages */}
                {message.sender === 'bot' && !message.isError && (
                  <div className="message-actions">
                    <button 
                      className="rate-btn helpful"
                      onClick={() => rateMessage(message.id, true)}
                      title="Helpful"
                    >
                      <i className="fas fa-thumbs-up"></i>
                    </button>
                    <button 
                      className="rate-btn not-helpful"
                      onClick={() => rateMessage(message.id, false)}
                      title="Not helpful"
                    >
                      <i className="fas fa-thumbs-down"></i>
                    </button>
                  </div>
                )}
              </div>
            ))}

            {/* Typing indicator */}
            {isTyping && (
              <div className="message bot typing">
                <div className="message-content">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}

            {/* Loading indicator */}
            {isLoading && (
              <div className="message bot loading">
                <div className="message-content">
                  <div className="loading-text">Processing your message...</div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Replies */}
          {quickReplies.length > 0 && (
            <div className="quick-replies">
              <div className="quick-replies-title">Quick replies:</div>
              <div className="quick-replies-list">
                {quickReplies.map((reply, index) => (
                  <button
                    key={index}
                    className="quick-reply-btn"
                    onClick={() => handleQuickReply(reply)}
                  >
                    {reply.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="chatbot-input">
            <div className="input-container">
              <textarea
                value={inputMessage}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                rows="1"
                disabled={isLoading}
                className="message-input"
              />
              <button 
                onClick={() => sendMessage()}
                disabled={!inputMessage.trim() || isLoading}
                className="send-btn"
                aria-label="Send message"
              >
                {isLoading ? (
                  <i className="fas fa-spinner fa-spin"></i>
                ) : (
                  <i className="fas fa-paper-plane"></i>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot;