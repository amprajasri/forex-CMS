-- Database schema for Alert Service

-- Create alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'transaction', 'balance', 'fraud', 'exchange_rate', 'system'
    priority VARCHAR(20) DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP,
    data JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create alert_rules table
CREATE TABLE IF NOT EXISTS alert_rules (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'transaction', 'balance', 'fraud', 'exchange_rate'
    conditions JSONB NOT NULL, -- JSON object with rule conditions
    actions JSONB NOT NULL, -- JSON array of actions to take
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create alert_tracking table to prevent duplicate alerts
CREATE TABLE IF NOT EXISTS alert_tracking (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    card_id INTEGER,
    alert_type VARCHAR(50) NOT NULL, -- 'spending_limit', 'card_expiry'
    alert_subtype VARCHAR(50), -- '50_percent', '90_percent', '100_percent', '30_days', '10_days', '1_day', 'expired'
    reference_id VARCHAR(255), -- card_id for expiry, spending period for limits
    sent_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_alerts_user_id ON alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at);
CREATE INDEX IF NOT EXISTS idx_alerts_is_read ON alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_alerts_type ON alerts(type);
CREATE INDEX IF NOT EXISTS idx_alerts_priority ON alerts(priority);

CREATE INDEX IF NOT EXISTS idx_alert_rules_user_id ON alert_rules(user_id);
CREATE INDEX IF NOT EXISTS idx_alert_rules_type ON alert_rules(type);
CREATE INDEX IF NOT EXISTS idx_alert_rules_is_active ON alert_rules(is_active);

CREATE INDEX IF NOT EXISTS idx_alert_tracking_user_id ON alert_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_alert_tracking_card_id ON alert_tracking(card_id);
CREATE INDEX IF NOT EXISTS idx_alert_tracking_type ON alert_tracking(alert_type);
CREATE INDEX IF NOT EXISTS idx_alert_tracking_reference ON alert_tracking(reference_id);

-- Add foreign key constraints (uncomment if users table exists)
-- ALTER TABLE alerts ADD CONSTRAINT fk_alerts_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
-- ALTER TABLE alert_rules ADD CONSTRAINT fk_alert_rules_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Insert some default alert rule examples
INSERT INTO alert_rules (user_id, name, type, conditions, actions, is_active) VALUES 
(1, 'Large Transaction Alert', 'transaction', 
 '{"amount_above": 1000, "currency": "USD"}',
 '[{"type": "notification", "title": "Large Transaction", "message": "Transaction over $1000 detected", "priority": "high"}]',
 true),
(1, 'Low Balance Warning', 'balance', 
 '{"low_balance": true, "low_balance_threshold": 100}',
 '[{"type": "notification", "title": "Low Balance", "message": "Your balance is below $100", "priority": "medium"}]',
 true),
(1, 'EUR Exchange Rate Alert', 'exchange_rate', 
 '{"currency": "EUR", "rate_above": 1.2}',
 '[{"type": "notification", "title": "EUR Rate Alert", "message": "EUR rate exceeded 1.2", "priority": "medium"}]',
 true)
ON CONFLICT DO NOTHING;
