-- Unified OTP challenges for login and password reset (2FA)
-- Run once against care_protect_db.

CREATE TABLE IF NOT EXISTS admin_otp_challenges (
    id                   BIGSERIAL PRIMARY KEY,
    admin_id             BIGINT       NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    challenge_type       VARCHAR(20)  NOT NULL CHECK (challenge_type IN ('login', 'password_reset')),
    challenge_token      VARCHAR(64)  NOT NULL,
    otp_hash             VARCHAR(255),
    expires_at           TIMESTAMPTZ  NOT NULL,
    attempts             INTEGER      NOT NULL DEFAULT 0,
    resend_count         INTEGER      NOT NULL DEFAULT 0,
    last_sent_at         TIMESTAMPTZ,
    verified_at          TIMESTAMPTZ,
    consumed_at          TIMESTAMPTZ,
    reset_token_hash     VARCHAR(64),
    reset_token_expires  TIMESTAMPTZ,
    ip_address           VARCHAR(64),
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_aoc_challenge_token ON admin_otp_challenges (challenge_token);
CREATE INDEX IF NOT EXISTS ix_aoc_admin ON admin_otp_challenges (admin_id);
CREATE INDEX IF NOT EXISTS ix_aoc_type ON admin_otp_challenges (challenge_type);
CREATE INDEX IF NOT EXISTS ix_aoc_expires ON admin_otp_challenges (expires_at);
CREATE INDEX IF NOT EXISTS ix_aoc_reset_token ON admin_otp_challenges (reset_token_hash);

-- Housekeeping: drop stale challenges older than 24h
-- DELETE FROM admin_otp_challenges WHERE created_at < NOW() - INTERVAL '24 hours';
