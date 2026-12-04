-- =====================================================================
-- 015_org_payment_release.sql
-- Post-payment admin release gate for organization donations.
-- Online payments from approved organizations are captured by the gateway
-- but flagged pending_admin_approval until an admin releases or refunds.
-- =====================================================================

ALTER TABLE donations
    ADD COLUMN IF NOT EXISTS release_status VARCHAR(30) NOT NULL DEFAULT 'not_required'
        CHECK (release_status IN ('not_required', 'pending_admin_approval', 'released', 'rejected_refund_pending', 'refunded')),
    ADD COLUMN IF NOT EXISTS released_by BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS release_reference VARCHAR(120);

CREATE INDEX IF NOT EXISTS ix_donations_release ON donations (release_status) WHERE release_status <> 'not_required';
