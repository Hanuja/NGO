-- =====================================================================
-- OUR PEOPLE  |  Migration 002  |  Rebrand from CARE PROTECT
-- Updates data in databases that were seeded before the rebrand.
-- On a fresh install this runs before the seeds and changes nothing.
-- Slugs are left unchanged so existing links keep working.
-- =====================================================================

-- Organisation name and tagline (only where they still hold the old values)
UPDATE organization_settings
SET value = jsonb_set(value, '{name}', '"OUR PEOPLE"'), updated_at = NOW()
WHERE key = 'org_profile' AND value->>'name' = 'CARE PROTECT';

UPDATE organization_settings
SET value = jsonb_set(value, '{tagline}', '"Together We Build a Better Tomorrow."'), updated_at = NOW()
WHERE key = 'org_profile' AND value->>'tagline' = 'We Care, We Protect, We Empower';

-- Starter content that mentions the old name
UPDATE campaigns SET
    summary     = REPLACE(summary, 'CARE PROTECT', 'OUR PEOPLE'),
    description = REPLACE(description, 'CARE PROTECT', 'OUR PEOPLE')
WHERE summary LIKE '%CARE PROTECT%' OR description LIKE '%CARE PROTECT%';

UPDATE programs SET
    summary     = REPLACE(summary, 'CARE PROTECT', 'OUR PEOPLE'),
    description = REPLACE(description, 'CARE PROTECT', 'OUR PEOPLE')
WHERE summary LIKE '%CARE PROTECT%' OR description LIKE '%CARE PROTECT%';

UPDATE news SET
    title   = REPLACE(title, 'CARE PROTECT', 'OUR PEOPLE'),
    excerpt = REPLACE(excerpt, 'CARE PROTECT', 'OUR PEOPLE'),
    content = REPLACE(content, 'CARE PROTECT', 'OUR PEOPLE'),
    author  = REPLACE(author, 'CARE PROTECT', 'OUR PEOPLE')
WHERE title LIKE '%CARE PROTECT%' OR excerpt LIKE '%CARE PROTECT%' OR content LIKE '%CARE PROTECT%' OR author LIKE '%CARE PROTECT%';

UPDATE impact_stories SET
    summary = REPLACE(summary, 'CARE PROTECT', 'OUR PEOPLE'),
    content = REPLACE(REPLACE(content, 'A CARE PROTECT scholarship', 'An OUR PEOPLE scholarship'), 'CARE PROTECT', 'OUR PEOPLE')
WHERE summary LIKE '%CARE PROTECT%' OR content LIKE '%CARE PROTECT%';
