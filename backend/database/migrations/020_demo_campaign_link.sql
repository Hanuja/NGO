-- Link demo donations to campaigns so verified demo donations update campaign progress
ALTER TABLE demo_donations ADD COLUMN IF NOT EXISTS campaign_id INTEGER;
CREATE INDEX IF NOT EXISTS ix_demo_donations_campaign ON demo_donations (campaign_id);
