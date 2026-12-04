-- Demo OTP verification for approved demo donations
ALTER TABLE demo_donations DROP CONSTRAINT IF EXISTS demo_donations_status_check;
ALTER TABLE demo_donations ADD CONSTRAINT demo_donations_status_check
    CHECK (status IN ('pending_admin_approval','approved_demo','rejected_demo','completed_demo'));
ALTER TABLE demo_donations ADD COLUMN IF NOT EXISTS otp_hash VARCHAR(255);
ALTER TABLE demo_donations ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMPTZ;
ALTER TABLE demo_donations ADD COLUMN IF NOT EXISTS otp_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE demo_donations ADD COLUMN IF NOT EXISTS otp_verified_at TIMESTAMPTZ;

ALTER TABLE demo_sms_notifications DROP CONSTRAINT IF EXISTS demo_sms_notifications_notification_type_check;
ALTER TABLE demo_sms_notifications ADD CONSTRAINT demo_sms_notifications_notification_type_check
    CHECK (notification_type IN ('approved','rejected','verified'));
