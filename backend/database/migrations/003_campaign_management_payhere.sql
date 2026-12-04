-- =====================================================================
-- OUR PEOPLE  |  Migration 003  |  Campaign management, PayHere, organization details
--
-- * campaigns: 'paused' status, soft delete (deleted_at), LKR default
-- * donations: verified_at (set only after gateway-verified payment),
--   unique gateway transaction ids
-- * v_campaign_totals: raised amount in the CAMPAIGN's currency, computed from
--   verified donations only (never a stored/maintained total)
-- * organization_details + organization_bank_accounts: payment details entered
--   by the organisation (no data is seeded here)
-- * extra campaign categories and LKR donation presets
-- payment_webhooks (migration 001) is the payment-notification log.
-- =====================================================================

-- ---------------------------------------------------------------- campaigns
ALTER TABLE campaigns DROP CONSTRAINT IF EXISTS campaigns_status_check;
ALTER TABLE campaigns ADD CONSTRAINT campaigns_status_check
    CHECK (status IN ('draft', 'active', 'paused', 'completed', 'archived'));
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE campaigns ALTER COLUMN currency SET DEFAULT 'LKR';
CREATE INDEX IF NOT EXISTS ix_campaigns_deleted ON campaigns (deleted_at);
CREATE INDEX IF NOT EXISTS ix_campaigns_featured ON campaigns (is_featured) WHERE deleted_at IS NULL;

-- ---------------------------------------------------------------- donations
ALTER TABLE donations ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
UPDATE donations SET verified_at = paid_at
WHERE verified_at IS NULL AND paid_at IS NOT NULL AND status IN ('successful', 'partially_refunded', 'refunded');
CREATE INDEX IF NOT EXISTS ix_donations_verified ON donations (verified_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS ux_donations_gateway_txn ON donations (gateway, gateway_transaction_id)
    WHERE gateway_transaction_id IS NOT NULL;

-- ---------------------------------------------------------------- totals view
-- raised_amount: net verified gifts made in the campaign's own currency.
-- raised_base:   net verified gifts in the reporting (base) currency, as before.
CREATE OR REPLACE VIEW v_campaign_totals AS
SELECT c.id AS campaign_id,
       COALESCE(SUM(d.amount_base - ROUND(d.refunded_amount * COALESCE(d.exchange_rate, 1), 2))
                FILTER (WHERE d.status IN ('successful', 'partially_refunded')), 0)::NUMERIC(14,2) AS raised_base,
       COUNT(d.id) FILTER (WHERE d.status IN ('successful', 'partially_refunded')) AS donation_count,
       COUNT(DISTINCT d.donor_id) FILTER (WHERE d.status IN ('successful', 'partially_refunded')) AS donor_count,
       COALESCE(SUM(d.amount - d.refunded_amount)
                FILTER (WHERE d.status IN ('successful', 'partially_refunded')
                          AND d.verified_at IS NOT NULL
                          AND d.currency = c.currency), 0)::NUMERIC(14,2) AS raised_amount
FROM campaigns c
LEFT JOIN donations d ON d.campaign_id = c.id
GROUP BY c.id;

-- ---------------------------------------------------------------- organization details
-- One row (singleton). Shown publicly only when is_published = TRUE.
CREATE TABLE IF NOT EXISTS organization_details (
    id                    BIGSERIAL PRIMARY KEY,
    singleton             BOOLEAN      NOT NULL DEFAULT TRUE UNIQUE CHECK (singleton),
    legal_name            VARCHAR(200),
    registered_name       VARCHAR(200),
    registration_number   VARCHAR(100),
    address               VARCHAR(500),
    official_email        VARCHAR(190),
    contact_number        VARCHAR(40),
    accepted_methods      JSONB        NOT NULL DEFAULT '[]'::jsonb,
    donation_instructions TEXT,
    is_published          BOOLEAN      NOT NULL DEFAULT FALSE,
    updated_by            BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organization_bank_accounts (
    id                       BIGSERIAL PRIMARY KEY,
    organization_details_id  BIGINT       NOT NULL REFERENCES organization_details(id) ON DELETE CASCADE,
    bank_name                VARCHAR(150) NOT NULL,
    branch                   VARCHAR(150),
    account_holder           VARCHAR(200) NOT NULL,
    account_number           VARCHAR(60)  NOT NULL,
    swift_code               VARCHAR(20),
    currency                 CHAR(3)      NOT NULL DEFAULT 'LKR',
    is_active                BOOLEAN      NOT NULL DEFAULT TRUE,
    show_publicly            BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order               INTEGER      NOT NULL DEFAULT 0,
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_org_bank_accounts_org ON organization_bank_accounts (organization_details_id);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_organization_details_updated') THEN
        CREATE TRIGGER trg_organization_details_updated BEFORE UPDATE ON organization_details
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_organization_bank_accounts_updated') THEN
        CREATE TRIGGER trg_organization_bank_accounts_updated BEFORE UPDATE ON organization_bank_accounts
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    END IF;
END $$;

-- ---------------------------------------------------------------- categories
-- On a fresh install the seed file inserts the base categories after this
-- migration; ON CONFLICT keeps this safe in both orders.
INSERT INTO campaign_categories (name, slug, description, icon, sort_order) VALUES
('Clean Water',           'clean-water',           'Safe drinking water, wells and sanitation.',              'Droplets',    7),
('Food & Nutrition',      'food-nutrition',        'Nutrition programmes and food support for families.',      'Wheat',       8),
('Child Protection',      'child-protection',      'Keeping children safe, supported and in school.',          'ShieldCheck', 9),
('Community Development', 'community-development', 'Livelihoods, infrastructure and local leadership.',        'Users',      10),
('Emergency Support',     'emergency-support',     'Rapid help for families affected by emergencies.',         'LifeBuoy',   11),
('Other',                 'other',                 'Other causes supported by the organisation.',              'HandHeart',  12)
ON CONFLICT (slug) DO NOTHING;

-- ---------------------------------------------------------------- donation settings (LKR)
-- Only replaces the original USD defaults; edited settings are left alone.
UPDATE organization_settings
SET value = '{"preset_amounts": [500, 1000, 2500, 5000], "default_currency": "LKR", "min_amount": 100, "max_amount": 10000000}'::jsonb
WHERE key = 'donation_settings'
  AND value = '{"preset_amounts": [10, 25, 50, 100, 250], "default_currency": "USD", "min_amount": 1, "max_amount": 100000}'::jsonb;

-- ---------------------------------------------------------------- starter campaign images
-- The donation page used to hardcode photos for three starter campaigns. Store them on the
-- campaigns instead (only when no image has been set), so administrators can replace them.
UPDATE campaigns SET image_url = '/images/campaign-school.jpg'
WHERE slug = 'back-to-school-for-every-child' AND (image_url IS NULL OR image_url = '');
UPDATE campaigns SET image_url = '/images/campaign-water.jpg'
WHERE slug = 'clean-water-wells' AND (image_url IS NULL OR image_url = '');
UPDATE campaigns SET image_url = '/images/campaign-healthcare.jpg'
WHERE slug = 'mobile-health-camps' AND (image_url IS NULL OR image_url = '');
