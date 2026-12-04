-- Demo donation workflow records (UI/UX prototype — no real money movement)
CREATE TABLE IF NOT EXISTS demo_donations (
    id                  BIGSERIAL PRIMARY KEY,
    demo_donation_id    VARCHAR(20) NOT NULL UNIQUE,
    demo_txn_id         VARCHAR(20) NOT NULL UNIQUE,
    org_name            VARCHAR(200) NOT NULL,
    reg_number          VARCHAR(100),
    contact_name        VARCHAR(200),
    email               VARCHAR(190) NOT NULL,
    phone               VARCHAR(40),
    country             VARCHAR(2),
    address_line1       VARCHAR(200),
    address_line2       VARCHAR(200),
    city                VARCHAR(100),
    state_province      VARCHAR(120),
    postal_code         VARCHAR(20),
    campaign_title      VARCHAR(300),
    amount              NUMERIC(14,2) NOT NULL,
    currency            VARCHAR(3) NOT NULL,
    card_brand          VARCHAR(20),
    status              VARCHAR(30) NOT NULL DEFAULT 'pending_admin_approval'
        CHECK (status IN ('pending_admin_approval','approved_demo','rejected_demo')),
    rejection_reason    TEXT,
    reviewed_by         BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    reviewed_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_demo_donations_status ON demo_donations (status);

-- Generated demo IDs include dates and sequence/transaction suffixes.
ALTER TABLE demo_donations
    ALTER COLUMN demo_donation_id TYPE VARCHAR(40),
    ALTER COLUMN demo_txn_id TYPE VARCHAR(40);
