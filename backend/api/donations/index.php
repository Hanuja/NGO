<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /donations  (admin) ?status=&from=&to=&campaign_id=&currency=&country=&frequency=&search=&page=&per_page=&format=csv
Request::requireMethod('GET');
Auth::require('donations');

[$where, $params] = ReportService::filters($_GET);
$from = 'FROM donations d
         JOIN donors dn ON dn.id = d.donor_id
         LEFT JOIN campaigns c ON c.id = d.campaign_id
         LEFT JOIN campaign_categories cc ON cc.id = d.category_id';
$select = "SELECT d.id, d.reference, d.status, d.amount, d.currency, d.amount_base, d.base_currency, d.refunded_amount,
                  d.frequency, d.is_anonymous, d.donor_type, d.gateway, d.gateway_mode, d.gateway_transaction_id,
                  d.card_brand, d.card_last4, d.payment_method, d.receipt_number, d.paid_at, d.verified_at, d.created_at,
                  dn.id AS donor_id, dn.first_name, dn.last_name, dn.email, dn.phone, dn.country, dn.organization_name,
                  c.title AS campaign_title, cc.name AS category_name";

$sortable = ['created_at' => 'd.created_at', 'paid_at' => 'd.paid_at', 'amount' => 'd.amount_base', 'status' => 'd.status'];
$sort = $sortable[Request::query('sort', '')] ?? 'd.created_at';
$dir = strtolower((string) Request::query('order', 'desc')) === 'asc' ? 'ASC' : 'DESC';

if (Request::query('format') === 'csv') {
    $rows = DB::all("{$select} {$from}{$where} ORDER BY {$sort} {$dir} NULLS LAST LIMIT 50000", $params);
    Audit::log('export', 'donations', null, null, ['format' => 'csv', 'filters' => array_intersect_key($_GET, array_flip(['status', 'from', 'to', 'campaign_id', 'currency', 'country', 'search']))]);
    Csv::download('donations-' . gmdate('Ymd-His') . '.csv', [
        'id' => 'Donation ID', 'reference' => 'Order ID', 'receipt_number' => 'Receipt', 'status' => 'Status', 'amount' => 'Amount', 'currency' => 'Currency',
        'amount_base' => 'Amount (' . config('base_currency') . ')', 'refunded_amount' => 'Refunded', 'frequency' => 'Frequency',
        'first_name' => 'First name', 'last_name' => 'Last name', 'email' => 'Email', 'phone' => 'Phone', 'country' => 'Country',
        'donor_type' => 'Donor type', 'organization_name' => 'Organization', 'is_anonymous' => 'Anonymous',
        'campaign_title' => 'Campaign', 'category_name' => 'Cause', 'card_brand' => 'Card', 'gateway' => 'Gateway',
        'gateway_mode' => 'Mode', 'gateway_transaction_id' => 'Transaction ID', 'payment_method' => 'Payment method',
        'paid_at' => 'Paid at', 'verified_at' => 'Verified at', 'created_at' => 'Created at',
    ], $rows);
}

[$page, $perPage, $offset] = pagination_params(20);
$total = (int) DB::value("SELECT COUNT(*) {$from}{$where}", $params);
$rows = DB::all("{$select} {$from}{$where} ORDER BY {$sort} {$dir} NULLS LAST, d.id DESC LIMIT {$perPage} OFFSET {$offset}", $params);
$summary = DB::first(
    'SELECT COALESCE(SUM(' . ReportService::NET_BASE . ') FILTER (WHERE ' . ReportService::VERIFIED_SQL . "), 0)::NUMERIC(14,2) AS verified_total,
            COUNT(*) FILTER (WHERE " . ReportService::VERIFIED_SQL . ") AS verified_count {$from}{$where}",
    $params
);

Response::success($rows, 'Donations retrieved successfully', 200, pagination_meta($total, $page, $perPage) + [
    'verified_total' => $summary['verified_total'],
    'verified_count' => (int) $summary['verified_count'],
    'base_currency'  => config('base_currency'),
]);
