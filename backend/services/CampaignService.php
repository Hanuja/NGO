<?php
declare(strict_types=1);

/**
 * Campaign fundraising figures and lifecycle actions.
 * Raised amounts always come from v_campaign_totals (verified donations aggregated in SQL);
 * no running total is stored anywhere.
 */
final class CampaignService
{
    /**
     * percentage         = raised / target * 100
     * display_percentage = min(percentage, 100)
     * remaining_amount   = max(target - raised, 0)
     */
    public static function progress(string $target, string $raised): array
    {
        $t = (float) $target;
        $r = (float) $raised;
        $pct = $t > 0 ? round($r / $t * 100, 2) : null;
        return [
            'target_amount'      => number_format($t, 2, '.', ''),
            'raised_amount'      => number_format($r, 2, '.', ''),
            'percentage'         => $pct,
            'display_percentage' => $pct === null ? null : min(100.0, $pct),
            'progress'           => $pct === null ? 0 : min(100.0, $pct),
            'remaining_amount'   => number_format(max(0, $t - $r), 2, '.', ''),
        ];
    }

    /** Public fundraising summary for one visible campaign. */
    public static function summary(int $id): ?array
    {
        $row = DB::first(
            "SELECT c.id, c.title, c.slug, c.status, c.currency, c.goal_amount, c.end_date,
                    COALESCE(t.raised_amount, 0) AS raised_amount, COALESCE(t.donation_count, 0) AS donation_count,
                    COALESCE(t.donor_count, 0) AS donor_count
             FROM campaigns c LEFT JOIN v_campaign_totals t ON t.campaign_id = c.id
             WHERE c.id = :id AND c.deleted_at IS NULL AND c.status IN ('active', 'paused', 'completed')",
            ['id' => $id]
        );
        if (!$row) {
            return null;
        }
        $last = DB::first(
            "SELECT amount, currency, created_at FROM donations
             WHERE campaign_id = :id AND status IN ('successful','partially_refunded')
             ORDER BY created_at DESC LIMIT 1",
            ['id' => $id]
        );
        // Verified demo donations (completed_demo) in the campaign's own currency also count toward progress.
        $demo = DB::first(
            "SELECT COALESCE(SUM(amount),0) AS raised, COUNT(*) AS cnt, COUNT(DISTINCT email) AS donors
             FROM demo_donations WHERE campaign_id = :id AND status = 'completed_demo'",
            ['id' => $id]
        );
        $demoRaised = (string) ($demo['raised'] ?? '0');
        $raisedTotal = bcadd((string) $row['raised_amount'], $demoRaised, 2);
        return [
            'last_donation' => $last ? ['amount' => $last['amount'], 'currency' => $last['currency'], 'at' => $last['created_at']] : null,
            'campaign_id'         => (int) $row['id'],
            'title'               => $row['title'],
            'slug'                => $row['slug'],
            'status'              => $row['status'],
            'currency'            => $row['currency'],
            'donation_count'      => (int) $row['donation_count'] + (int) ($demo['cnt'] ?? 0),
            'donor_count'         => (int) $row['donor_count'] + (int) ($demo['donors'] ?? 0),
            'accepting_donations' => $row['status'] === 'active' && ($row['end_date'] === null || $row['end_date'] >= date('Y-m-d')),
        ] + self::progress((string) $row['goal_amount'], $raisedTotal);
    }

    /** Campaign dashboard figures (admin). Money totals are grouped by currency. */
    public static function dashboard(): array
    {
        $counts = DB::first(
            "SELECT COUNT(*) AS total,
                    COUNT(*) FILTER (WHERE status = 'active') AS active,
                    COUNT(*) FILTER (WHERE status = 'draft') AS draft,
                    COUNT(*) FILTER (WHERE status = 'paused') AS paused,
                    COUNT(*) FILTER (WHERE status = 'completed') AS completed,
                    COUNT(*) FILTER (WHERE status = 'archived') AS archived
             FROM campaigns WHERE deleted_at IS NULL"
        );
        $targets = DB::all(
            "SELECT currency, SUM(goal_amount)::NUMERIC(16,2) AS total
             FROM campaigns WHERE deleted_at IS NULL AND status <> 'archived' GROUP BY currency"
        );
        $collected = DB::all(
            "SELECT c.currency,
                    SUM(COALESCE(d.converted_amount, d.amount)
                        - ROUND(d.refunded_amount * COALESCE(d.campaign_exchange_rate, 1), 2))::NUMERIC(16,2) AS total,
                    COUNT(*) AS donations
             FROM donations d JOIN campaigns c ON c.id = d.campaign_id
             WHERE d.status IN ('successful', 'partially_refunded') AND d.verified_at IS NOT NULL
               AND COALESCE(d.settlement_currency, d.currency) = c.currency
             GROUP BY c.currency"
        );
        $verified = (int) DB::value(
            "SELECT COUNT(*) FROM donations WHERE status IN ('successful', 'partially_refunded') AND verified_at IS NOT NULL"
        );
        $pending = (int) DB::value("SELECT COUNT(*) FROM donations WHERE status IN ('pending', 'processing')");

        $byCurrency = static function (array $rows): array {
            $out = [];
            foreach ($rows as $r) {
                $out[$r['currency']] = $r['total'];
            }
            return $out;
        };
        $collectedMap = $byCurrency($collected);
        $targetMap = $byCurrency($targets);

        return [
            'campaigns'               => array_map('intval', $counts),
            'verified_donations'      => $verified,
            'pending_payments'        => $pending,
            'funds_collected'         => $collectedMap,
            'campaign_targets'        => $targetMap,
            'funds_collected_lkr'     => $collectedMap['LKR'] ?? '0.00',
            'campaign_targets_lkr'    => $targetMap['LKR'] ?? '0.00',
        ];
    }

    /**
     * Delete a campaign. Campaigns with any donation record are never removed:
     * they are archived and soft-deleted so the donation history stays intact.
     */
    public static function delete(int $id): array
    {
        return DB::transaction(function () use ($id) {
            $existing = DB::first('SELECT * FROM campaigns WHERE id = :id FOR UPDATE', ['id' => $id]);
            if (!$existing) {
                throw new ApiException('Campaign not found.', 404);
            }
            if ($existing['deleted_at'] !== null) {
                throw new ApiException('This campaign is already deleted.', 409);
            }
            $hasDonations = (bool) DB::value('SELECT 1 FROM donations WHERE campaign_id = :id LIMIT 1', ['id' => $id])
                || (bool) DB::value('SELECT 1 FROM recurring_donations WHERE campaign_id = :id LIMIT 1', ['id' => $id]);
            if ($hasDonations) {
                $row = DB::first(
                    "UPDATE campaigns SET deleted_at = NOW(), status = 'archived', is_featured = FALSE WHERE id = :id RETURNING *",
                    ['id' => $id]
                );
                Audit::log('soft_delete', 'campaign', $id, ['status' => $existing['status'], 'deleted_at' => null], ['status' => 'archived', 'deleted_at' => $row['deleted_at']]);
                return ['id' => $id, 'mode' => 'archived', 'message' => 'Campaign archived. It has donation records, so it was hidden instead of being permanently deleted.'];
            }
            DB::delete('campaigns', $id);
            Audit::log('delete', 'campaign', $id, $existing, null);
            return ['id' => $id, 'mode' => 'deleted', 'message' => 'Campaign deleted permanently.'];
        });
    }

    /** Bring back a soft-deleted campaign as a hidden draft. */
    public static function restore(int $id): array
    {
        return DB::transaction(function () use ($id) {
            $existing = DB::first('SELECT * FROM campaigns WHERE id = :id FOR UPDATE', ['id' => $id]);
            if (!$existing || $existing['deleted_at'] === null) {
                throw new ApiException('Deleted campaign not found.', 404);
            }
            DB::run("UPDATE campaigns SET deleted_at = NULL, status = 'draft' WHERE id = :id", ['id' => $id]);
            Audit::log('restore', 'campaign', $id, ['deleted_at' => $existing['deleted_at'], 'status' => $existing['status']], ['deleted_at' => null, 'status' => 'draft']);
            return ['id' => $id];
        });
    }
}
