-- Production Database Optimization Script
-- Comprehensive performance improvements for Forex CMS
-- Run this script after initial schema setup

BEGIN;

-- ===================== PERFORMANCE INDEXES =====================

-- Drop existing basic indexes first (they'll be replaced with optimized ones)
DROP INDEX IF EXISTS idx_users_email;
DROP INDEX IF EXISTS idx_users_role;
DROP INDEX IF EXISTS idx_users_active;
DROP INDEX IF EXISTS idx_accounts_user_id;
DROP INDEX IF EXISTS idx_accounts_currency;

-- Users Table Optimizations
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS idx_users_email_active 
    ON users(email) WHERE is_active = true;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_role_active 
    ON users(role, is_active) WHERE is_active = true;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_last_login 
    ON users(last_login DESC) WHERE last_login IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_created_at 
    ON users(created_at DESC);

-- Cards Table Optimizations  
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cards_user_active 
    ON cards(user_id) WHERE is_active = true AND is_blocked = false;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cards_number_hash 
    ON cards USING hash(card_number);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cards_expiry 
    ON cards(expiry_date) WHERE is_active = true;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cards_status 
    ON cards(is_active, is_blocked, user_id);

-- Transactions Table Optimizations (Critical for performance)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_account_date 
    ON transactions(account_id, created_at DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_user_date 
    ON transactions(account_id, created_at DESC, status) 
    WHERE status = 'COMPLETED';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_type_status 
    ON transactions(type, status, created_at DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_reference 
    ON transactions USING hash(reference_number) 
    WHERE reference_number IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_amount_range 
    ON transactions(amount DESC, created_at DESC) 
    WHERE status = 'COMPLETED';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_currency_date 
    ON transactions(currency_id, created_at DESC);

-- For reporting queries (currency distribution, spending analysis)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_transactions_reporting 
    ON transactions(account_id, currency_id, type, amount, created_at) 
    WHERE status = 'COMPLETED';

-- Card Balances Optimizations
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_card_balances_card_currency 
    ON card_balances(card_id, currency_id);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_card_balances_available 
    ON card_balances(available_balance DESC) 
    WHERE available_balance > 0;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_card_balances_last_transaction 
    ON card_balances(last_transaction_date DESC) 
    WHERE last_transaction_date IS NOT NULL;

-- Exchange Rates Optimizations
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_exchange_rates_current 
    ON exchange_rates(base_currency_id, target_currency_id, rate_date DESC) 
    WHERE is_current = true;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_exchange_rates_date_source 
    ON exchange_rates(rate_date DESC, source);

-- Audit Logs Optimizations (for compliance and monitoring)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_logs_user_date 
    ON audit_logs(user_id, created_at DESC) 
    WHERE user_id IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_logs_resource 
    ON audit_logs(resource_type, resource_id, created_at DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_logs_action_date 
    ON audit_logs(action, created_at DESC);

-- User Alerts Optimizations
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_alerts_unread 
    ON user_alerts(user_id, created_at DESC) 
    WHERE is_read = false;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_alerts_severity 
    ON user_alerts(severity, created_at DESC) 
    WHERE severity IN ('WARNING', 'CRITICAL');

-- ===================== COMPOSITE INDEXES FOR COMPLEX QUERIES =====================

-- For dashboard queries (user's recent transactions with balances)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_dashboard_user_activity 
    ON transactions(account_id, status, created_at DESC, type, amount, currency_id)
    WHERE status = 'COMPLETED';

-- For reporting service (currency distribution analysis)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reporting_currency_analysis 
    ON transactions(account_id, currency_id, type, amount, created_at)
    WHERE status = 'COMPLETED' AND type IN ('DEPOSIT', 'WITHDRAWAL', 'EXCHANGE');

-- For fraud detection (transaction patterns)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_fraud_detection 
    ON transactions(account_id, amount, type, created_at, merchant_name)
    WHERE status = 'COMPLETED' AND created_at > (CURRENT_TIMESTAMP - INTERVAL '30 days');

-- ===================== MATERIALIZED VIEWS FOR HEAVY QUERIES =====================

-- Currency Distribution Summary (updated daily)
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_currency_distribution AS
SELECT 
    c.user_id,
    t.currency_id,
    curr.code as currency_code,
    curr.name as currency_name,
    COUNT(*) as transaction_count,
    SUM(t.amount) as total_amount,
    AVG(t.amount) as avg_amount,
    MAX(t.created_at) as last_transaction_date
FROM transactions t
JOIN cards c ON c.id = t.account_id
JOIN currencies curr ON curr.id = t.currency_id
WHERE t.status = 'COMPLETED'
    AND t.created_at > (CURRENT_TIMESTAMP - INTERVAL '90 days')
GROUP BY c.user_id, t.currency_id, curr.code, curr.name;

CREATE UNIQUE INDEX ON mv_currency_distribution(user_id, currency_id);
CREATE INDEX ON mv_currency_distribution(user_id, total_amount DESC);

-- Monthly Spending Summary
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_monthly_spending AS
SELECT 
    c.user_id,
    DATE_TRUNC('month', t.created_at) as month,
    t.currency_id,
    curr.code as currency_code,
    SUM(t.amount) as total_spent,
    COUNT(*) as transaction_count,
    AVG(t.amount) as avg_transaction_amount
FROM transactions t
JOIN cards c ON c.id = t.account_id
JOIN currencies curr ON curr.id = t.currency_id
WHERE t.status = 'COMPLETED'
    AND t.type IN ('WITHDRAWAL', 'TRANSFER', 'FEE')
    AND t.created_at > (CURRENT_TIMESTAMP - INTERVAL '12 months')
GROUP BY c.user_id, DATE_TRUNC('month', t.created_at), t.currency_id, curr.code;

CREATE UNIQUE INDEX ON mv_monthly_spending(user_id, month, currency_id);
CREATE INDEX ON mv_monthly_spending(user_id, month DESC);

-- User Account Summary (real-time alternative to heavy joins)
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_user_account_summary AS
SELECT 
    u.id as user_id,
    u.email,
    u.first_name,
    u.last_name,
    COUNT(DISTINCT c.id) as active_cards,
    COUNT(DISTINCT cb.currency_id) as currencies_used,
    SUM(cb.available_balance) as total_balance_usd_equivalent,
    MAX(c.created_at) as latest_card_date,
    MAX(cb.last_transaction_date) as latest_transaction_date
FROM users u
LEFT JOIN cards c ON c.user_id = u.id AND c.is_active = true
LEFT JOIN card_balances cb ON cb.card_id = c.id
WHERE u.is_active = true
GROUP BY u.id, u.email, u.first_name, u.last_name;

CREATE UNIQUE INDEX ON mv_user_account_summary(user_id);
CREATE INDEX ON mv_user_account_summary(email);

-- ===================== STORED PROCEDURES FOR COMMON OPERATIONS =====================

-- Efficiently get user's transaction history with pagination
CREATE OR REPLACE FUNCTION get_user_transactions(
    p_user_id UUID,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0,
    p_currency_filter UUID DEFAULT NULL,
    p_type_filter VARCHAR DEFAULT NULL,
    p_date_from TIMESTAMP DEFAULT NULL,
    p_date_to TIMESTAMP DEFAULT NULL
)
RETURNS TABLE (
    transaction_id UUID,
    card_id UUID,
    transaction_type VARCHAR,
    amount NUMERIC,
    currency_code CHAR,
    reference_number VARCHAR,
    description TEXT,
    merchant_name VARCHAR,
    status VARCHAR,
    created_at TIMESTAMP WITH TIME ZONE
) 
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.id,
        t.account_id,
        t.type,
        t.amount,
        curr.code,
        t.reference_number,
        t.description,
        t.merchant_name,
        t.status,
        t.created_at
    FROM transactions t
    JOIN cards c ON c.id = t.account_id
    JOIN currencies curr ON curr.id = t.currency_id
    WHERE c.user_id = p_user_id
        AND (p_currency_filter IS NULL OR t.currency_id = p_currency_filter)
        AND (p_type_filter IS NULL OR t.type = p_type_filter)
        AND (p_date_from IS NULL OR t.created_at >= p_date_from)
        AND (p_date_to IS NULL OR t.created_at <= p_date_to)
    ORDER BY t.created_at DESC
    LIMIT p_limit OFFSET p_offset;
END;
$$;

-- Get currency distribution for user (optimized for reports)
CREATE OR REPLACE FUNCTION get_user_currency_distribution(
    p_user_id UUID,
    p_days_back INTEGER DEFAULT 90
)
RETURNS TABLE (
    currency_id UUID,
    currency_code CHAR,
    currency_name VARCHAR,
    transaction_count BIGINT,
    total_amount NUMERIC,
    percentage NUMERIC
) 
LANGUAGE plpgsql
AS $$
DECLARE
    total_transactions BIGINT;
    total_amount_sum NUMERIC;
BEGIN
    -- Get totals first
    SELECT COUNT(*), SUM(t.amount) 
    INTO total_transactions, total_amount_sum
    FROM transactions t
    JOIN cards c ON c.id = t.account_id
    WHERE c.user_id = p_user_id
        AND t.status = 'COMPLETED'
        AND t.created_at > (CURRENT_TIMESTAMP - (p_days_back || ' days')::INTERVAL);
    
    -- Avoid division by zero
    IF total_transactions = 0 OR total_amount_sum = 0 THEN
        RETURN;
    END IF;
    
    RETURN QUERY
    SELECT 
        t.currency_id,
        curr.code,
        curr.name,
        COUNT(*) as transaction_count,
        SUM(t.amount) as total_amount,
        ROUND((SUM(t.amount) / total_amount_sum * 100), 2) as percentage
    FROM transactions t
    JOIN cards c ON c.id = t.account_id
    JOIN currencies curr ON curr.id = t.currency_id
    WHERE c.user_id = p_user_id
        AND t.status = 'COMPLETED'
        AND t.created_at > (CURRENT_TIMESTAMP - (p_days_back || ' days')::INTERVAL)
    GROUP BY t.currency_id, curr.code, curr.name
    ORDER BY SUM(t.amount) DESC;
END;
$$;

-- ===================== AUTOMATIC MAINTENANCE =====================

-- Function to refresh materialized views
CREATE OR REPLACE FUNCTION refresh_reporting_views()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_currency_distribution;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_spending;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_user_account_summary;
    
    -- Log the refresh
    INSERT INTO audit_logs (action, resource_type, new_values)
    VALUES ('MATERIALIZED_VIEW_REFRESH', 'SYSTEM', '{"timestamp": "' || CURRENT_TIMESTAMP || '"}');
END;
$$;

-- ===================== PERFORMANCE SETTINGS =====================

-- Connection pooling recommendations (for application config)
-- max_connections = 200 (adjust based on your server)
-- shared_buffers = 256MB (25% of RAM)
-- effective_cache_size = 1GB (75% of RAM)
-- work_mem = 4MB
-- maintenance_work_mem = 64MB
-- checkpoint_completion_target = 0.9
-- wal_buffers = 16MB
-- default_statistics_target = 100

-- Set some session-level optimizations
SET work_mem = '8MB';
SET random_page_cost = 1.1;  -- For SSD storage
SET effective_io_concurrency = 200;  -- For SSD storage

-- ===================== TABLE MAINTENANCE =====================

-- Update table statistics for better query planning
ANALYZE users;
ANALYZE cards;
ANALYZE transactions;
ANALYZE card_balances;
ANALYZE exchange_rates;
ANALYZE audit_logs;
ANALYZE user_alerts;

COMMIT;

-- ===================== POST-DEPLOYMENT NOTES =====================
/*
1. Schedule materialized view refresh:
   - Run refresh_reporting_views() daily at 2 AM
   - Consider more frequent refresh for high-volume systems

2. Monitor index usage:
   - Use pg_stat_user_indexes to track index usage
   - Drop unused indexes to save space and maintenance overhead

3. Regular maintenance:
   - VACUUM ANALYZE weekly
   - REINDEX monthly
   - Monitor table bloat

4. Performance monitoring:
   - Enable pg_stat_statements extension
   - Monitor slow queries (> 100ms)
   - Set up alerts for connection pool exhaustion

5. Backup considerations:
   - Point-in-time recovery setup
   - Test restore procedures
   - Archive older audit_logs data

6. Connection pooling:
   - Use PgBouncer or similar
   - Configure pool sizes based on service requirements
   - Monitor connection usage patterns
*/