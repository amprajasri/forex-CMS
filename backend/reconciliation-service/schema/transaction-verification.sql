-- Transaction Verification Schema for Reconciliation Service
-- This schema supports email verification for high-value transactions

-- Create transaction_verifications table
CREATE TABLE IF NOT EXISTS transaction_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    verification_token VARCHAR(255) UNIQUE NOT NULL,
    verification_type VARCHAR(20) DEFAULT 'EMAIL' CHECK (verification_type IN ('EMAIL', 'SMS', 'OTP')),
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'VERIFIED', 'EXPIRED', 'CANCELLED')),
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_token ON transaction_verifications(verification_token);
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_transaction_id ON transaction_verifications(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_user_id ON transaction_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_expires_at ON transaction_verifications(expires_at);
CREATE INDEX IF NOT EXISTS idx_transaction_verifications_status ON transaction_verifications(status);

-- Create verification_attempts table to track verification attempts
CREATE TABLE IF NOT EXISTS verification_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    verification_id UUID NOT NULL,
    ip_address INET,
    user_agent TEXT,
    attempt_result VARCHAR(20) CHECK (attempt_result IN ('SUCCESS', 'INVALID_TOKEN', 'EXPIRED', 'MAX_ATTEMPTS')),
    attempted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add foreign key constraint for verification_attempts after table creation
ALTER TABLE verification_attempts 
ADD CONSTRAINT fk_verification_attempts_verification_id 
FOREIGN KEY (verification_id) REFERENCES transaction_verifications(id) ON DELETE CASCADE;

-- Create index for verification attempts
CREATE INDEX IF NOT EXISTS idx_verification_attempts_verification_id ON verification_attempts(verification_id);
CREATE INDEX IF NOT EXISTS idx_verification_attempts_attempted_at ON verification_attempts(attempted_at);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_transaction_verifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_transaction_verifications_updated_at
    BEFORE UPDATE ON transaction_verifications
    FOR EACH ROW
    EXECUTE FUNCTION update_transaction_verifications_updated_at();

-- Add comments for documentation
COMMENT ON TABLE transaction_verifications IS 'Stores verification records for high-value transactions that exceed daily limits';
COMMENT ON COLUMN transaction_verifications.verification_token IS 'Unique token sent via email for transaction verification';
COMMENT ON COLUMN transaction_verifications.verification_type IS 'Type of verification method used (EMAIL, SMS, OTP)';
COMMENT ON COLUMN transaction_verifications.status IS 'Current status of the verification process';
COMMENT ON COLUMN transaction_verifications.attempts IS 'Number of verification attempts made';
COMMENT ON COLUMN transaction_verifications.expires_at IS 'When the verification token expires';
COMMENT ON COLUMN transaction_verifications.verified_at IS 'When the transaction was successfully verified';

COMMENT ON TABLE verification_attempts IS 'Logs all verification attempts for security and auditing purposes';
COMMENT ON COLUMN verification_attempts.attempt_result IS 'Result of the verification attempt';
COMMENT ON COLUMN verification_attempts.ip_address IS 'IP address of the verification attempt for security tracking';

-- Insert initial data or configuration if needed
-- (Currently no initial data required)