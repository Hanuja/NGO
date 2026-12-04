-- =====================================================================
-- OUR PEOPLE | Migration 004 | International guest checkout
-- Adds address/organization details, immutable donation snapshots and
-- country-based payment routing metadata. No account is created and no
-- card number or security code is stored.
-- =====================================================================

ALTER TABLE donors
    ADD COLUMN IF NOT EXISTS user_id BIGINT,
    ADD COLUMN IF NOT EXISTS address_line1 VARCHAR(200),
    ADD COLUMN IF NOT EXISTS address_line2 VARCHAR(200),
    ADD COLUMN IF NOT EXISTS city VARCHAR(100),
    ADD COLUMN IF NOT EXISTS state_province VARCHAR(120),
    ADD COLUMN IF NOT EXISTS district VARCHAR(120),
    ADD COLUMN IF NOT EXISTS postal_code VARCHAR(20),
    ADD COLUMN IF NOT EXISTS organization_registration_number VARCHAR(100);

ALTER TABLE donations
    ADD COLUMN IF NOT EXISTS user_id BIGINT,
    ADD COLUMN IF NOT EXISTS donor_first_name VARCHAR(100),
    ADD COLUMN IF NOT EXISTS donor_last_name VARCHAR(100),
    ADD COLUMN IF NOT EXISTS donor_email VARCHAR(190),
    ADD COLUMN IF NOT EXISTS donor_phone VARCHAR(40),
    ADD COLUMN IF NOT EXISTS donor_country CHAR(2),
    ADD COLUMN IF NOT EXISTS donor_city VARCHAR(100),
    ADD COLUMN IF NOT EXISTS donor_address_line1 VARCHAR(200),
    ADD COLUMN IF NOT EXISTS donor_address_line2 VARCHAR(200),
    ADD COLUMN IF NOT EXISTS donor_state_province VARCHAR(120),
    ADD COLUMN IF NOT EXISTS donor_postal_code VARCHAR(20),
    ADD COLUMN IF NOT EXISTS organization_name VARCHAR(200),
    ADD COLUMN IF NOT EXISTS organization_registration_number VARCHAR(100),
    ADD COLUMN IF NOT EXISTS payment_category VARCHAR(20) CHECK (payment_category IN ('local', 'international')),
    ADD COLUMN IF NOT EXISTS payment_method_type VARCHAR(50),
    ADD COLUMN IF NOT EXISTS fee_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (fee_amount >= 0);

CREATE INDEX IF NOT EXISTS ix_donors_user ON donors (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_donations_user ON donations (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_donations_payment_category ON donations (payment_category);
