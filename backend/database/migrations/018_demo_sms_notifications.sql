-- Simulated SMS notifications for demo donation approvals (not actually sent)
CREATE TABLE IF NOT EXISTS demo_sms_notifications (
    id                  BIGSERIAL PRIMARY KEY,
    demo_donation_id    VARCHAR(30) NOT NULL REFERENCES demo_donations(demo_donation_id) ON DELETE CASCADE,
    mobile              VARCHAR(40),
    contact_name        VARCHAR(200),
    message             TEXT NOT NULL,
    notification_type   VARCHAR(20) NOT NULL CHECK (notification_type IN ('approved','rejected')),
    status              VARCHAR(20) NOT NULL DEFAULT 'simulated' CHECK (status IN ('simulated','sent','failed')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (demo_donation_id, notification_type)
);
CREATE INDEX IF NOT EXISTS ix_demo_sms_donation ON demo_sms_notifications (demo_donation_id);
