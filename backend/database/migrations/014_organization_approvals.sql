-- =====================================================================
-- 014_organization_approvals.sql
-- Organization donor registration, admin approval workflow and
-- in-app notifications. Payment for organization donors is locked
-- until an admin approves the application (24-hour review window).
-- =====================================================================

CREATE TABLE IF NOT EXISTS org_registrations (
    id                      BIGSERIAL PRIMARY KEY,
    application_ref         VARCHAR(40)   NOT NULL UNIQUE,
    organization_name       VARCHAR(200)  NOT NULL,
    registration_number     VARCHAR(100),
    contact_name            VARCHAR(200)  NOT NULL,
    email                   VARCHAR(190)  NOT NULL,
    phone                   VARCHAR(40)   NOT NULL,
    address_line1           VARCHAR(200)  NOT NULL,
    address_line2           VARCHAR(200),
    city                    VARCHAR(100)  NOT NULL,
    state_province          VARCHAR(120),
    postal_code             VARCHAR(20),
    country                 CHAR(2)       NOT NULL,
    documents               JSONB         NOT NULL DEFAULT '[]'::jsonb,
    status                  VARCHAR(30)   NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending', 'approved', 'rejected')),
    submitted_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    reviewed_by             BIGINT        REFERENCES admins(id) ON DELETE SET NULL,
    reviewed_at             TIMESTAMPTZ,
    rejection_reason        TEXT,
    approved_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_org_reg_email ON org_registrations (LOWER(email));
CREATE INDEX IF NOT EXISTS ix_org_reg_status ON org_registrations (status, submitted_at DESC);

-- In-app notifications delivered to organization applicants.
CREATE TABLE IF NOT EXISTS org_notifications (
    id                  BIGSERIAL PRIMARY KEY,
    application_id      BIGINT        NOT NULL REFERENCES org_registrations(id) ON DELETE CASCADE,
    email               VARCHAR(190)  NOT NULL,
    type                VARCHAR(30)   NOT NULL
                        CHECK (type IN ('submitted', 'approved', 'rejected', 'reminder')),
    title               VARCHAR(200)  NOT NULL,
    message             TEXT          NOT NULL,
    read_at             TIMESTAMPTZ,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_org_notif_email ON org_notifications (LOWER(email), created_at DESC);

-- Admin-facing review deadline bookkeeping (24h SLA).
ALTER TABLE org_registrations
    ADD COLUMN IF NOT EXISTS review_due_at TIMESTAMPTZ;
UPDATE org_registrations SET review_due_at = submitted_at + INTERVAL '24 hours' WHERE review_due_at IS NULL;
