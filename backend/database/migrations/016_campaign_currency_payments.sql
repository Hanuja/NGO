-- Preserve the donor-selected currency for the gateway charge while retaining
-- the campaign-currency amount separately for fundraising totals.
ALTER TABLE donations
    ADD COLUMN IF NOT EXISTS campaign_exchange_rate NUMERIC(20, 8);

CREATE OR REPLACE VIEW v_campaign_totals AS
SELECT c.id AS campaign_id,
       COALESCE(SUM(d.amount_base - ROUND(d.refunded_amount * COALESCE(d.exchange_rate, 1), 2))
                FILTER (WHERE d.status IN ('successful', 'partially_refunded')), 0)::NUMERIC(14,2) AS raised_base,
       COUNT(d.id) FILTER (WHERE d.status IN ('successful', 'partially_refunded')) AS donation_count,
       COUNT(DISTINCT d.donor_id) FILTER (WHERE d.status IN ('successful', 'partially_refunded')) AS donor_count,
       COALESCE(SUM(COALESCE(d.converted_amount, d.amount)
                    - ROUND(d.refunded_amount * COALESCE(d.campaign_exchange_rate, 1), 2))
                FILTER (WHERE d.status IN ('successful', 'partially_refunded')
                          AND d.verified_at IS NOT NULL
                          AND COALESCE(d.settlement_currency, d.currency) = c.currency), 0)::NUMERIC(14,2) AS raised_amount
FROM campaigns c
LEFT JOIN donations d ON d.campaign_id = c.id
GROUP BY c.id;
