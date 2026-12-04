-- Physical Bank Transfer + Online Payment System
-- Run once against care_protect_db

-- Bank accounts for physical transfers
CREATE TABLE IF NOT EXISTS bank_accounts (
    id BIGSERIAL PRIMARY KEY,
    bank_name VARCHAR(200) NOT NULL,
    account_holder_name VARCHAR(200) NOT NULL,
    account_number VARCHAR(100) NOT NULL,
    branch_name VARCHAR(200),
    account_type VARCHAR(50),
    currency VARCHAR(3) NOT NULL,
    transfer_instructions TEXT,
    is_default BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_bank_currency ON bank_accounts(currency);
CREATE INDEX IF NOT EXISTS ix_bank_active ON bank_accounts(is_active);

-- Receipt submissions for bank transfers
CREATE TABLE IF NOT EXISTS receipt_submissions (
    id BIGSERIAL PRIMARY KEY,
    donation_id BIGINT NOT NULL REFERENCES donations(id) ON DELETE CASCADE,
    bank_account_id BIGINT NOT NULL REFERENCES bank_accounts(id) ON DELETE CASCADE,
    transaction_reference VARCHAR(200) NOT NULL,
    transfer_date DATE NOT NULL,
    transfer_amount NUMERIC(20, 4) NOT NULL,
    receipt_file_path VARCHAR(500) NOT NULL,
    receipt_file_name VARCHAR(300) NOT NULL,
    receipt_file_size INTEGER,
    receipt_mime_type VARCHAR(100),
    payment_status VARCHAR(50) NOT NULL DEFAULT 'pending_verification' CHECK (payment_status IN ('pending_verification', 'approved', 'rejected')),
    admin_notes TEXT,
    reviewed_by BIGINT,
    reviewed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_receipt_donation ON receipt_submissions(donation_id);
CREATE INDEX IF NOT EXISTS ix_receipt_status ON receipt_submissions(payment_status);
CREATE INDEX IF NOT EXISTS ix_receipt_created ON receipt_submissions(created_at DESC);

-- Payment webhook logs for online payments
CREATE TABLE IF NOT EXISTS payment_webhook_logs (
    id BIGSERIAL PRIMARY KEY,
    gateway_code VARCHAR(50) NOT NULL,
    webhook_event VARCHAR(100),
    transaction_id VARCHAR(200),
    donation_id BIGINT REFERENCES donations(id) ON DELETE SET NULL,
    payload JSONB,
    signature_valid BOOLEAN,
    processed BOOLEAN DEFAULT false,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_webhook_gateway ON payment_webhook_logs(gateway_code);
CREATE INDEX IF NOT EXISTS ix_webhook_transaction ON payment_webhook_logs(transaction_id);
CREATE INDEX IF NOT EXISTS ix_webhook_processed ON payment_webhook_logs(processed);

-- Donation receipts for final receipts
CREATE TABLE IF NOT EXISTS donation_receipts (
    id BIGSERIAL PRIMARY KEY,
    donation_id BIGINT NOT NULL REFERENCES donations(id) ON DELETE CASCADE,
    receipt_number VARCHAR(100) UNIQUE NOT NULL,
    receipt_data JSONB,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_receipt_donation ON donation_receipts(donation_id);
CREATE INDEX IF NOT EXISTS ix_receipt_number ON donation_receipts(receipt_number);

-- Add payment method column to donations
ALTER TABLE donations 
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) CHECK (payment_method IN ('bank_transfer', 'online_payment')),
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'pending_verification', 'paid', 'failed', 'cancelled')),
ADD COLUMN IF NOT EXISTS bank_account_id BIGINT REFERENCES bank_accounts(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS receipt_submission_id BIGINT REFERENCES receipt_submissions(id) ON DELETE SET NULL;

-- Seed default bank account (Sri Lanka)
INSERT INTO bank_accounts (bank_name, account_holder_name, account_number, branch_name, account_type, currency, transfer_instructions, is_default, is_active) VALUES
('Commercial Bank of Ceylon', 'MY PEOPLE NGO', '1234567890', 'Colombo Main Branch', 'Savings', 'LKR', 'Please include your donation reference number in the transfer description.', true, true),
('Bank of Ceylon', 'MY PEOPLE NGO', '0987654321', 'Kandy Branch', 'Current', 'LKR', 'Transfer to any branch. Include donation reference.', false, true)
ON CONFLICT DO NOTHING;
