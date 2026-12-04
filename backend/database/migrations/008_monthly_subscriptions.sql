-- Monthly subscription tracking
-- Run once against care_protect_db

CREATE TABLE IF NOT EXISTS monthly_subscriptions (
    id                    BIGSERIAL PRIMARY KEY,
    donor_id              BIGINT,
    first_name            VARCHAR(150) NOT NULL,
    last_name             VARCHAR(150) NOT NULL,
    email                 VARCHAR(190) NOT NULL,
    phone                 VARCHAR(40),
    country               VARCHAR(2) NOT NULL,
    currency              VARCHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    monthly_amount        NUMERIC(20, 4) NOT NULL,
    start_date            DATE NOT NULL,
    next_payment_date     DATE NOT NULL,
    payment_frequency     VARCHAR(20) NOT NULL DEFAULT 'monthly' CHECK (payment_frequency IN ('monthly')),
    payment_method        VARCHAR(50),
    subscription_status   VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (subscription_status IN ('active', 'paused', 'cancelled', 'failed')),
    last_payment_date     DATE,
    total_paid            NUMERIC(20, 4) DEFAULT 0,
    payment_count         INTEGER DEFAULT 0,
    reminder_sent         BOOLEAN DEFAULT false,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_ms_donor ON monthly_subscriptions(donor_id);
CREATE INDEX IF NOT EXISTS ix_ms_email ON monthly_subscriptions(email);
CREATE INDEX IF NOT EXISTS ix_ms_status ON monthly_subscriptions(subscription_status);
CREATE INDEX IF NOT EXISTS ix_ms_next_payment ON monthly_subscriptions(next_payment_date);
CREATE INDEX IF NOT EXISTS ix_ms_created ON monthly_subscriptions(created_at DESC);
