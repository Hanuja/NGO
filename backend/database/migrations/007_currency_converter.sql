-- Currency converter tables for public website
-- Run once against care_protect_db

CREATE TABLE IF NOT EXISTS currencies (
    id            BIGSERIAL PRIMARY KEY,
    currency_code VARCHAR(3)  NOT NULL UNIQUE CHECK (currency_code ~ '^[A-Z]{3}$'),
    currency_name VARCHAR(100) NOT NULL,
    country_name  VARCHAR(100) NOT NULL,
    country_code  VARCHAR(2)  NOT NULL,
    flag          VARCHAR(8)  NOT NULL, -- emoji flag
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exchange_rates (
    id               BIGSERIAL PRIMARY KEY,
    base_currency    VARCHAR(3)  NOT NULL CHECK (base_currency ~ '^[A-Z]{3}$'),
    target_currency  VARCHAR(3)  NOT NULL CHECK (target_currency ~ '^[A-Z]{3}$'),
    exchange_rate    NUMERIC(20, 10) NOT NULL,
    rate_date        DATE        NOT NULL,
    fetched_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (base_currency, target_currency, rate_date)
);

CREATE INDEX IF NOT EXISTS ix_er_base_target ON exchange_rates (base_currency, target_currency);
CREATE INDEX IF NOT EXISTS ix_er_rate_date ON exchange_rates (rate_date);

CREATE TABLE IF NOT EXISTS conversion_history (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT,
    from_currency    VARCHAR(3)  NOT NULL CHECK (from_currency ~ '^[A-Z]{3}$'),
    to_currency      VARCHAR(3)  NOT NULL CHECK (to_currency ~ '^[A-Z]{3}$'),
    amount           NUMERIC(20, 4) NOT NULL,
    exchange_rate    NUMERIC(20, 10) NOT NULL,
    converted_amount NUMERIC(20, 4) NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_ch_user ON conversion_history (user_id);
CREATE INDEX IF NOT EXISTS ix_ch_created ON conversion_history (created_at DESC);

CREATE TABLE IF NOT EXISTS api_sync_logs (
    id        BIGSERIAL PRIMARY KEY,
    status    VARCHAR(20) NOT NULL CHECK (status IN ('success', 'error')),
    message   TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_asl_status ON api_sync_logs (status);
CREATE INDEX IF NOT EXISTS ix_asl_created ON api_sync_logs (created_at DESC);

-- Seed common currencies
INSERT INTO currencies (currency_code, currency_name, country_name, country_code, flag) VALUES
('LKR', 'Sri Lankan Rupee', 'Sri Lanka', 'LK', '🇱🇰'),
('USD', 'United States Dollar', 'United States', 'US', '🇺🇸'),
('EUR', 'Euro', 'European Union', 'EU', '🇪🇺'),
('GBP', 'British Pound', 'United Kingdom', 'GB', '🇬🇧'),
('INR', 'Indian Rupee', 'India', 'IN', '🇮🇳'),
('JPY', 'Japanese Yen', 'Japan', 'JP', '🇯🇵'),
('AUD', 'Australian Dollar', 'Australia', 'AU', '🇦🇺'),
('CAD', 'Canadian Dollar', 'Canada', 'CA', '🇨🇦'),
('SGD', 'Singapore Dollar', 'Singapore', 'SG', '🇸🇬'),
('MYR', 'Malaysian Ringgit', 'Malaysia', 'MY', '🇲🇾'),
('CHF', 'Swiss Franc', 'Switzerland', 'CH', '🇨🇭'),
('CNY', 'Chinese Yuan', 'China', 'CN', '🇨🇳'),
('AED', 'UAE Dirham', 'United Arab Emirates', 'AE', '🇦🇪'),
('THB', 'Thai Baht', 'Thailand', 'TH', '🇹🇭'),
('BDT', 'Bangladeshi Taka', 'Bangladesh', 'BD', '🇧🇩'),
('PKR', 'Pakistani Rupee', 'Pakistan', 'PK', '🇵🇰'),
('NPR', 'Nepalese Rupee', 'Nepal', 'NP', '🇳🇵'),
('MVR', 'Maldivian Rufiyaa', 'Maldives', 'MV', '🇲🇻')
ON CONFLICT (currency_code) DO UPDATE SET
    currency_name = EXCLUDED.currency_name,
    country_name = EXCLUDED.country_name,
    country_code = EXCLUDED.country_code,
    flag = EXCLUDED.flag;
