-- Fix card expiry date constraint
-- This migration allows cards to have expiry dates on the current date or in the future
-- instead of requiring them to be strictly in the future

-- Drop the existing constraint
ALTER TABLE cards DROP CONSTRAINT IF EXISTS chk_expiry_future;

-- Add the updated constraint (allow current date or future dates)
ALTER TABLE cards ADD CONSTRAINT chk_expiry_future CHECK (expiry_date >= CURRENT_DATE);

-- Add a comment to document the change
COMMENT ON CONSTRAINT chk_expiry_future ON cards IS 'Ensures card expiry date is today or in the future';

-- Display the updated constraint
SELECT 
    tc.constraint_name,
    tc.constraint_type,
    cc.check_clause
FROM information_schema.table_constraints tc
JOIN information_schema.check_constraints cc ON tc.constraint_name = cc.constraint_name
WHERE tc.table_name = 'cards' AND tc.constraint_name = 'chk_expiry_future';