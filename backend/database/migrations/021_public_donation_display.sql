-- Public donation display consent for demo donations
ALTER TABLE demo_donations ADD COLUMN IF NOT EXISTS show_publicly BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE demo_donations ADD COLUMN IF NOT EXISTS public_name VARCHAR(120);
CREATE INDEX IF NOT EXISTS ix_demo_donations_public ON demo_donations (campaign_id) WHERE show_publicly AND status = 'completed_demo';
