-- Bank transfer receipts are evidence for review, not proof that funds were received.
ALTER TABLE receipt_submissions
    DROP CONSTRAINT IF EXISTS receipt_submissions_payment_status_check;

ALTER TABLE receipt_submissions
    ADD CONSTRAINT receipt_submissions_payment_status_check
        CHECK (payment_status IN ('pending_verification', 'approved', 'verified', 'rejected', 'refund_processing', 'refunded')),
    ADD COLUMN IF NOT EXISTS verified_bank_reference VARCHAR(200),
    ADD COLUMN IF NOT EXISTS bank_verified_by BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS bank_verified_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS refund_transfer_reference VARCHAR(200),
    ADD COLUMN IF NOT EXISTS refund_beneficiary_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS refund_initiated_by BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS refund_initiated_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS refund_confirmation_reference VARCHAR(200),
    ADD COLUMN IF NOT EXISTS refund_confirmed_by BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS refund_confirmed_at TIMESTAMPTZ;

ALTER TABLE donations
    DROP CONSTRAINT IF EXISTS donations_payment_status_check,
    DROP CONSTRAINT IF EXISTS donations_release_status_check;

ALTER TABLE donations
    ADD CONSTRAINT donations_payment_status_check
        CHECK (payment_status IN ('pending', 'pending_verification', 'paid', 'failed', 'cancelled', 'refunded')),
    ADD CONSTRAINT donations_release_status_check
        CHECK (release_status IN ('not_required', 'pending_admin_approval', 'approved', 'released', 'rejected', 'refund_processing', 'rejected_refund_pending', 'refunded')),
    ADD COLUMN IF NOT EXISTS approved_by BIGINT REFERENCES admins(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS ix_donations_org_approval
    ON donations (release_status, paid_at DESC)
    WHERE donor_type = 'organization' AND release_status <> 'not_required';
