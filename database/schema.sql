-- Forex Card Management System Database Schema
-- Version: 1.1
-- Author: Development Team
-- Database: PostgreSQL 15+

-- Create database (run this manually if needed)
-- CREATE DATABASE forex_cms;

-- Connect to the database and run the following:

-- Extensions (PostgreSQL specific)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- Set timezone
SET timezone = 'UTC';

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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

-- Currencies table (moved up due to dependencies)
CREATE TABLE IF NOT EXISTS currencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(3) UNIQUE NOT NULL, -- USD, EUR, GBP, etc.
    name VARCHAR(100) NOT NULL,
    symbol VARCHAR(10),
    decimal_places INTEGER DEFAULT 2,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Forex cards table
CREATE TABLE IF NOT EXISTS forex_cards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_number VARCHAR(20) UNIQUE NOT NULL,
    card_type VARCHAR(50) NOT NULL,
    bank_name VARCHAR(100) NOT NULL,
    issue_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    cvv_hash VARCHAR(255), -- Store encrypted CVV if needed
    is_active BOOLEAN DEFAULT true,
    is_blocked BOOLEAN DEFAULT false,
    daily_limit DECIMAL(15, 2),
    monthly_limit DECIMAL(15, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_expiry_after_issue CHECK (expiry_date > issue_date)
);

-- Currencies table
CREATE TABLE currencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(3) UNIQUE NOT NULL, -- USD, EUR, GBP, etc.
    name VARCHAR(100) NOT NULL,
    symbol VARCHAR(10),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Card balances table (tracks balance per currency per card)
CREATE TABLE IF NOT EXISTS card_balances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    card_id UUID NOT NULL REFERENCES forex_cards(id) ON DELETE CASCADE,
    currency_id UUID NOT NULL REFERENCES currencies(id),
    available_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00 CHECK (available_balance >= 0),
    blocked_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00 CHECK (blocked_balance >= 0),
    total_balance DECIMAL(15, 2) GENERATED ALWAYS AS (available_balance + blocked_balance) STORED,
    last_transaction_date TIMESTAMP WITH TIME ZONE,
    minimum_balance DECIMAL(15, 2) DEFAULT 0.00,
    maximum_balance DECIMAL(15, 2) DEFAULT 999999.99,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(card_id, currency_id)
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_id UUID NOT NULL REFERENCES forex_cards(id) ON DELETE CASCADE,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('DEBIT', 'CREDIT', 'LOAD', 'WITHDRAWAL', 'REFUND', 'FEE')),
    amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
    currency_id UUID NOT NULL REFERENCES currencies(id),
    exchange_rate DECIMAL(10, 6),
    converted_amount DECIMAL(15, 2),
    converted_currency_id UUID REFERENCES currencies(id),
    merchant_name VARCHAR(255),
    merchant_category VARCHAR(100),
    merchant_country VARCHAR(3), -- ISO country code
    transaction_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    settlement_date TIMESTAMP WITH TIME ZONE,
    authorization_code VARCHAR(50),
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED', 'REVERSED', 'CANCELLED')),
    reference_number VARCHAR(100) UNIQUE,
    bank_reference VARCHAR(100),
    description TEXT,
    location VARCHAR(255),
    mcc_code VARCHAR(4), -- Merchant Category Code
    is_reconciled BOOLEAN DEFAULT false,
    fraud_score DECIMAL(3, 2), -- 0.00 to 1.00
    metadata JSONB, -- Store additional transaction data
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Exchange rates table (historical and current rates)
CREATE TABLE IF NOT EXISTS exchange_rates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    from_currency_id UUID NOT NULL REFERENCES currencies(id),
    to_currency_id UUID NOT NULL REFERENCES currencies(id),
    rate DECIMAL(12, 8) NOT NULL CHECK (rate > 0),
    bid_rate DECIMAL(12, 8),
    ask_rate DECIMAL(12, 8),
    mid_rate DECIMAL(12, 8),
    rate_date DATE NOT NULL,
    rate_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    source VARCHAR(50) NOT NULL DEFAULT 'ExchangeRate-API', -- API source name
    provider_id VARCHAR(100), -- External provider reference
    is_current BOOLEAN DEFAULT false,
    spread DECIMAL(5, 4), -- Bid-ask spread
    volatility DECIMAL(5, 4), -- Rate volatility indicator
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(from_currency_id, to_currency_id, rate_date, source)
);

-- Reconciliation reports table
CREATE TABLE IF NOT EXISTS reconciliation_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    batch_id VARCHAR(100) UNIQUE,
    report_date DATE NOT NULL,
    report_period_start DATE,
    report_period_end DATE,
    total_transactions INTEGER DEFAULT 0 CHECK (total_transactions >= 0),
    matched_transactions INTEGER DEFAULT 0 CHECK (matched_transactions >= 0),
    unmatched_transactions INTEGER DEFAULT 0 CHECK (unmatched_transactions >= 0),
    disputed_transactions INTEGER DEFAULT 0 CHECK (disputed_transactions >= 0),
    total_amount DECIMAL(15, 2) DEFAULT 0.00,
    matched_amount DECIMAL(15, 2) DEFAULT 0.00,
    unmatched_amount DECIMAL(15, 2) DEFAULT 0.00,
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'CANCELLED')),
    file_path TEXT,
    file_name VARCHAR(255),
    file_size BIGINT,
    processing_time INTERVAL,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- User alerts/notifications table
CREATE TABLE IF NOT EXISTS user_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alert_type VARCHAR(50) NOT NULL, -- FRAUD_DETECTION, LARGE_TRANSACTION, BALANCE_LOW, etc.
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    is_dismissed BOOLEAN DEFAULT false,
    severity VARCHAR(20) DEFAULT 'INFO' CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL', 'SUCCESS')),
    category VARCHAR(50) DEFAULT 'GENERAL', -- SECURITY, TRANSACTION, SYSTEM, ACCOUNT, etc.
    related_transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL,
    related_card_id UUID REFERENCES forex_cards(id) ON DELETE SET NULL,
    action_required BOOLEAN DEFAULT false,
    expires_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB, -- Additional alert data
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP WITH TIME ZONE,
    dismissed_at TIMESTAMP WITH TIME ZONE
);

-- Reports table (generated reports)
CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    report_type VARCHAR(50) NOT NULL, -- TRANSACTION_SUMMARY, MONTHLY_STATEMENT, etc.
    report_name VARCHAR(255) NOT NULL,
    report_description TEXT,
    file_path TEXT,
    file_name VARCHAR(255),
    file_type VARCHAR(10) NOT NULL CHECK (file_type IN ('PDF', 'CSV', 'XLSX', 'JSON', 'HTML')), -- PDF, CSV, XLSX
    file_size BIGINT,
    parameters JSONB, -- Store report parameters as JSON
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'GENERATING', 'COMPLETED', 'FAILED', 'EXPIRED')),
    generation_time INTERVAL,
    error_message TEXT,
    download_count INTEGER DEFAULT 0,
    expires_at TIMESTAMP WITH TIME ZONE,
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone_number);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

CREATE INDEX IF NOT EXISTS idx_forex_cards_user_id ON forex_cards(user_id);
CREATE INDEX IF NOT EXISTS idx_forex_cards_status ON forex_cards(status);
CREATE INDEX IF NOT EXISTS idx_forex_cards_number ON forex_cards(card_number);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_card_id ON transactions(card_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_transactions_amount ON transactions(amount);
CREATE INDEX IF NOT EXISTS idx_transactions_reference ON transactions(reference_number);
CREATE INDEX IF NOT EXISTS idx_transactions_reconciled ON transactions(is_reconciled);

CREATE INDEX IF NOT EXISTS idx_card_balances_card_currency ON card_balances(card_id, currency_id);
CREATE INDEX IF NOT EXISTS idx_card_balances_card_id ON card_balances(card_id);

CREATE INDEX IF NOT EXISTS idx_exchange_rates_currencies ON exchange_rates(from_currency_id, to_currency_id);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_date ON exchange_rates(rate_date);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_current ON exchange_rates(is_current);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_source ON exchange_rates(source);

CREATE INDEX IF NOT EXISTS idx_user_alerts_user_id ON user_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_alerts_read ON user_alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_user_alerts_severity ON user_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_user_alerts_type ON user_alerts(alert_type);

CREATE INDEX IF NOT EXISTS idx_reports_user_id ON reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_type ON reports(report_type);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);

CREATE INDEX IF NOT EXISTS idx_reconciliation_reports_date ON reconciliation_reports(report_date);
CREATE INDEX IF NOT EXISTS idx_reconciliation_reports_status ON reconciliation_reports(status);

-- Triggers for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- Create triggers for all tables with updated_at columns
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_forex_cards_updated_at 
    BEFORE UPDATE ON forex_cards
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_card_balances_updated_at 
    BEFORE UPDATE ON card_balances
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at 
    BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exchange_rates_updated_at 
    BEFORE UPDATE ON exchange_rates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reconciliation_reports_updated_at 
    BEFORE UPDATE ON reconciliation_reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reports_updated_at 
    BEFORE UPDATE ON reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default currencies (ON CONFLICT DO NOTHING for idempotency)
INSERT INTO currencies (code, name, symbol, is_active) VALUES
('USD', 'US Dollar', '$', true),
('EUR', 'Euro', '€', true),
('GBP', 'British Pound', '£', true),
('JPY', 'Japanese Yen', '¥', true),
('AUD', 'Australian Dollar', 'A$', true),
('CAD', 'Canadian Dollar', 'C$', true),
('CHF', 'Swiss Franc', 'CHF', true),
('CNY', 'Chinese Yuan', '¥', true),
('SEK', 'Swedish Krona', 'kr', true),
('NZD', 'New Zealand Dollar', 'NZ$', true),
('MXN', 'Mexican Peso', '$', true),
('SGD', 'Singapore Dollar', 'S$', true),
('HKD', 'Hong Kong Dollar', 'HK$', true),
('NOK', 'Norwegian Krone', 'kr', true),
('TRY', 'Turkish Lira', '₺', true),
('RUB', 'Russian Ruble', '₽', true),
('INR', 'Indian Rupee', '₹', true),
('BRL', 'Brazilian Real', 'R$', true),
('ZAR', 'South African Rand', 'R', true),
('KRW', 'South Korean Won', '₩', true),
('PLN', 'Polish Zloty', 'zł', true),
('THB', 'Thai Baht', '฿', true),
('MYR', 'Malaysian Ringgit', 'RM', true),
('IDR', 'Indonesian Rupiah', 'Rp', true),
('PHP', 'Philippine Peso', '₱', true)
ON CONFLICT (code) DO NOTHING;

-- Create initial admin user (password should be changed after first login)
-- Password: admin123 (hashed with bcrypt)
INSERT INTO users (email, password_hash, first_name, last_name, phone_number, status, role) VALUES
('admin@forexcms.com', '$2b$12$LQv3c1yqBwWFcDQfaAoMw.mFzm5bGYzLlGZp9C8YLJVHcK1qB8XVCC', 'System', 'Administrator', '+1234567890', 'ACTIVE', 'ADMIN')
ON CONFLICT (email) DO NOTHING;

-- Database schema setup completed
-- Total tables: 8 (users, forex_cards, currencies, card_balances, transactions, exchange_rates, reconciliation_reports, user_alerts, reports)
-- Total indexes: 23 performance optimization indexes
-- Total triggers: 7 automatic timestamp update triggers
-- Total currencies: 25 major world currencies pre-loaded
