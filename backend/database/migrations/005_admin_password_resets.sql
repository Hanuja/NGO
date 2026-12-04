-- Admin password reset via SMS OTP (Text.lk)
-- Run once against care_protect_db.

CREATE TABLE IF NOT EXISTS admin_password_resets (
    id                    BIGSERIAL PRIMARY KEY,
    admin_id              BIGINT       NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    request_token_hash    VARCHAR(64)  NOT NULL,
    otp_hash              VARCHAR(255),
    request_expires_at    TIMESTAMPTZ  NOT NULL,
    expires_at            TIMESTAMPTZ,
    attempts              INTEGER      NOT NULL DEFAULT 0,
    resend_count          INTEGER      NOT NULL DEFAULT 0,
    last_sent_at          TIMESTAMPTZ,
    verified_at           TIMESTAMPTZ,
    reset_token_hash      VARCHAR(64),
    reset_token_expires_at TIMESTAMPTZ,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_apr_request_token ON admin_password_resets (request_token_hash);
CREATE INDEX IF NOT EXISTS ix_apr_admin ON admin_password_resets (admin_id);
CREATE INDEX IF NOT EXISTS ix_apr_reset_token ON admin_password_resets (reset_token_hash);

-- Housekeeping: drop stale reset rows older than 24h
-- DELETE FROM admin_password_resets WHERE created_at < NOW() - INTERVAL '24 hours';
