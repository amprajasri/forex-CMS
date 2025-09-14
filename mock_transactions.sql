-- Mock transaction data for account ID: 163fae0b-ab86-4926-96fb-6721cd7950c9
-- This will add 50 transactions over the last 30 days with various categories and amounts

-- First, let's make sure we have a card for this account
INSERT INTO cards (id, user_id, card_number, card_type, bank_name, expiry_date, cvv_hash, is_active, daily_limit, monthly_limit, created_at)
VALUES (
    '163fae0b-ab86-4926-96fb-6721cd7950c9',
    (SELECT id FROM users LIMIT 1), -- Use the first user's ID
    '4532123456789012',
    'DEBIT',
    'State Bank of India',
    '2027-12-31',
    '$2b$10$hashexamplefortesting123456',
    true,
    50000.00,
    500000.00,
    NOW() - INTERVAL '60 days'
) ON CONFLICT (id) DO UPDATE SET
    is_active = true,
    daily_limit = 50000.00,
    monthly_limit = 500000.00;

-- Add comprehensive mock transactions for the last 30 days
-- First, let's get the currency IDs we need
DO $$
DECLARE
    usd_currency_id UUID;
    inr_currency_id UUID;
BEGIN
    -- Get USD currency ID
    SELECT id INTO usd_currency_id FROM currencies WHERE code = 'USD' LIMIT 1;
    IF usd_currency_id IS NULL THEN
        INSERT INTO currencies (id, code, name, symbol, is_active) 
        VALUES (gen_random_uuid(), 'USD', 'US Dollar', '$', true)
        RETURNING id INTO usd_currency_id;
    END IF;
    
    -- Get INR currency ID  
    SELECT id INTO inr_currency_id FROM currencies WHERE code = 'INR' LIMIT 1;
    IF inr_currency_id IS NULL THEN
        INSERT INTO currencies (id, code, name, symbol, is_active) 
        VALUES (gen_random_uuid(), 'INR', 'Indian Rupee', '₹', true)
        RETURNING id INTO inr_currency_id;
    END IF;

    -- Now insert transactions with proper currency_id references
    INSERT INTO transactions (
        id, 
        account_id, 
        type, 
        amount, 
        currency_id,
        converted_currency_id,
        exchange_rate,
        converted_amount,
        description, 
        merchant_name,
        status, 
        created_at, 
        updated_at,
        card_id
    ) VALUES 

    -- Week 1 (Days 1-7) - USD transactions
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 89.99, usd_currency_id, usd_currency_id, 1.0, 89.99, 'Grocery Store Purchase', 'FreshMart Grocery', 'COMPLETED', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 45.50, usd_currency_id, usd_currency_id, 1.0, 45.50, 'Gas Station', 'Shell Gas Station', 'COMPLETED', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'DEPOSIT', 2500.00, usd_currency_id, usd_currency_id, 1.0, 2500.00, 'Salary Deposit', 'TechCorp Inc', 'COMPLETED', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 12.99, usd_currency_id, usd_currency_id, 1.0, 12.99, 'Netflix Subscription', 'Netflix', 'COMPLETED', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 155.75, usd_currency_id, usd_currency_id, 1.0, 155.75, 'Online Shopping - Amazon', 'Amazon', 'COMPLETED', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 67.25, usd_currency_id, usd_currency_id, 1.0, 67.25, 'Restaurant Dinner', 'Olive Garden', 'COMPLETED', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 25.00, usd_currency_id, usd_currency_id, 1.0, 25.00, 'Coffee Shop', 'Starbucks', 'COMPLETED', NOW() - INTERVAL '4 days', NOW() - INTERVAL '4 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 89.99, usd_currency_id, usd_currency_id, 1.0, 89.99, 'Utilities - Electric Bill', 'ConEd Electric', 'COMPLETED', NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 199.99, usd_currency_id, usd_currency_id, 1.0, 199.99, 'Clothing Store', 'H&M', 'COMPLETED', NOW() - INTERVAL '6 days', NOW() - INTERVAL '6 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 15.99, usd_currency_id, usd_currency_id, 1.0, 15.99, 'Spotify Premium', 'Spotify', 'COMPLETED', NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),

    -- Week 2 (Days 8-14)
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 125.50, usd_currency_id, usd_currency_id, 1.0, 125.50, 'Supermarket', 'Walmart', 'COMPLETED', NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 75.00, usd_currency_id, usd_currency_id, 1.0, 75.00, 'Pharmacy', 'CVS Pharmacy', 'COMPLETED', NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 350.00, usd_currency_id, usd_currency_id, 1.0, 350.00, 'Car Insurance', 'Geico Insurance', 'COMPLETED', NOW() - INTERVAL '9 days', NOW() - INTERVAL '9 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 42.50, usd_currency_id, usd_currency_id, 1.0, 42.50, 'Fast Food', 'McDonalds', 'COMPLETED', NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 89.99, usd_currency_id, usd_currency_id, 1.0, 89.99, 'Book Purchase', 'Barnes & Noble', 'COMPLETED', NOW() - INTERVAL '11 days', NOW() - INTERVAL '11 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'DEPOSIT', 50.00, usd_currency_id, usd_currency_id, 1.0, 50.00, 'Cashback Reward', 'Credit Card Cashback', 'COMPLETED', NOW() - INTERVAL '12 days', NOW() - INTERVAL '12 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),

    -- INR transactions
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 1250.50, inr_currency_id, inr_currency_id, 1.0, 1250.50, 'Indian Restaurant', 'Spice Palace', 'COMPLETED', NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 850.25, inr_currency_id, inr_currency_id, 1.0, 850.25, 'Local Market Shopping', 'Crawford Market', 'COMPLETED', NOW() - INTERVAL '12 days', NOW() - INTERVAL '12 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 2500.00, inr_currency_id, inr_currency_id, 1.0, 2500.00, 'Hotel Booking India', 'Taj Hotels', 'COMPLETED', NOW() - INTERVAL '18 days', NOW() - INTERVAL '18 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 1500.75, inr_currency_id, inr_currency_id, 1.0, 1500.75, 'Online Shopping India', 'Flipkart', 'COMPLETED', NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 950.50, inr_currency_id, inr_currency_id, 1.0, 950.50, 'Mobile Recharge', 'Jio Telecom', 'COMPLETED', NOW() - INTERVAL '15 days', NOW() - INTERVAL '15 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),

    -- More USD transactions
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 299.99, usd_currency_id, usd_currency_id, 1.0, 299.99, 'Electronics Store', 'Best Buy', 'COMPLETED', NOW() - INTERVAL '13 days', NOW() - INTERVAL '13 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 65.00, usd_currency_id, usd_currency_id, 1.0, 65.00, 'Gym Membership', 'Planet Fitness', 'COMPLETED', NOW() - INTERVAL '14 days', NOW() - INTERVAL '14 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),

    -- Week 3 (Days 15-21)
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'DEPOSIT', 2500.00, usd_currency_id, usd_currency_id, 1.0, 2500.00, 'Salary Deposit', 'TechCorp Inc', 'COMPLETED', NOW() - INTERVAL '15 days', NOW() - INTERVAL '15 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 125.75, usd_currency_id, usd_currency_id, 1.0, 125.75, 'Grocery Shopping', 'Whole Foods', 'COMPLETED', NOW() - INTERVAL '15 days', NOW() - INTERVAL '15 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 55.00, usd_currency_id, usd_currency_id, 1.0, 55.00, 'Movie Theater', 'AMC Theaters', 'COMPLETED', NOW() - INTERVAL '16 days', NOW() - INTERVAL '16 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 180.00, usd_currency_id, usd_currency_id, 1.0, 180.00, 'Home Depot', 'Home Depot', 'COMPLETED', NOW() - INTERVAL '17 days', NOW() - INTERVAL '17 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 35.50, usd_currency_id, usd_currency_id, 1.0, 35.50, 'Pizza Delivery', 'Dominos Pizza', 'COMPLETED', NOW() - INTERVAL '18 days', NOW() - INTERVAL '18 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 450.00, usd_currency_id, usd_currency_id, 1.0, 450.00, 'Rent Payment', 'Property Management', 'COMPLETED', NOW() - INTERVAL '19 days', NOW() - INTERVAL '19 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 28.99, usd_currency_id, usd_currency_id, 1.0, 28.99, 'Mobile Phone Bill', 'Verizon', 'COMPLETED', NOW() - INTERVAL '20 days', NOW() - INTERVAL '20 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 75.25, usd_currency_id, usd_currency_id, 1.0, 75.25, 'Hair Salon', 'SuperCuts', 'COMPLETED', NOW() - INTERVAL '21 days', NOW() - INTERVAL '21 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),

    -- Week 4 (Days 22-28)
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 95.50, usd_currency_id, usd_currency_id, 1.0, 95.50, 'Grocery Store', 'Kroger', 'COMPLETED', NOW() - INTERVAL '22 days', NOW() - INTERVAL '22 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 120.00, usd_currency_id, usd_currency_id, 1.0, 120.00, 'Department Store', 'Target', 'COMPLETED', NOW() - INTERVAL '23 days', NOW() - INTERVAL '23 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 85.75, usd_currency_id, usd_currency_id, 1.0, 85.75, 'Restaurant Lunch', 'Applebees', 'COMPLETED', NOW() - INTERVAL '24 days', NOW() - INTERVAL '24 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 250.00, usd_currency_id, usd_currency_id, 1.0, 250.00, 'Medical Appointment', 'HealthCare Clinic', 'COMPLETED', NOW() - INTERVAL '25 days', NOW() - INTERVAL '25 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 39.99, usd_currency_id, usd_currency_id, 1.0, 39.99, 'Adobe Subscription', 'Adobe Inc', 'COMPLETED', NOW() - INTERVAL '26 days', NOW() - INTERVAL '26 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 165.50, usd_currency_id, usd_currency_id, 1.0, 165.50, 'Online Course', 'Udemy', 'COMPLETED', NOW() - INTERVAL '27 days', NOW() - INTERVAL '27 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 45.00, usd_currency_id, usd_currency_id, 1.0, 45.00, 'Uber Ride', 'Uber Technologies', 'COMPLETED', NOW() - INTERVAL '28 days', NOW() - INTERVAL '28 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),

    -- Week 5 (Days 29-30)
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'DEPOSIT', 2500.00, usd_currency_id, usd_currency_id, 1.0, 2500.00, 'Salary Deposit', 'TechCorp Inc', 'COMPLETED', NOW() - INTERVAL '29 days', NOW() - INTERVAL '29 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 145.75, usd_currency_id, usd_currency_id, 1.0, 145.75, 'Weekly Groceries', 'Costco', 'COMPLETED', NOW() - INTERVAL '29 days', NOW() - INTERVAL '29 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 89.99, usd_currency_id, usd_currency_id, 1.0, 89.99, 'Internet Bill', 'Comcast', 'COMPLETED', NOW() - INTERVAL '30 days', NOW() - INTERVAL '30 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),

    -- Add some pending transactions
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 67.99, usd_currency_id, usd_currency_id, 1.0, 67.99, 'Pending Gas Purchase', 'Shell Gas', 'PENDING', NOW(), NOW(), '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 25.50, usd_currency_id, usd_currency_id, 1.0, 25.50, 'Pending Coffee Shop', 'Starbucks', 'PENDING', NOW(), NOW(), '163fae0b-ab86-4926-96fb-6721cd7950c9'),

    -- Add some failed transactions for variety
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 999.99, usd_currency_id, usd_currency_id, 1.0, 999.99, 'Failed Large Purchase', 'Luxury Store', 'FAILED', NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 150.00, usd_currency_id, usd_currency_id, 1.0, 150.00, 'Failed Payment', 'Utility Company', 'FAILED', NOW() - INTERVAL '20 days', NOW() - INTERVAL '20 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),

    -- Add some high-value transactions
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 1200.00, usd_currency_id, usd_currency_id, 1.0, 1200.00, 'Laptop Purchase', 'Apple Store', 'COMPLETED', NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'WITHDRAWAL', 800.00, usd_currency_id, usd_currency_id, 1.0, 800.00, 'Flight Booking', 'Delta Airlines', 'COMPLETED', NOW() - INTERVAL '14 days', NOW() - INTERVAL '14 days', '163fae0b-ab86-4926-96fb-6721cd7950c9'),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', 'DEPOSIT', 100.00, usd_currency_id, usd_currency_id, 1.0, 100.00, 'Refund', 'Amazon Refund', 'COMPLETED', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days', '163fae0b-ab86-4926-96fb-6721cd7950c9');

END $$;

-- Also add some card_balances data
DO $$
DECLARE
    usd_currency_id UUID;
    inr_currency_id UUID;
BEGIN
    -- Get currency IDs
    SELECT id INTO usd_currency_id FROM currencies WHERE code = 'USD' LIMIT 1;
    SELECT id INTO inr_currency_id FROM currencies WHERE code = 'INR' LIMIT 1;
    
    -- Insert card balances
    INSERT INTO card_balances (id, card_id, currency_id, available_balance, blocked_balance, last_transaction_date, created_at, updated_at)
    VALUES 
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', usd_currency_id, 3450.75, 93.49, NOW(), NOW(), NOW()),
    (gen_random_uuid(), '163fae0b-ab86-4926-96fb-6721cd7950c9', inr_currency_id, 25000.50, 1250.00, NOW(), NOW(), NOW())
    ON CONFLICT (card_id, currency_id) DO UPDATE SET
        available_balance = EXCLUDED.available_balance,
        blocked_balance = EXCLUDED.blocked_balance,
        last_transaction_date = NOW(),
        updated_at = NOW();
END $$;

-- Verify the data was inserted
SELECT 
    COUNT(*) as total_transactions,
    SUM(CASE WHEN amount > 0 AND type = 'DEPOSIT' THEN amount ELSE 0 END) as total_deposits,
    SUM(CASE WHEN amount > 0 AND type = 'WITHDRAWAL' THEN amount ELSE 0 END) as total_withdrawals,
    COUNT(DISTINCT currency_id) as currencies_used,
    COUNT(DISTINCT merchant_name) as merchants_used
FROM transactions 
WHERE account_id = '163fae0b-ab86-4926-96fb-6721cd7950c9';

-- Show recent transactions with currency info
SELECT 
    t.created_at::date as transaction_date,
    t.type,
    t.amount,
    c.code as currency,
    t.merchant_name,
    t.description,
    t.status
FROM transactions t
JOIN currencies c ON t.currency_id = c.id
WHERE t.account_id = '163fae0b-ab86-4926-96fb-6721cd7950c9'
ORDER BY t.created_at DESC
LIMIT 10;