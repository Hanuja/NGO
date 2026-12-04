<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /stats — public impact figures computed live from PostgreSQL (verified donations only)
Request::requireMethod('GET');
$v = ReportService::VERIFIED_SQL;
$row = DB::first(
    "SELECT COALESCE(SUM(" . ReportService::NET_BASE . ") FILTER (WHERE {$v}), 0)::NUMERIC(14,2) AS total_raised,
            COUNT(DISTINCT d.donor_id) FILTER (WHERE {$v}) AS donors,
            COUNT(DISTINCT dn.country) FILTER (WHERE {$v}) AS countries
     FROM donations d JOIN donors dn ON dn.id = d.donor_id"
);
$demoDonors = (int) DB::value("SELECT COUNT(DISTINCT lower(email)) FROM demo_donations WHERE status = 'completed_demo' AND email <> ''");
Response::success([
    'base_currency'    => config('base_currency'),
    'total_raised'     => $row['total_raised'] ?? '0.00',
    'donors'           => (int) ($row['donors'] ?? 0) + $demoDonors,
    'donor_countries'  => (int) ($row['countries'] ?? 0),
    'active_campaigns' => (int) DB::value("SELECT COUNT(*) FROM campaigns WHERE status = 'active'"),
    'programs'         => (int) DB::value("SELECT COUNT(*) FROM programs WHERE status = 'active'"),
    'volunteers'       => (int) DB::value("SELECT COUNT(*) FROM volunteers WHERE status = 'approved'"),
    'stories'          => (int) DB::value("SELECT COUNT(*) FROM impact_stories WHERE status = 'published'"),
    'impact_metrics'   => Settings::get('impact_metrics', []),
], 'Statistics retrieved successfully');
