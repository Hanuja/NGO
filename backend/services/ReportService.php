<?php
declare(strict_types=1);

/**
 * Aggregations for the dashboard and reports. Only provider-verified donations
 * (successful / partially refunded) count towards totals; refunds are netted off.
 */
final class ReportService
{
    public const NET_BASE = '(d.amount_base - ROUND(d.refunded_amount * COALESCE(d.exchange_rate, 1), 2))';
    public const NET_ORIG = '(d.amount - d.refunded_amount)';
    public const VERIFIED_SQL = "d.status IN ('successful', 'partially_refunded')";

    /** Build WHERE clause from report filters (query string). */
    public static function filters(array $q, bool $verifiedOnly = false): array
    {
        $where = [];
        $p = [];
        if ($verifiedOnly) {
            $where[] = self::VERIFIED_SQL;
        }
        if (!empty($q['status']) && $q['status'] !== 'all') {
            if (!in_array($q['status'], ['pending', 'processing', 'successful', 'failed', 'cancelled', 'refunded', 'partially_refunded'], true)) {
                throw new ApiException('Invalid status filter.', 422);
            }
            $where[] = 'd.status = :status';
            $p['status'] = $q['status'];
        }
        if (!empty($q['from'])) {
            $where[] = 'COALESCE(d.paid_at, d.created_at) >= CAST(:from AS DATE)';
            $p['from'] = Validator::validate(['from' => $q['from']], ['from' => 'date'])['from'];
        }
        if (!empty($q['to'])) {
            $where[] = "COALESCE(d.paid_at, d.created_at) < CAST(:to AS DATE) + INTERVAL '1 day'";
            $p['to'] = Validator::validate(['to' => $q['to']], ['to' => 'date'])['to'];
        }
        if (!empty($q['campaign_id']) && ctype_digit((string) $q['campaign_id'])) {
            $where[] = 'd.campaign_id = :cid';
            $p['cid'] = (int) $q['campaign_id'];
        }
        if (!empty($q['category_id']) && ctype_digit((string) $q['category_id'])) {
            $where[] = 'd.category_id = :catid';
            $p['catid'] = (int) $q['category_id'];
        }
        if (!empty($q['currency']) && preg_match('/^[A-Z]{3}$/', strtoupper((string) $q['currency']))) {
            $where[] = 'd.currency = :cur';
            $p['cur'] = strtoupper((string) $q['currency']);
        }
        if (!empty($q['country']) && preg_match('/^[A-Za-z]{2}$/', (string) $q['country'])) {
            $where[] = 'dn.country = :country';
            $p['country'] = strtoupper((string) $q['country']);
        }
        if (!empty($q['frequency']) && in_array($q['frequency'], ['one_time', 'monthly'], true)) {
            $where[] = 'd.frequency = :freq';
            $p['freq'] = $q['frequency'];
        }
        if (!empty($q['search'])) {
            $where[] = "(d.reference ILIKE :s1 OR dn.email ILIKE :s2 OR (dn.first_name || ' ' || dn.last_name) ILIKE :s3 OR d.receipt_number ILIKE :s4)";
            $like = '%' . str_replace(['%', '_'], ['\%', '\_'], mb_substr((string) $q['search'], 0, 100)) . '%';
            $p += ['s1' => $like, 's2' => $like, 's3' => $like, 's4' => $like];
        }
        return [$where ? ' WHERE ' . implode(' AND ', $where) : '', $p];
    }

    public static function statistics(): array
    {
        $base = config('base_currency');
        $v = self::VERIFIED_SQL;
        $net = self::NET_BASE;
        $row = DB::first(
            "SELECT
                COALESCE(SUM({$net}) FILTER (WHERE {$v}), 0)::NUMERIC(14,2) AS total_verified,
                COUNT(*) FILTER (WHERE {$v}) AS verified_count,
                COUNT(DISTINCT d.donor_id) FILTER (WHERE {$v}) AS total_donors,
                COALESCE(SUM({$net}) FILTER (WHERE {$v} AND d.paid_at >= date_trunc('month', NOW())), 0)::NUMERIC(14,2) AS monthly_total,
                COUNT(*) FILTER (WHERE {$v} AND d.paid_at >= date_trunc('month', NOW())) AS monthly_count,
                COALESCE(SUM({$net}) FILTER (WHERE {$v} AND d.paid_at >= date_trunc('month', NOW()) - INTERVAL '1 month' AND d.paid_at < date_trunc('month', NOW())), 0)::NUMERIC(14,2) AS last_month_total,
                COUNT(*) FILTER (WHERE d.status IN ('pending', 'processing')) AS pending_payments,
                COUNT(*) FILTER (WHERE d.status IN ('refunded', 'partially_refunded')) AS refunds,
                COUNT(*) FILTER (WHERE d.status = 'failed') AS failed_payments
             FROM donations d"
        );
        $byCurrency = DB::all(
            "SELECT d.currency, SUM(" . self::NET_ORIG . ")::NUMERIC(14,2) AS total, COUNT(*) AS count
             FROM donations d WHERE {$v} GROUP BY d.currency ORDER BY total DESC"
        );
        return [
            'base_currency'           => $base,
            'total_verified_donations'=> $row['total_verified'],
            'verified_donation_count' => (int) $row['verified_count'],
            'total_donors'            => (int) $row['total_donors'],
            'monthly_donations'       => $row['monthly_total'],
            'monthly_donation_count'  => (int) $row['monthly_count'],
            'last_month_donations'    => $row['last_month_total'],
            'active_campaigns'        => (int) DB::value("SELECT COUNT(*) FROM campaigns WHERE status = 'active'"),
            'total_volunteers'        => (int) DB::value('SELECT COUNT(*) FROM volunteers'),
            'pending_volunteers'      => (int) DB::value("SELECT COUNT(*) FROM volunteers WHERE status = 'pending'"),
            'pending_payments'        => (int) $row['pending_payments'],
            'failed_payments'         => (int) $row['failed_payments'],
            'refunds'                 => (int) $row['refunds'],
            'new_messages'            => (int) DB::value("SELECT COUNT(*) FROM contact_messages WHERE status = 'new'"),
            'newsletter_subscribers'  => (int) DB::value("SELECT COUNT(*) FROM newsletter_subscribers WHERE status = 'subscribed'"),
            'active_recurring'        => (int) DB::value("SELECT COUNT(*) FROM recurring_donations WHERE status = 'active'"),
            'by_currency'             => $byCurrency,
        ];
    }

    public static function monthly(int $months = 12, ?int $year = null): array
    {
        $months = max(1, min(36, $months));
        $v = self::VERIFIED_SQL;
        $net = self::NET_BASE;
        if ($year) {
            $series = "generate_series(make_date({$year}, 1, 1), make_date({$year}, 12, 1), INTERVAL '1 month')";
        } else {
            $series = "generate_series(date_trunc('month', NOW()) - INTERVAL '" . ($months - 1) . " months', date_trunc('month', NOW()), INTERVAL '1 month')";
        }
        return array_map(fn($r) => ['month' => $r['month'], 'label' => $r['label'], 'total' => $r['total'], 'count' => (int) $r['count'], 'donors' => (int) $r['donors']], DB::all(
            "SELECT to_char(m, 'YYYY-MM') AS month, to_char(m, 'Mon YYYY') AS label,
                    COALESCE(SUM({$net}) FILTER (WHERE {$v}), 0)::NUMERIC(14,2) AS total,
                    COUNT(d.id) FILTER (WHERE {$v}) AS count,
                    COUNT(DISTINCT d.donor_id) FILTER (WHERE {$v}) AS donors
             FROM {$series} AS m
             LEFT JOIN donations d ON d.paid_at >= m AND d.paid_at < m + INTERVAL '1 month'
             GROUP BY m ORDER BY m"
        ));
    }

    public static function campaigns(?int $limit = null): array
    {
        $rows = DB::all(
            'SELECT c.id, c.title, c.slug, c.status, c.goal_amount, c.currency, cc.name AS category_name,
                    t.raised_base AS raised, t.donation_count, t.donor_count, c.start_date, c.end_date
             FROM campaigns c
             LEFT JOIN campaign_categories cc ON cc.id = c.category_id
             JOIN v_campaign_totals t ON t.campaign_id = c.id
             ORDER BY t.raised_base DESC, c.title' . ($limit ? ' LIMIT ' . (int) $limit : '')
        );
        return array_map(function ($r) {
            $goal = (float) $r['goal_amount'];
            $r['progress'] = $goal > 0 ? round((float) $r['raised'] / $goal * 100, 1) : null;
            $r['donation_count'] = (int) $r['donation_count'];
            $r['donor_count'] = (int) $r['donor_count'];
            return $r;
        }, $rows);
    }

    public static function byCountry(int $limit = 10): array
    {
        $v = self::VERIFIED_SQL;
        return DB::all(
            "SELECT dn.country, COALESCE(SUM(" . self::NET_BASE . "), 0)::NUMERIC(14,2) AS total, COUNT(*) AS count
             FROM donations d JOIN donors dn ON dn.id = d.donor_id
             WHERE {$v} GROUP BY dn.country ORDER BY total DESC LIMIT " . max(1, min(50, $limit))
        );
    }

    public static function byStatus(): array
    {
        return DB::all('SELECT d.status, COUNT(*) AS count, COALESCE(SUM(d.amount_base), 0)::NUMERIC(14,2) AS amount FROM donations d GROUP BY d.status ORDER BY count DESC');
    }

    public static function byCategory(): array
    {
        $v = self::VERIFIED_SQL;
        return DB::all(
            "SELECT COALESCE(cc.name, 'Unassigned') AS category, COALESCE(SUM(" . self::NET_BASE . "), 0)::NUMERIC(14,2) AS total, COUNT(d.id) AS count
             FROM donations d LEFT JOIN campaign_categories cc ON cc.id = d.category_id
             WHERE {$v} GROUP BY cc.name ORDER BY total DESC"
        );
    }

    /** Simple paginated PDF table used by report exports. */
    public static function pdfTable(string $title, string $subtitle, array $columns, array $rows, array $summary = []): string
    {
        $pdf = new Pdf();
        $W = Pdf::W;
        $blue = [0.043, 0.239, 0.569];
        $newPage = function () use ($pdf, $W, $blue, $title, $subtitle, $columns): float {
            $pdf->addPage();
            $pdf->rect(0, 0, $W, 70, $blue);
            $pdf->text(40, 32, 'OUR PEOPLE', 16, true, [1, 1, 1]);
            $pdf->text(40, 52, $title, 10.5, false, [0.81, 0.88, 1]);
            $pdf->text($W - 40, 32, $subtitle, 9, false, [0.81, 0.88, 1], 'right');
            $pdf->text($W - 40, 52, 'Generated ' . gmdate('d M Y H:i') . ' UTC', 8.5, false, [0.81, 0.88, 1], 'right');
            $pdf->rect(0, 70, $W, 3, [1, 0.78, 0.17]);
            $y = 100;
            $x = 40;
            $pdf->rect(36, $y - 13, $W - 72, 20, [0.949, 0.969, 1]);
            foreach ($columns as $col) {
                $pdf->text($col['align'] === 'right' ? $x + $col['w'] - 4 : $x, $y, $col['label'], 8.5, true, [0.04, 0.15, 0.25], $col['align'] === 'right' ? 'right' : 'left');
                $x += $col['w'];
            }
            return $y + 20;
        };
        $y = $newPage();
        foreach ($summary as $label => $value) {
            $pdf->text(40, $y, $label . ':', 9, false, [0.35, 0.42, 0.49]);
            $pdf->text(180, $y, (string) $value, 9, true, [0.04, 0.15, 0.25]);
            $y += 15;
        }
        if ($summary) {
            $y += 8;
        }
        foreach ($rows as $row) {
            if ($y > Pdf::H - 50) {
                $y = $newPage();
            }
            $x = 40;
            foreach ($columns as $key => $col) {
                $val = (string) ($row[$key] ?? '');
                $maxChars = (int) floor($col['w'] / 4.6);
                if (mb_strlen($val) > $maxChars) {
                    $val = mb_substr($val, 0, max(1, $maxChars - 1)) . '…';
                }
                $pdf->text($col['align'] === 'right' ? $x + $col['w'] - 4 : $x, $y, $val, 8, false, [0.04, 0.15, 0.25], $col['align'] === 'right' ? 'right' : 'left');
                $x += $col['w'];
            }
            $pdf->line(36, $y + 6, $W - 36, $y + 6, [0.9, 0.93, 0.96], 0.5);
            $y += 17;
        }
        if (!$rows) {
            $pdf->text(40, $y + 10, 'No records match the selected filters.', 10, false, [0.35, 0.42, 0.49]);
        }
        return $pdf->output($title);
    }
}
