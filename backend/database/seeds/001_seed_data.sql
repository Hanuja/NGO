-- =====================================================================
-- OUR PEOPLE  |  Seed 001  |  Reference data + starter content
--
-- Contains NO donations, donors, volunteers or statistics: every figure on
-- the website and dashboard is computed from real records.
-- Campaign/program/news/story texts are starter content for the NGO to
-- edit or replace from the admin dashboard before launch.
-- Admin accounts are NOT seeded. Create one with:
--     php backend/database/create-admin.php
-- =====================================================================

-- Donation / campaign categories --------------------------------------
INSERT INTO campaign_categories (name, slug, description, icon, color, sort_order) VALUES
('Education',          'education',          'Access to quality learning, school supplies and scholarships.', 'GraduationCap', '#1E5AA8', 1),
('Healthcare',         'healthcare',         'Medical camps, maternal care and access to essential medicine.', 'HeartPulse',   '#E53935', 2),
('Food',               'food',               'Nutrition programmes and emergency food support for families.',  'Wheat',        '#FF8F00', 3),
('Disaster Relief',    'disaster-relief',    'Rapid response, shelter and recovery after natural disasters.',  'LifeBuoy',     '#0B3D91', 4),
('Sustainable Living', 'sustainable-living', 'Clean water, renewable energy and livelihood development.',     'Sprout',       '#43A047', 5),
('General Fund',       'general-fund',       'Directed to wherever the need is greatest.',                    'HandHeart',    '#8BC34A', 6);

-- Campaigns (goals are targets set by the NGO; raised amounts are computed) --
INSERT INTO campaigns (category_id, title, slug, summary, description, goal_amount, currency, location, start_date, status, is_featured) VALUES
((SELECT id FROM campaign_categories WHERE slug='education'), 'Back to School for Every Child', 'back-to-school-for-every-child',
 'Provide school bags, books and uniforms so children from low-income families can return to the classroom.',
 'Every year, many children miss school because their families cannot afford basic supplies. This campaign funds complete school kits, uniforms and transport support, distributed through partner schools and community leaders. Each kit is tracked from purchase to delivery and reported in our annual impact report.',
 25000, 'USD', 'Sri Lanka', CURRENT_DATE, 'active', TRUE),
((SELECT id FROM campaign_categories WHERE slug='healthcare'), 'Mobile Health Camps', 'mobile-health-camps',
 'Bring doctors, screenings and essential medicines to rural communities far from hospitals.',
 'Our mobile health camps travel to remote villages with volunteer doctors and nurses, offering free check-ups, maternal health screenings, eye tests and basic medicines. Funds cover transport, medical supplies and follow-up referrals for patients who need further treatment.',
 40000, 'USD', 'Rural districts', CURRENT_DATE, 'active', TRUE),
((SELECT id FROM campaign_categories WHERE slug='food'), 'Nourish a Family', 'nourish-a-family',
 'Monthly dry-ration packs and nutrition education for families facing food insecurity.',
 'Food insecurity affects children''s health and learning. This campaign provides monthly ration packs with rice, lentils, oil and fortified foods, alongside nutrition workshops for parents run by community health workers.',
 15000, 'USD', 'Urban and rural communities', CURRENT_DATE, 'active', TRUE),
((SELECT id FROM campaign_categories WHERE slug='disaster-relief'), 'Emergency Flood Response', 'emergency-flood-response',
 'Shelter kits, clean water and hygiene supplies for families displaced by floods.',
 'When floods strike, the first 72 hours matter most. Your support pre-positions emergency shelter kits, water purification tablets, hygiene packs and cooking sets so our response teams can reach affected families immediately.',
 50000, 'USD', 'Flood-affected regions', CURRENT_DATE, 'active', FALSE),
((SELECT id FROM campaign_categories WHERE slug='sustainable-living'), 'Clean Water Wells', 'clean-water-wells',
 'Build and maintain community wells and rainwater harvesting systems.',
 'Safe water transforms communities: fewer illnesses, more time for school and work. This campaign funds wells, rainwater harvesting tanks and local maintenance committees trained to keep systems running for years.',
 30000, 'USD', 'Dry-zone villages', CURRENT_DATE, 'active', FALSE),
((SELECT id FROM campaign_categories WHERE slug='general-fund'), 'Where Most Needed', 'where-most-needed',
 'Flexible support that lets us respond quickly wherever the need is greatest.',
 'Unrestricted gifts give OUR PEOPLE the flexibility to respond to emerging needs, sustain long-term programmes and invest in the systems that keep our work transparent and accountable.',
 0, 'USD', 'All programmes', CURRENT_DATE, 'active', FALSE);

-- Programs --------------------------------------------------------------
INSERT INTO programs (category_id, title, slug, summary, description, icon, location, status, is_featured, sort_order) VALUES
((SELECT id FROM campaign_categories WHERE slug='education'), 'Education for All', 'education-for-all',
 'Scholarships, learning centres and teacher support for children in under-served communities.',
 'Education for All works alongside schools and families to remove the barriers that keep children out of the classroom. The programme provides scholarships, after-school learning centres, digital literacy sessions and training for teachers in rural schools.',
 'GraduationCap', 'Nationwide', 'active', TRUE, 1),
((SELECT id FROM campaign_categories WHERE slug='healthcare'), 'Community Health', 'community-health',
 'Preventive care, maternal health and mobile clinics for families without easy access to hospitals.',
 'Community Health trains local health volunteers, runs mobile clinics and supports mothers through pregnancy and early childhood. We focus on prevention, early diagnosis and referrals to public hospitals.',
 'HeartPulse', 'Rural districts', 'active', TRUE, 2),
((SELECT id FROM campaign_categories WHERE slug='food'), 'Food Security', 'food-security',
 'Emergency rations, school meals and home-garden support to end hunger.',
 'Food Security combines short-term relief with long-term resilience: emergency ration packs, school meal partnerships and home-garden kits with training so families can grow nutritious food.',
 'Wheat', 'Urban and rural communities', 'active', TRUE, 3),
((SELECT id FROM campaign_categories WHERE slug='disaster-relief'), 'Disaster Response', 'disaster-response',
 'Rapid emergency response, shelter and recovery support after disasters.',
 'Our Disaster Response teams are trained to deploy within hours. We provide shelter, water, hygiene and psychosocial support, then stay to help communities rebuild homes and livelihoods.',
 'LifeBuoy', 'Disaster-affected regions', 'active', FALSE, 4),
((SELECT id FROM campaign_categories WHERE slug='sustainable-living'), 'Sustainable Living', 'sustainable-living',
 'Clean water, renewable energy and livelihood training for resilient communities.',
 'Sustainable Living invests in solutions communities can own: wells and rainwater harvesting, solar lighting, climate-smart agriculture and small-business training for women and youth.',
 'Sprout', 'Dry-zone villages', 'active', FALSE, 5),
((SELECT id FROM campaign_categories WHERE slug='general-fund'), 'Child Protection', 'child-protection',
 'Safe spaces, awareness and support services that protect children from harm.',
 'Child Protection runs child-friendly spaces, awareness sessions for parents and teachers, and referral pathways with local authorities so every child can grow up safe.',
 'ShieldCheck', 'Nationwide', 'active', TRUE, 6);

-- News -------------------------------------------------------------------
INSERT INTO news (title, slug, excerpt, content, category, author, status, is_featured, published_at) VALUES
('OUR PEOPLE launches its international donation platform', 'care-protect-launches-international-donation-platform',
 'Supporters around the world can now give securely in their own currency.',
 'OUR PEOPLE has launched a secure international donation platform that lets supporters give in multiple currencies through a gateway-hosted checkout. Every donation is verified by our payment provider before it is recorded, and donors receive an automatic receipt by email.

We are committed to transparency: campaign progress on our website is calculated directly from verified donations.',
 'Announcements', 'OUR PEOPLE Team', 'published', TRUE, NOW()),
('Volunteers wanted for our community health camps', 'volunteers-wanted-community-health-camps',
 'Doctors, nurses and community organisers can join our next round of mobile health camps.',
 'Our mobile health camps depend on volunteers. We are looking for medical professionals, translators, logistics helpers and community organisers. Apply through the Volunteer page and our team will contact you with upcoming dates and training sessions.',
 'Volunteering', 'Programmes Team', 'published', FALSE, NOW() - INTERVAL '2 days'),
('How we protect your donation', 'how-we-protect-your-donation',
 'A look at the safeguards that keep every gift secure and accountable.',
 'Card details are entered only on our payment provider''s secure hosted page; OUR PEOPLE never sees or stores them. Payments are confirmed server-to-server with signed notifications, and every action in our admin system is recorded in an audit log.',
 'Transparency', 'Finance Team', 'published', FALSE, NOW() - INTERVAL '5 days');

-- PLACEHOLDERS: stories and testimonials stay hidden drafts until replaced with real, consented content.
-- Impact stories -----------------------------------------------------------
INSERT INTO impact_stories (program_id, title, slug, summary, content, beneficiary_name, location, status, is_featured, published_at) VALUES
((SELECT id FROM programs WHERE slug='education-for-all'), 'A classroom of her own', 'a-classroom-of-her-own',
 'With a scholarship and a school kit, a young student returned to class and now dreams of becoming a teacher.',
 'After her family lost their income, she stopped attending school. An OUR PEOPLE scholarship covered her uniforms, books and transport. Today she is back in the classroom and helps younger children read at our learning centre.

(Starter story — replace with a consented story from your programme team.)',
 'Student, Grade 8', 'Sri Lanka', 'draft', TRUE, NULL),
((SELECT id FROM programs WHERE slug='community-health'), 'Healthy mothers, healthy futures', 'healthy-mothers-healthy-futures',
 'Regular check-ups at a mobile health camp helped an expectant mother deliver safely.',
 'Living hours from the nearest hospital, she relied on our mobile health camp for antenatal check-ups. Early screening identified a risk, and our team arranged a referral that kept mother and baby safe.

(Starter story — replace with a consented story from your programme team.)',
 'Mother of two', 'Rural district', 'draft', TRUE, NULL),
((SELECT id FROM programs WHERE slug='sustainable-living'), 'Water at the doorstep', 'water-at-the-doorstep',
 'A new community well means children spend mornings at school instead of fetching water.',
 'Before the well was built, families walked long distances every day for water. Now a community committee maintains the well, and children arrive at school on time.

(Starter story — replace with a consented story from your programme team.)',
 'Village water committee', 'Dry-zone village', 'draft', FALSE, NULL);

-- Testimonials (starter content — replace with real, consented quotes) ----
INSERT INTO testimonials (name, role, quote, rating, status, sort_order) VALUES
('Volunteer', 'Health camp volunteer', 'Seeing families receive care they could not otherwise reach is the most meaningful work I have done.', 5, 'draft', 1),
('Monthly donor', 'Supporter', 'I appreciate receiving a receipt immediately and being able to see exactly which campaign my gift supports.', 5, 'draft', 2),
('Partner teacher', 'School partner', 'The school kits and learning centre have brought children back to class and kept them there.', 5, 'draft', 3);

-- Organisation settings ------------------------------------------------------
INSERT INTO organization_settings (key, value, setting_group, is_public, description) VALUES
('org_profile', '{
   "name": "OUR PEOPLE",
   "tagline": "Together We Build a Better Tomorrow.",
   "email": "info@example.org",
   "phone": "+94 00 000 0000",
   "address": "Colombo, Sri Lanka",
   "registration_number": "",
   "mission": "To care for vulnerable communities, protect children and families, and empower people to build dignified, self-reliant futures.",
   "vision": "A world where every person is safe, healthy and has the opportunity to thrive."
 }'::jsonb, 'general', TRUE, 'Organisation name, contact details, mission and vision'),
('social_links', '{"facebook": "", "instagram": "", "linkedin": "", "youtube": "", "x": ""}'::jsonb, 'general', TRUE, 'Social media profile URLs'),
('impact_metrics', '[]'::jsonb, 'impact', TRUE, 'Programme outcome figures published by the NGO, e.g. [{"label":"Children supported","value":1200,"suffix":"+"}]. Leave empty to show only live database figures.'),
('donation_settings', '{"preset_amounts": [500, 1000, 2500, 5000], "default_currency": "LKR", "min_amount": 100, "max_amount": 10000000}'::jsonb, 'donations', TRUE, 'Donation form presets and limits (amounts are in the selected currency)'),
('exchange_rates', '{"base": "USD", "note": "Indicative rates for reporting only. Update regularly from your bank or provider.", "rates": {"USD": 1, "LKR": 0.0033, "GBP": 1.27, "EUR": 1.08, "CAD": 0.72, "AUD": 0.65, "INR": 0.012, "AED": 0.2723, "SGD": 0.74, "JPY": 0.0066}}'::jsonb, 'donations', FALSE, 'Rates used to convert donations into the base reporting currency. The original amount and currency are always stored.'),
('receipt_settings', '{"signatory": "Finance Director", "footer_note": "Thank you for your generosity. Please keep this receipt for your records.", "tax_note": ""}'::jsonb, 'donations', FALSE, 'Receipt wording');

-- Starter campaign photos (files in frontend/public/images; replace them from the admin panel)
UPDATE campaigns SET image_url = '/images/campaign-school.jpg' WHERE slug = 'back-to-school-for-every-child' AND image_url IS NULL;
UPDATE campaigns SET image_url = '/images/campaign-water.jpg' WHERE slug = 'clean-water-wells' AND image_url IS NULL;
UPDATE campaigns SET image_url = 'https://i.pinimg.com/1200x/d7/e2/12/d7e2125395b0e3803134c41c8f73cf27.jpg' WHERE slug = 'mobile-health-camps' AND (image_url IS NULL OR image_url = '/images/campaign-healthcare.jpg');
