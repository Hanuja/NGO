-- =====================================================================
-- OUR PEOPLE  |  Migration 001  |  Initial PostgreSQL schema
-- Database: care_protect_db   (PostgreSQL 13+)
-- =====================================================================

-- Shared trigger function that keeps updated_at current
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- 1. admins
-- ---------------------------------------------------------------------
CREATE TABLE admins (
    id                BIGSERIAL PRIMARY KEY,
    name              VARCHAR(150) NOT NULL,
    email             VARCHAR(190) NOT NULL,
    password_hash     VARCHAR(255) NOT NULL,
    role              VARCHAR(30)  NOT NULL DEFAULT 'editor'
                      CHECK (role IN ('super_admin', 'admin', 'finance', 'editor')),
    status            VARCHAR(20)  NOT NULL DEFAULT 'active'
                      CHECK (status IN ('active', 'suspended')),
    phone             VARCHAR(40),
    avatar_url        VARCHAR(500),
    token_version     INTEGER      NOT NULL DEFAULT 1,
    reset_token_hash  VARCHAR(255),
    reset_expires_at  TIMESTAMPTZ,
    last_login_at     TIMESTAMPTZ,
    last_login_ip     VARCHAR(64),
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX ux_admins_email ON admins (LOWER(email));

-- ---------------------------------------------------------------------
-- 2. donors
-- ---------------------------------------------------------------------
CREATE TABLE donors (
    id                BIGSERIAL PRIMARY KEY,
    first_name        VARCHAR(100) NOT NULL,
    last_name         VARCHAR(100) NOT NULL,
    email             VARCHAR(190) NOT NULL,
    phone             VARCHAR(40),
    country           CHAR(2)      NOT NULL,
    donor_type        VARCHAR(20)  NOT NULL DEFAULT 'individual'
                      CHECK (donor_type IN ('individual', 'organization')),
    organization_name VARCHAR(200),
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX ux_donors_email ON donors (LOWER(email));
CREATE INDEX ix_donors_country ON donors (country);

-- ---------------------------------------------------------------------
-- 3. campaign_categories
-- ---------------------------------------------------------------------
CREATE TABLE campaign_categories (
    id           BIGSERIAL PRIMARY KEY,
    name         VARCHAR(120) NOT NULL,
    slug         VARCHAR(140) NOT NULL UNIQUE,
    description  TEXT,
    icon         VARCHAR(60),
    color        VARCHAR(20),
    sort_order   INTEGER      NOT NULL DEFAULT 0,
    is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 4. campaigns
-- ---------------------------------------------------------------------
CREATE TABLE campaigns (
    id           BIGSERIAL PRIMARY KEY,
    category_id  BIGINT REFERENCES campaign_categories(id) ON DELETE SET NULL,
    title        VARCHAR(200) NOT NULL,
    slug         VARCHAR(220) NOT NULL UNIQUE,
    summary      VARCHAR(500),
    description  TEXT,
    image_url    VARCHAR(500),
    goal_amount  NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (goal_amount >= 0),
    currency     CHAR(3)       NOT NULL DEFAULT 'USD',
    location     VARCHAR(200),
    start_date   DATE,
    end_date     DATE,
    status       VARCHAR(20)   NOT NULL DEFAULT 'draft'
                 CHECK (status IN ('draft', 'active', 'completed', 'archived')),
    is_featured  BOOLEAN       NOT NULL DEFAULT FALSE,
    created_by   BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_campaign_dates CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);
CREATE INDEX ix_campaigns_status ON campaigns (status);
CREATE INDEX ix_campaigns_category ON campaigns (category_id);

-- ---------------------------------------------------------------------
-- 5. programs
-- ---------------------------------------------------------------------
CREATE TABLE programs (
    id                  BIGSERIAL PRIMARY KEY,
    category_id         BIGINT REFERENCES campaign_categories(id) ON DELETE SET NULL,
    title               VARCHAR(200) NOT NULL,
    slug                VARCHAR(220) NOT NULL UNIQUE,
    summary             VARCHAR(500),
    description         TEXT,
    image_url           VARCHAR(500),
    icon                VARCHAR(60),
    location            VARCHAR(200),
    beneficiaries_count INTEGER CHECK (beneficiaries_count IS NULL OR beneficiaries_count >= 0),
    status              VARCHAR(20)  NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active', 'inactive')),
    is_featured         BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order          INTEGER      NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX ix_programs_status ON programs (status);

-- ---------------------------------------------------------------------
-- 6. donations
-- ---------------------------------------------------------------------
CREATE TABLE donations (
    id                      BIGSERIAL PRIMARY KEY,
    reference               VARCHAR(40)   NOT NULL UNIQUE,
    donor_id                BIGINT        NOT NULL REFERENCES donors(id) ON DELETE RESTRICT,
    campaign_id             BIGINT REFERENCES campaigns(id) ON DELETE SET NULL,
    category_id             BIGINT REFERENCES campaign_categories(id) ON DELETE SET NULL,
    amount                  NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    currency                CHAR(3)       NOT NULL,
    exchange_rate           NUMERIC(18,8),
    base_currency           CHAR(3)       NOT NULL DEFAULT 'USD',
    amount_base             NUMERIC(14,2),
    frequency               VARCHAR(20)   NOT NULL DEFAULT 'one_time'
                            CHECK (frequency IN ('one_time', 'monthly')),
    donor_type              VARCHAR(20)   NOT NULL DEFAULT 'individual'
                            CHECK (donor_type IN ('individual', 'organization')),
    is_anonymous            BOOLEAN       NOT NULL DEFAULT FALSE,
    message                 TEXT,
    status                  VARCHAR(30)   NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending', 'processing', 'successful', 'failed',
                                              'cancelled', 'refunded', 'partially_refunded')),
    gateway                 VARCHAR(50)   NOT NULL,
    gateway_mode            VARCHAR(20)   NOT NULL DEFAULT 'sandbox'
                            CHECK (gateway_mode IN ('sandbox', 'live')),
    gateway_session_id      VARCHAR(190),
    gateway_transaction_id  VARCHAR(190),
    payment_method          VARCHAR(50),
    card_brand              VARCHAR(30),
    card_last4              CHAR(4),
    refunded_amount         NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (refunded_amount >= 0),
    failure_reason          VARCHAR(500),
    receipt_number          VARCHAR(40) UNIQUE,
    receipt_sent_at         TIMESTAMPTZ,
    paid_at                 TIMESTAMPTZ,
    refunded_at             TIMESTAMPTZ,
    ip_address              VARCHAR(64),
    user_agent              VARCHAR(500),
    metadata                JSONB         NOT NULL DEFAULT '{}'::jsonb,
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_refund_not_exceed CHECK (refunded_amount <= amount)
);
CREATE INDEX ix_donations_status ON donations (status);
CREATE INDEX ix_donations_created ON donations (created_at DESC);
CREATE INDEX ix_donations_paid ON donations (paid_at DESC);
CREATE INDEX ix_donations_donor ON donations (donor_id);
CREATE INDEX ix_donations_campaign ON donations (campaign_id);
CREATE UNIQUE INDEX ux_donations_gateway_session ON donations (gateway, gateway_session_id)
    WHERE gateway_session_id IS NOT NULL;

-- ---------------------------------------------------------------------
-- 7. payment_transactions  (append-only ledger of gateway interactions)
-- ---------------------------------------------------------------------
CREATE TABLE payment_transactions (
    id                 BIGSERIAL PRIMARY KEY,
    donation_id        BIGINT        NOT NULL REFERENCES donations(id) ON DELETE CASCADE,
    gateway            VARCHAR(50)   NOT NULL,
    type               VARCHAR(30)   NOT NULL
                       CHECK (type IN ('session', 'payment', 'refund', 'verification', 'failure')),
    gateway_reference  VARCHAR(190),
    amount             NUMERIC(14,2),
    currency           CHAR(3),
    status             VARCHAR(30)   NOT NULL,
    raw_response       JSONB         NOT NULL DEFAULT '{}'::jsonb,
    created_by         BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX ix_payment_tx_donation ON payment_transactions (donation_id);

-- ---------------------------------------------------------------------
-- 8. payment_webhooks  (idempotency: one row per gateway event id)
-- ---------------------------------------------------------------------
CREATE TABLE payment_webhooks (
    id                  BIGSERIAL PRIMARY KEY,
    gateway             VARCHAR(50)  NOT NULL,
    event_id            VARCHAR(190) NOT NULL,
    event_type          VARCHAR(100),
    donation_reference  VARCHAR(40),
    payload             JSONB        NOT NULL,
    signature           VARCHAR(500),
    signature_valid     BOOLEAN      NOT NULL DEFAULT FALSE,
    processed           BOOLEAN      NOT NULL DEFAULT FALSE,
    processed_at        TIMESTAMPTZ,
    error               TEXT,
    received_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT ux_webhook_event UNIQUE (gateway, event_id)
);
CREATE INDEX ix_webhooks_reference ON payment_webhooks (donation_reference);

-- ---------------------------------------------------------------------
-- 9. recurring_donations
-- ---------------------------------------------------------------------
CREATE TABLE recurring_donations (
    id                       BIGSERIAL PRIMARY KEY,
    donor_id                 BIGINT        NOT NULL REFERENCES donors(id) ON DELETE CASCADE,
    initial_donation_id      BIGINT REFERENCES donations(id) ON DELETE SET NULL,
    campaign_id              BIGINT REFERENCES campaigns(id) ON DELETE SET NULL,
    amount                   NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    currency                 CHAR(3)       NOT NULL,
    interval_unit            VARCHAR(10)   NOT NULL DEFAULT 'month' CHECK (interval_unit IN ('month')),
    gateway                  VARCHAR(50)   NOT NULL,
    gateway_subscription_id  VARCHAR(190),
    status                   VARCHAR(20)   NOT NULL DEFAULT 'active'
                             CHECK (status IN ('active', 'paused', 'cancelled', 'failed')),
    next_charge_at           TIMESTAMPTZ,
    cancelled_at             TIMESTAMPTZ,
    created_at               TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX ux_recurring_initial ON recurring_donations (initial_donation_id);

-- ---------------------------------------------------------------------
-- 10. volunteers
-- ---------------------------------------------------------------------
CREATE TABLE volunteers (
    id            BIGSERIAL PRIMARY KEY,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(190) NOT NULL,
    phone         VARCHAR(40),
    country       CHAR(2),
    city          VARCHAR(120),
    interests     JSONB        NOT NULL DEFAULT '[]'::jsonb,
    skills        TEXT,
    availability  VARCHAR(50),
    experience    TEXT,
    motivation    TEXT,
    status        VARCHAR(20)  NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'contacted', 'approved', 'rejected')),
    admin_notes   TEXT,
    ip_address    VARCHAR(64),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX ix_volunteers_status ON volunteers (status);
CREATE INDEX ix_volunteers_email ON volunteers (LOWER(email));

-- ---------------------------------------------------------------------
-- 11. contact_messages
-- ---------------------------------------------------------------------
CREATE TABLE contact_messages (
    id           BIGSERIAL PRIMARY KEY,
    name         VARCHAR(150) NOT NULL,
    email        VARCHAR(190) NOT NULL,
    phone        VARCHAR(40),
    subject      VARCHAR(200) NOT NULL,
    message      TEXT         NOT NULL,
    status       VARCHAR(20)  NOT NULL DEFAULT 'new'
                 CHECK (status IN ('new', 'read', 'replied', 'archived')),
    admin_notes  TEXT,
    ip_address   VARCHAR(64),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX ix_contact_status ON contact_messages (status);

-- ---------------------------------------------------------------------
-- 12. news
-- ---------------------------------------------------------------------
CREATE TABLE news (
    id            BIGSERIAL PRIMARY KEY,
    title         VARCHAR(220) NOT NULL,
    slug          VARCHAR(240) NOT NULL UNIQUE,
    excerpt       VARCHAR(500),
    content       TEXT,
    image_url     VARCHAR(500),
    category      VARCHAR(80),
    author        VARCHAR(150),
    status        VARCHAR(20)  NOT NULL DEFAULT 'draft'
                  CHECK (status IN ('draft', 'published')),
    is_featured   BOOLEAN      NOT NULL DEFAULT FALSE,
    published_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX ix_news_status_pub ON news (status, published_at DESC);

-- ---------------------------------------------------------------------
-- 13. impact_stories
-- ---------------------------------------------------------------------
CREATE TABLE impact_stories (
    id                BIGSERIAL PRIMARY KEY,
    program_id        BIGINT REFERENCES programs(id) ON DELETE SET NULL,
    title             VARCHAR(220) NOT NULL,
    slug              VARCHAR(240) NOT NULL UNIQUE,
    summary           VARCHAR(500),
    content           TEXT,
    image_url         VARCHAR(500),
    beneficiary_name  VARCHAR(150),
    location          VARCHAR(200),
    status            VARCHAR(20)  NOT NULL DEFAULT 'draft'
                      CHECK (status IN ('draft', 'published')),
    is_featured       BOOLEAN      NOT NULL DEFAULT FALSE,
    published_at      TIMESTAMPTZ,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX ix_impact_status ON impact_stories (status, published_at DESC);

-- ---------------------------------------------------------------------
-- 14. testimonials
-- ---------------------------------------------------------------------
CREATE TABLE testimonials (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    role        VARCHAR(150),
    quote       TEXT         NOT NULL,
    avatar_url  VARCHAR(500),
    rating      SMALLINT CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
    status      VARCHAR(20)  NOT NULL DEFAULT 'published'
                CHECK (status IN ('draft', 'published')),
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 15. newsletter_subscribers
-- ---------------------------------------------------------------------
CREATE TABLE newsletter_subscribers (
    id               BIGSERIAL PRIMARY KEY,
    email            VARCHAR(190) NOT NULL,
    name             VARCHAR(150),
    status           VARCHAR(20)  NOT NULL DEFAULT 'subscribed'
                     CHECK (status IN ('subscribed', 'unsubscribed')),
    source           VARCHAR(50)  DEFAULT 'website',
    subscribed_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    unsubscribed_at  TIMESTAMPTZ
);
CREATE UNIQUE INDEX ux_newsletter_email ON newsletter_subscribers (LOWER(email));

-- ---------------------------------------------------------------------
-- 16. organization_settings  (key/value store, JSONB values)
-- ---------------------------------------------------------------------
CREATE TABLE organization_settings (
    id            BIGSERIAL PRIMARY KEY,
    key           VARCHAR(100) NOT NULL UNIQUE,
    value         JSONB        NOT NULL,
    setting_group VARCHAR(50)  NOT NULL DEFAULT 'general',
    is_public     BOOLEAN      NOT NULL DEFAULT FALSE,
    description   VARCHAR(300),
    updated_by    BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 17. email_logs
-- ---------------------------------------------------------------------
CREATE TABLE email_logs (
    id            BIGSERIAL PRIMARY KEY,
    to_email      VARCHAR(190) NOT NULL,
    subject       VARCHAR(300) NOT NULL,
    template      VARCHAR(80),
    status        VARCHAR(20)  NOT NULL CHECK (status IN ('sent', 'failed', 'logged')),
    error         TEXT,
    related_type  VARCHAR(50),
    related_id    BIGINT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX ix_email_logs_related ON email_logs (related_type, related_id);

-- ---------------------------------------------------------------------
-- 18. audit_logs
-- ---------------------------------------------------------------------
CREATE TABLE audit_logs (
    id           BIGSERIAL PRIMARY KEY,
    admin_id     BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    action       VARCHAR(60)  NOT NULL,
    entity_type  VARCHAR(60),
    entity_id    BIGINT,
    old_values   JSONB,
    new_values   JSONB,
    ip_address   VARCHAR(64),
    user_agent   VARCHAR(500),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX ix_audit_admin ON audit_logs (admin_id, created_at DESC);
CREATE INDEX ix_audit_entity ON audit_logs (entity_type, entity_id);

-- ---------------------------------------------------------------------
-- Support table: API rate limiting (fixed-window counters)
-- ---------------------------------------------------------------------
CREATE TABLE rate_limits (
    bucket        VARCHAR(190) PRIMARY KEY,
    hits          INTEGER      NOT NULL DEFAULT 0,
    window_start  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['admins','donors','campaign_categories','campaigns','programs',
                             'donations','recurring_donations','volunteers','contact_messages',
                             'news','impact_stories','testimonials','organization_settings']
    LOOP
        EXECUTE format('CREATE TRIGGER trg_%s_updated BEFORE UPDATE ON %I
                        FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t, t);
    END LOOP;
END $$;

-- ---------------------------------------------------------------------
-- Reporting view: verified net totals per campaign (base currency).
-- Refunds are converted with the rate captured at donation time.
-- ---------------------------------------------------------------------
CREATE VIEW v_campaign_totals AS
SELECT c.id AS campaign_id,
       COALESCE(SUM(d.amount_base - ROUND(d.refunded_amount * COALESCE(d.exchange_rate, 1), 2))
                FILTER (WHERE d.status IN ('successful', 'partially_refunded')), 0)::NUMERIC(14,2) AS raised_base,
       COUNT(d.id) FILTER (WHERE d.status IN ('successful', 'partially_refunded')) AS donation_count,
       COUNT(DISTINCT d.donor_id) FILTER (WHERE d.status IN ('successful', 'partially_refunded')) AS donor_count
FROM campaigns c
LEFT JOIN donations d ON d.campaign_id = c.id
GROUP BY c.id;
