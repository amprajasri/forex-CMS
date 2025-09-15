-- Check what users exist
SELECT id, email, created_at FROM users ORDER BY created_at LIMIT 5;

-- Check what cards exist and their user associations
SELECT c.id, c.user_id, c.card_number, c.is_active FROM cards c ORDER BY c.created_at LIMIT 5;

-- Check what transactions exist
SELECT 
    t.id, 
    t.account_id, 
    t.type, 
    t.amount, 
    c.code as currency,
    t.merchant_name,
    t.status,
    t.created_at::date
FROM transactions t
JOIN currencies c ON t.currency_id = c.id
ORDER BY t.created_at DESC
LIMIT 10;

-- Check specific account_id transactions
SELECT 
    COUNT(*) as total_transactions,
    account_id,
    status
FROM transactions 
WHERE account_id = '163fae0b-ab86-4926-96fb-6721cd7950c9'
GROUP BY account_id, status;

-- Check cards table for our specific ID
SELECT * FROM cards WHERE id = '163fae0b-ab86-4926-96fb-6721cd7950c9';