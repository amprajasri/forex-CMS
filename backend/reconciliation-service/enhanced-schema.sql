-- Database schema for Enhanced Reconciliation Service

-- Create transaction_verifications table
CREATE TABLE IF NOT EXISTS transaction_verifications (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    verification_type VARCHAR(50) NOT NULL, -- 'large_payment', 'suspicious_activity', 'fraud_alert'
    verification_token VARCHAR(255) UNIQUE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    card_limit DECIMAL(15,2),
    percentage_of_limit DECIMAL(5,2),
    status VARCHAR(20) DEFAULT 'PENDING', -- 'PENDING', 'VERIFIED', 'DENIED', 'EXPIRED'
    verification_method VARCHAR(20) DEFAULT 'EMAIL', -- 'EMAIL', 'SMS', 'PHONE'
    requested_at TIMESTAMP DEFAULT NOW(),
    verified_at TIMESTAMP,
    expires_at TIMESTAMP,
    verification_attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    verification_data JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create fraud_detection_rules table
CREATE TABLE IF NOT EXISTS fraud_detection_rules (
    id SERIAL PRIMARY KEY,
    rule_name VARCHAR(100) NOT NULL,
    rule_type VARCHAR(50) NOT NULL, -- 'velocity', 'amount', 'location', 'pattern', 'blacklist'
    conditions JSONB NOT NULL,
    risk_score INTEGER NOT NULL, -- 1-100
    action VARCHAR(20) NOT NULL, -- 'BLOCK', 'VERIFY', 'FLAG', 'MONITOR'
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create transaction_risk_scores table
CREATE TABLE IF NOT EXISTS transaction_risk_scores (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    total_risk_score INTEGER NOT NULL,
    risk_level VARCHAR(20) NOT NULL, -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
    triggered_rules JSONB DEFAULT '[]',
    risk_factors JSONB DEFAULT '{}',
    action_taken VARCHAR(50),
    reviewed_by INTEGER,
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create user_behavior_patterns table
CREATE TABLE IF NOT EXISTS user_behavior_patterns (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    pattern_type VARCHAR(50) NOT NULL, -- 'spending', 'frequency', 'location', 'time'
    pattern_data JSONB NOT NULL,
    confidence_score DECIMAL(3,2) DEFAULT 0.0, -- 0.0 to 1.0
    last_updated TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, pattern_type)
);

-- Create transaction_analytics table for tracking patterns
CREATE TABLE IF NOT EXISTS transaction_analytics (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    card_id INTEGER,
    analysis_date DATE NOT NULL,
    total_transactions INTEGER DEFAULT 0,
    total_amount DECIMAL(15,2) DEFAULT 0,
    avg_transaction_amount DECIMAL(15,2) DEFAULT 0,
    max_transaction_amount DECIMAL(15,2) DEFAULT 0,
    unique_merchants INTEGER DEFAULT 0,
    foreign_transactions INTEGER DEFAULT 0,
    night_transactions INTEGER DEFAULT 0,
    weekend_transactions INTEGER DEFAULT 0,
    analytics_data JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, card_id, analysis_date)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_user_id ON transaction_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_transaction_id ON transaction_verifications(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_token ON transaction_verifications(verification_token);
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_status ON transaction_verifications(status);
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_expires_at ON transaction_verifications(expires_at);

CREATE INDEX IF NOT EXISTS idx_fraud_detection_rules_type ON fraud_detection_rules(rule_type);
CREATE INDEX IF NOT EXISTS idx_fraud_detection_rules_active ON fraud_detection_rules(is_active);

CREATE INDEX IF NOT EXISTS idx_transaction_risk_scores_transaction_id ON transaction_risk_scores(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_risk_scores_user_id ON transaction_risk_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_transaction_risk_scores_risk_level ON transaction_risk_scores(risk_level);

CREATE INDEX IF NOT EXISTS idx_user_behavior_patterns_user_id ON user_behavior_patterns(user_id);
CREATE INDEX IF NOT EXISTS idx_user_behavior_patterns_type ON user_behavior_patterns(pattern_type);

CREATE INDEX IF NOT EXISTS idx_transaction_analytics_user_id ON transaction_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_transaction_analytics_date ON transaction_analytics(analysis_date);

-- Insert default fraud detection rules
INSERT INTO fraud_detection_rules (rule_name, rule_type, conditions, risk_score, action, is_active) VALUES 
('Large Transaction Amount', 'amount', 
 '{"min_amount": 1000, "currency": "USD", "percentage_of_limit": 50}', 
 60, 'VERIFY', true),
 
('High Velocity Transactions', 'velocity', 
 '{"max_transactions_per_hour": 5, "max_transactions_per_day": 20}', 
 70, 'FLAG', true),
 
('Unusual Time Pattern', 'pattern', 
 '{"night_hours": {"start": 23, "end": 6}, "max_night_transactions": 2}', 
 40, 'MONITOR', true),
 
('Multiple Failed Attempts', 'pattern', 
 '{"max_failed_attempts": 3, "time_window_minutes": 30}', 
 80, 'BLOCK', true),
 
('Foreign Country Transaction', 'location', 
 '{"check_user_location": true, "max_distance_km": 1000}', 
 50, 'VERIFY', true),
 
('Duplicate Transaction Pattern', 'pattern', 
 '{"same_amount_window_minutes": 10, "same_merchant_window_minutes": 5}', 
 60, 'FLAG', true);

-- Add foreign key constraints (uncomment if tables exist)
-- ALTER TABLE transaction_verifications ADD CONSTRAINT fk_transaction_verifications_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
-- ALTER TABLE transaction_verifications ADD CONSTRAINT fk_transaction_verifications_transaction_id FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE;
-- ALTER TABLE transaction_risk_scores ADD CONSTRAINT fk_transaction_risk_scores_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
-- ALTER TABLE transaction_risk_scores ADD CONSTRAINT fk_transaction_risk_scores_transaction_id FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE;
-- ALTER TABLE user_behavior_patterns ADD CONSTRAINT fk_user_behavior_patterns_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;