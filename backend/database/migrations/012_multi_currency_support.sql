-- Multi-Currency Donation Support
-- Run once against care_protect_db

-- Add multi-currency columns to donations table
ALTER TABLE donations 
ADD COLUMN IF NOT EXISTS original_currency VARCHAR(3),
ADD COLUMN IF NOT EXISTS original_amount NUMERIC(20, 4),
ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC(20, 8),
ADD COLUMN IF NOT EXISTS converted_amount NUMERIC(20, 4),
ADD COLUMN IF NOT EXISTS settlement_currency VARCHAR(3),
ADD COLUMN IF NOT EXISTS conversion_timestamp TIMESTAMPTZ;

-- Create exchange rates cache table
CREATE TABLE IF NOT EXISTS exchange_rates (
    id BIGSERIAL PRIMARY KEY,
    base_currency VARCHAR(3) NOT NULL,
    target_currency VARCHAR(3) NOT NULL,
    rate NUMERIC(20, 8) NOT NULL,
    source VARCHAR(100),
    fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    UNIQUE (base_currency, target_currency)
);

CREATE INDEX IF NOT EXISTS ix_exchange_base ON exchange_rates(base_currency);
CREATE INDEX IF NOT EXISTS ix_exchange_target ON exchange_rates(target_currency);
CREATE INDEX IF NOT EXISTS ix_exchange_expires ON exchange_rates(expires_at);

-- Add indexes for multi-currency queries
CREATE INDEX IF NOT EXISTS ix_donations_original_currency ON donations(original_currency);
CREATE INDEX IF NOT EXISTS ix_donations_settlement_currency ON donations(settlement_currency);
