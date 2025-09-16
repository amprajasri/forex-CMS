-- Chatbot Service Database Schema
-- This schema supports local knowledge base with website-specific information

-- Knowledge Base: Store website information and FAQs
CREATE TABLE knowledge_base (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category VARCHAR(100) NOT NULL, -- 'faq', 'features', 'help', 'transactions', 'rates', etc.
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    keywords TEXT[], -- Array of keywords for better matching
    priority INTEGER DEFAULT 1, -- Higher priority answers shown first
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Chat Sessions: Track user conversations
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    session_name VARCHAR(255) DEFAULT 'New Chat',
    status VARCHAR(20) DEFAULT 'active', -- 'active', 'closed', 'archived'
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Chat Messages: Store all conversation messages
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL,
    sender_type VARCHAR(10) NOT NULL, -- 'user', 'bot'
    message_text TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text', -- 'text', 'quick_reply', 'suggestion'
    knowledge_base_id UUID NULL, -- Reference to knowledge base if bot used KB
    confidence_score DECIMAL(3,2) NULL, -- How confident the bot was (0.00-1.00)
    is_helpful BOOLEAN NULL, -- User feedback on bot response
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (knowledge_base_id) REFERENCES knowledge_base(id) ON DELETE SET NULL
);

-- Chat Analytics: Track popular questions and user satisfaction
CREATE TABLE chat_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL,
    question_category VARCHAR(100),
    user_question TEXT,
    bot_response_type VARCHAR(50), -- 'knowledge_base', 'fallback', 'no_match'
    response_time_ms INTEGER,
    user_satisfaction INTEGER CHECK (user_satisfaction >= 1 AND user_satisfaction <= 5),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
);

-- Quick Replies: Predefined quick response options
CREATE TABLE quick_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    response_text TEXT NOT NULL,
    order_index INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better performance
CREATE INDEX idx_knowledge_base_category ON knowledge_base(category);
CREATE INDEX idx_knowledge_base_keywords ON knowledge_base USING GIN(keywords);
CREATE INDEX idx_knowledge_base_active ON knowledge_base(is_active);
CREATE INDEX idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX idx_chat_sessions_status ON chat_sessions(status);
CREATE INDEX idx_chat_messages_session_id ON chat_messages(session_id);
CREATE INDEX idx_chat_messages_sender_type ON chat_messages(sender_type);
CREATE INDEX idx_chat_messages_sent_at ON chat_messages(sent_at);
CREATE INDEX idx_chat_analytics_category ON chat_analytics(question_category);

-- Insert sample knowledge base data for Forex CMS
INSERT INTO knowledge_base (category, question, answer, keywords, priority) VALUES
-- General FAQ
('faq', 'What is Forex CMS?', 'Forex CMS is a comprehensive currency management system that allows you to track exchange rates, manage transactions, generate reports, and handle currency-related operations efficiently.', ARRAY['forex', 'cms', 'system', 'what is'], 5),
('faq', 'How do I get started?', 'To get started: 1) Create an account and verify your email 2) Set up your profile 3) Add your first transaction 4) Explore the dashboard features 5) Check real-time exchange rates', ARRAY['get started', 'how to start', 'begin', 'setup'], 5),

-- Transactions
('transactions', 'How do I add a new transaction?', 'To add a transaction: 1) Go to the Transactions page 2) Click "Add Transaction" 3) Fill in the amount, currency pair, and transaction type 4) For amounts over the limit, email verification is required 5) Submit the form', ARRAY['add transaction', 'new transaction', 'create transaction'], 4),
('transactions', 'What is the transaction limit?', 'Transactions over a certain limit require email verification for security purposes. You will receive a verification email that you need to confirm before the transaction is processed.', ARRAY['transaction limit', 'email verification', 'verification'], 4),
('transactions', 'How can I view my transaction history?', 'You can view your transaction history on the Transactions page. It shows all your past transactions with details like amount, currency pair, date, and status.', ARRAY['transaction history', 'view transactions', 'past transactions'], 3),

-- Exchange Rates
('rates', 'How often are exchange rates updated?', 'Exchange rates are updated in real-time using live market data. You can see the current rates on your dashboard and they refresh automatically.', ARRAY['exchange rates', 'rates update', 'real-time', 'live rates'], 4),
('rates', 'Which currencies are supported?', 'We support major currency pairs including USD, EUR, GBP, JPY, AUD, CAD, CHF, and many others. You can see all available currencies in the transaction form.', ARRAY['currencies', 'supported currencies', 'currency pairs'], 3),

-- Reports
('reports', 'How do I generate reports?', 'Go to the Reports section where you can generate various types of reports including transaction summaries, profit/loss statements, and currency exposure reports. Select your date range and report type.', ARRAY['reports', 'generate reports', 'statements'], 3),
('reports', 'Can I export reports?', 'Yes, you can export reports in PDF and Excel formats. Use the export buttons in the Reports section after generating your desired report.', ARRAY['export reports', 'pdf', 'excel', 'download'], 3),

-- Account & Profile
('account', 'How do I update my profile?', 'Go to your profile settings to update your personal information, contact details, and preferences. Make sure to verify any email changes.', ARRAY['profile', 'update profile', 'account settings'], 2),
('account', 'How do I change my password?', 'You can change your password in the account settings. You will need to enter your current password and then set a new one.', ARRAY['change password', 'password reset', 'security'], 3),

-- Technical Support
('support', 'I am having technical issues, what should I do?', 'For technical issues: 1) Try refreshing the page 2) Clear your browser cache 3) Check your internet connection 4) If the problem persists, contact our support team with details about the issue.', ARRAY['technical issues', 'problems', 'not working', 'bugs'], 3),
('support', 'How do I contact support?', 'You can contact our support team through this chat, or send an email with your issue details. We typically respond within 24 hours.', ARRAY['contact support', 'help', 'customer service'], 4);

-- Insert quick replies
INSERT INTO quick_replies (category, title, response_text, order_index) VALUES
('welcome', 'Getting Started', 'I can help you get started with Forex CMS. What would you like to know?', 1),
('transactions', 'Add Transaction', 'I can guide you through adding a new transaction. What do you need help with?', 2),
('rates', 'Exchange Rates', 'I can explain how our exchange rates work and how to view them.', 3),
('reports', 'Generate Reports', 'I can help you understand how to generate and export reports.', 4),
('support', 'Technical Help', 'I can assist with technical issues or connect you with our support team.', 5);