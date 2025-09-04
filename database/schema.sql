-- Forex Card Management System Database Schema
-- Version: 2.0 - Simplified Structure
-- Author: Development Team
-- Database: PostgreSQL 15+

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Set timezone
SET timezone = 'UTC';

-- ===================== USERS =====================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ===================== CURRENCIES =====================
CREATE TABLE IF NOT EXISTS currencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code CHAR(3) UNIQUE NOT NULL, -- e.g., USD, INR
    name VARCHAR(50) NOT NULL,
    symbol VARCHAR(10),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ===================== ACCOUNTS =====================
CREATE TABLE IF NOT EXISTS accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    balance NUMERIC(15,2) DEFAULT 0.00 CHECK (balance >= 0),
    currency_id UUID NOT NULL REFERENCES currencies(id),
    account_type VARCHAR(20) DEFAULT 'WALLET' CHECK (account_type IN ('WALLET', 'CARD')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, currency_id, account_type)
);

-- ===================== TRANSACTIONS =====================
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('DEPOSIT','WITHDRAWAL','TRANSFER','EXCHANGE','LOAD','FEE')),
    amount NUMERIC(15,2) NOT NULL CHECK (amount > 0),
    currency_id UUID NOT NULL REFERENCES currencies(id),
    exchange_rate NUMERIC(15,6),
    converted_amount NUMERIC(15,2),
    converted_currency_id UUID REFERENCES currencies(id),
    reference_number VARCHAR(100) UNIQUE,
    description TEXT,
    merchant_name VARCHAR(255),
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING','COMPLETED','FAILED','CANCELLED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ===================== EXCHANGE RATES =====================
CREATE TABLE IF NOT EXISTS exchange_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    base_currency_id UUID NOT NULL REFERENCES currencies(id),
    target_currency_id UUID NOT NULL REFERENCES currencies(id),
    rate NUMERIC(15,6) NOT NULL CHECK (rate > 0),
    source VARCHAR(50) DEFAULT 'ExchangeRate-API',
    is_current BOOLEAN DEFAULT false,
    rate_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(base_currency_id, target_currency_id, rate_date, source)
);

-- ===================== CARDS =====================
CREATE TABLE IF NOT EXISTS cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_number VARCHAR(20) UNIQUE NOT NULL,
    card_type VARCHAR(50) DEFAULT 'PREPAID',
    bank_name VARCHAR(100),
    expiry_date DATE NOT NULL,
    cvv_hash VARCHAR(255), -- Store hashed CVV for security
    is_active BOOLEAN DEFAULT true,
    is_blocked BOOLEAN DEFAULT false,
    daily_limit NUMERIC(15,2) DEFAULT 10000.00,
    monthly_limit NUMERIC(15,2) DEFAULT 100000.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_expiry_future CHECK (expiry_date > CURRENT_DATE)
);

-- ===================== CARD BALANCES =====================
CREATE TABLE IF NOT EXISTS card_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    currency_id UUID NOT NULL REFERENCES currencies(id),
    available_balance NUMERIC(15,2) DEFAULT 0.00 CHECK (available_balance >= 0),
    blocked_balance NUMERIC(15,2) DEFAULT 0.00 CHECK (blocked_balance >= 0),
    last_transaction_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(card_id, currency_id)
);

-- ===================== AUDIT LOGS =====================
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(255) NOT NULL,
    resource_type VARCHAR(50), -- USER, TRANSACTION, CARD, etc.
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address VARCHAR(50),
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ===================== USER ALERTS =====================
CREATE TABLE IF NOT EXISTS user_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alert_type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    severity VARCHAR(20) DEFAULT 'INFO' CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL')),
    related_transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ===================== PERFORMANCE INDEXES =====================
-- Users
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);

-- Accounts
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_accounts_currency ON accounts(currency_id);
CREATE INDEX IF NOT EXISTS idx_accounts_type ON accounts(account_type);

-- Transactions
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_reference ON transactions(reference_number);

-- Exchange Rates
CREATE INDEX IF NOT EXISTS idx_exchange_rates_currencies ON exchange_rates(base_currency_id, target_currency_id);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_current ON exchange_rates(is_current);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_date ON exchange_rates(rate_date);

-- Cards
CREATE INDEX IF NOT EXISTS idx_cards_user_id ON cards(user_id);
CREATE INDEX IF NOT EXISTS idx_cards_number ON cards(card_number);
CREATE INDEX IF NOT EXISTS idx_cards_active ON cards(is_active);

-- Card Balances
CREATE INDEX IF NOT EXISTS idx_card_balances_card ON card_balances(card_id);
CREATE INDEX IF NOT EXISTS idx_card_balances_currency ON card_balances(currency_id);

-- Audit Logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_date ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

-- User Alerts
CREATE INDEX IF NOT EXISTS idx_user_alerts_user ON user_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_alerts_read ON user_alerts(is_read);

-- ===================== TRIGGERS FOR AUTO-TIMESTAMPS =====================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- Apply triggers to tables with updated_at columns
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_accounts_updated_at 
    BEFORE UPDATE ON accounts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at 
    BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exchange_rates_updated_at 
    BEFORE UPDATE ON exchange_rates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cards_updated_at 
    BEFORE UPDATE ON cards
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_card_balances_updated_at 
    BEFORE UPDATE ON card_balances
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===================== DEFAULT DATA =====================
-- Insert default currencies
INSERT INTO currencies (code, name, symbol, is_active) VALUES
('USD', 'US Dollar', '$', true),
('EUR', 'Euro', '€', true),
('GBP', 'British Pound', '£', true),
('JPY', 'Japanese Yen', '¥', true),
('AUD', 'Australian Dollar', 'A$', true),
('CAD', 'Canadian Dollar', 'C$', true),
('CHF', 'Swiss Franc', 'CHF', true),
('CNY', 'Chinese Yuan', '¥', true),
('INR', 'Indian Rupee', '₹', true),
('SGD', 'Singapore Dollar', 'S$', true),
('HKD', 'Hong Kong Dollar', 'HK$', true),
('NZD', 'New Zealand Dollar', 'NZ$', true),
('SEK', 'Swedish Krona', 'kr', true),
('NOK', 'Norwegian Krone', 'kr', true),
('MXN', 'Mexican Peso', '$', true),
('BRL', 'Brazilian Real', 'R$', true),
('RUB', 'Russian Ruble', '₽', true),
('KRW', 'South Korean Won', '₩', true),
('TRY', 'Turkish Lira', '₺', true),
('ZAR', 'South African Rand', 'R', true)
ON CONFLICT (code) DO NOTHING;

-- Create default admin user
-- Password: admin123 (hash: $2b$12$LQv3c1yqBwWFcDQfaAoMw.mFzm5bGYzLlGZp9C8YLJVHcK1qB8XVCC)
INSERT INTO users (email, password_hash, first_name, last_name, phone, role, email_verified) VALUES
('admin@forexcms.com', '$2b$12$LQv3c1yqBwWFcDQfaAoMw.mFzm5bGYzLlGZp9C8YLJVHcK1qB8XVCC', 'System', 'Administrator', '+1234567890', 'ADMIN', true)
ON CONFLICT (email) DO NOTHING;

-- Schema setup completed successfully
-- Tables: 9 core tables
-- Indexes: 20 performance indexes  
-- Triggers: 6 auto-timestamp triggers
-- Currencies: 20 major world currencies
-- Default admin user created
