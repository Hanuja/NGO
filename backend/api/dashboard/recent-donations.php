<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /dashboard/recent-donations?limit=10 (admin)
Request::requireMethod('GET');
Auth::require('dashboard');
$limit = min(50, max(1, Request::queryInt('limit', 10)));
$rows = DB::all(
    "SELECT d.id, d.reference, d.status, d.amount, d.currency, d.amount_base, d.frequency, d.is_anonymous, d.gateway_mode,
            d.paid_at, d.created_at, dn.first_name, dn.last_name, dn.country, COALESCE(c.title, cc.name) AS supporting
     FROM donations d JOIN donors dn ON dn.id = d.donor_id
     LEFT JOIN campaigns c ON c.id = d.campaign_id LEFT JOIN campaign_categories cc ON cc.id = d.category_id
     ORDER BY d.created_at DESC LIMIT {$limit}"
);
Response::success($rows, 'Recent donations retrieved successfully');
