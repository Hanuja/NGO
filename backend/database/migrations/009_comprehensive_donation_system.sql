-- Comprehensive donation system tables
-- Run once against care_protect_db

-- Payment gateways configuration
CREATE TABLE IF NOT EXISTS payment_gateways (
    id              BIGSERIAL PRIMARY KEY,
    gateway_code    VARCHAR(50) NOT NULL UNIQUE,
    gateway_name    VARCHAR(100) NOT NULL,
    supported_currencies TEXT[], -- array of ISO codes
    supported_countries TEXT[], -- array of ISO codes
    supports_recurring BOOLEAN DEFAULT false,
    is_active       BOOLEAN DEFAULT true,
    config_json     JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Supported currencies (ISO 4217)
CREATE TABLE IF NOT EXISTS supported_currencies (
    id              BIGSERIAL PRIMARY KEY,
    currency_code   VARCHAR(3) NOT NULL UNIQUE CHECK (currency_code ~ '^[A-Z]{3}$'),
    currency_name   VARCHAR(100) NOT NULL,
    currency_symbol VARCHAR(10),
    decimal_places  INTEGER DEFAULT 2,
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Supported countries
CREATE TABLE IF NOT EXISTS supported_countries (
    id              BIGSERIAL PRIMARY KEY,
    country_code    VARCHAR(2) NOT NULL UNIQUE CHECK (country_code ~ '^[A-Z]{2}$'),
    country_name    VARCHAR(100) NOT NULL,
    default_currency VARCHAR(3) NOT NULL,
    calling_code    VARCHAR(10),
    flag            VARCHAR(8),
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Exchange rates
CREATE TABLE IF NOT EXISTS exchange_rates (
    id              BIGSERIAL PRIMARY KEY,
    from_currency   VARCHAR(3) NOT NULL,
    to_currency     VARCHAR(3) NOT NULL,
    exchange_rate   NUMERIC(20, 10) NOT NULL,
    rate_date       DATE NOT NULL,
    fetched_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (from_currency, to_currency, rate_date)
);

CREATE INDEX IF NOT EXISTS ix_er_from_to ON exchange_rates (from_currency, to_currency);

-- Donations (existing, enhance)
ALTER TABLE donations ADD COLUMN IF NOT EXISTS payment_route VARCHAR(50);
ALTER TABLE donations ADD COLUMN IF NOT EXISTS gateway_reference VARCHAR(200);
ALTER TABLE donations ADD COLUMN IF NOT EXISTS subscription_id BIGINT;
ALTER TABLE donations ADD COLUMN IF NOT EXISTS converted_amount NUMERIC(20, 4);
ALTER TABLE donations ADD COLUMN IF NOT EXISTS converted_currency VARCHAR(3);

-- Payment transactions
CREATE TABLE IF NOT EXISTS payment_transactions (
    id              BIGSERIAL PRIMARY KEY,
    donation_id     BIGINT REFERENCES donations(id) ON DELETE CASCADE,
    gateway_code    VARCHAR(50) NOT NULL,
    transaction_id  VARCHAR(200),
    transaction_status VARCHAR(50) NOT NULL,
    amount          NUMERIC(20, 4) NOT NULL,
    currency        VARCHAR(3) NOT NULL,
    gateway_response JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_pt_donation ON payment_transactions(donation_id);
CREATE INDEX IF NOT EXISTS ix_pt_transaction ON payment_transactions(transaction_id);

-- Donation subscriptions (for recurring)
CREATE TABLE IF NOT EXISTS donation_subscriptions (
    id              BIGSERIAL PRIMARY KEY,
    donor_id        BIGINT,
    campaign_id     BIGINT,
    amount          NUMERIC(20, 4) NOT NULL,
    currency        VARCHAR(3) NOT NULL,
    frequency       VARCHAR(20) NOT NULL DEFAULT 'monthly',
    gateway_code    VARCHAR(50) NOT NULL,
    gateway_token   VARCHAR(200), -- tokenized card reference
    status          VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled', 'failed')),
    next_payment_date DATE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_ds_donor ON donation_subscriptions(donor_id);
CREATE INDEX IF NOT EXISTS ix_ds_status ON donation_subscriptions(status);
CREATE INDEX IF NOT EXISTS ix_ds_next_payment ON donation_subscriptions(next_payment_date);

-- Seed payment gateways
INSERT INTO payment_gateways (gateway_code, gateway_name, supported_currencies, supported_countries, supports_recurring) VALUES
('payhere', 'PayHere', ARRAY['LKR'], ARRAY['LK'], false),
('stripe', 'Stripe', ARRAY['USD','GBP','EUR','CAD','AUD','INR','AED','SGD','JPY'], ARRAY['*'], true),
('onepay', 'OnePay', ARRAY['LKR','USD'], ARRAY['LK'], false)
ON CONFLICT (gateway_code) DO UPDATE SET
    supported_currencies = EXCLUDED.supported_currencies,
    supported_countries = EXCLUDED.supported_countries,
    supports_recurring = EXCLUDED.supports_recurring;

-- Seed supported currencies (major ones)
INSERT INTO supported_currencies (currency_code, currency_name, currency_symbol, decimal_places) VALUES
('USD', 'US Dollar', '$', 2),
('EUR', 'Euro', '€', 2),
('GBP', 'British Pound', '£', 2),
('LKR', 'Sri Lankan Rupee', 'Rs', 2),
('INR', 'Indian Rupee', '₹', 2),
('JPY', 'Japanese Yen', '¥', 0),
('AUD', 'Australian Dollar', 'A$', 2),
('CAD', 'Canadian Dollar', 'C$', 2),
('SGD', 'Singapore Dollar', 'S$', 2),
('AED', 'UAE Dirham', 'د.إ', 2)
ON CONFLICT (currency_code) DO UPDATE SET
    currency_name = EXCLUDED.currency_name,
    currency_symbol = EXCLUDED.currency_symbol,
    decimal_places = EXCLUDED.decimal_places;

-- Seed supported countries (expand as needed)
INSERT INTO supported_countries (country_code, country_name, default_currency, calling_code, flag) VALUES
('LK', 'Sri Lanka', 'LKR', '+94', '🇱🇰'),
('US', 'United States', 'USD', '+1', '🇺🇸'),
('GB', 'United Kingdom', 'GBP', '+44', '🇬🇧'),
('IN', 'India', 'INR', '+91', '🇮🇳'),
('AU', 'Australia', 'AUD', '+61', '🇦🇺'),
('CA', 'Canada', 'CAD', '+1', '🇨🇦'),
('SG', 'Singapore', 'SGD', '+65', '🇸🇬'),
('AE', 'United Arab Emirates', 'AED', '+971', '🇦🇪'),
('JP', 'Japan', 'JPY', '+81', '🇯🇵'),
('DE', 'Germany', 'EUR', '+49', '🇩🇪')
ON CONFLICT (country_code) DO UPDATE SET
    country_name = EXCLUDED.country_name,
    default_currency = EXCLUDED.default_currency,
    calling_code = EXCLUDED.calling_code,
    flag = EXCLUDED.flag;
