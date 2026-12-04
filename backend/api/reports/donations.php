<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /reports/donations ?from=&to=&status=&campaign_id=&currency=&country=&format=json|csv|pdf
// Without a status filter only verified donations are included.
Request::requireMethod('GET');
Auth::require('reports');

$verifiedOnly = empty($_GET['status']);
[$where, $p] = ReportService::filters($_GET, $verifiedOnly);
$from = 'FROM donations d JOIN donors dn ON dn.id = d.donor_id
         LEFT JOIN campaigns c ON c.id = d.campaign_id LEFT JOIN campaign_categories cc ON cc.id = d.category_id';
$rows = DB::all(
    "SELECT d.reference, d.receipt_number, d.status, d.amount, d.currency, d.amount_base, d.refunded_amount, d.frequency,
            d.is_anonymous, COALESCE(d.paid_at, d.created_at) AS date, dn.first_name, dn.last_name, dn.email, dn.country,
            COALESCE(c.title, cc.name, 'General Fund') AS supporting, d.gateway_mode
     {$from}{$where} ORDER BY COALESCE(d.paid_at, d.created_at) DESC LIMIT 20000",
    $p
);
$sum = DB::first(
    'SELECT COUNT(*) AS count, COUNT(DISTINCT d.donor_id) AS donors,
            COALESCE(SUM(' . ReportService::NET_BASE . ') FILTER (WHERE ' . ReportService::VERIFIED_SQL . "), 0)::NUMERIC(14,2) AS net_total,
            COALESCE(AVG(d.amount_base) FILTER (WHERE " . ReportService::VERIFIED_SQL . "), 0)::NUMERIC(14,2) AS average
     {$from}{$where}",
    $p
);
$base = config('base_currency');
$summary = [
    'donations'     => (int) $sum['count'],
    'donors'        => (int) $sum['donors'],
    'net_total'     => $sum['net_total'],
    'average'       => $sum['average'],
    'base_currency' => $base,
    'by_currency'   => DB::all("SELECT d.currency, SUM(" . ReportService::NET_ORIG . ")::NUMERIC(14,2) AS total, COUNT(*) AS count {$from}{$where} GROUP BY d.currency ORDER BY total DESC", $p),
];

$format = Request::query('format', 'json');
if ($format !== 'json') {
    Audit::log('export', 'report_donations', null, null, ['format' => $format, 'filters' => $_GET]);
}
if ($format === 'csv') {
    Csv::download('donation-report-' . gmdate('Ymd') . '.csv', [
        'date' => 'Date', 'reference' => 'Reference', 'receipt_number' => 'Receipt', 'status' => 'Status',
        'first_name' => 'First name', 'last_name' => 'Last name', 'email' => 'Email', 'country' => 'Country',
        'supporting' => 'Supporting', 'frequency' => 'Frequency', 'amount' => 'Amount', 'currency' => 'Currency',
        'refunded_amount' => 'Refunded', 'amount_base' => "Amount ({$base})", 'gateway_mode' => 'Mode',
    ], $rows);
}
if ($format === 'pdf') {
    $cols = [
        'date'      => ['label' => 'Date', 'w' => 62, 'align' => 'left'],
        'reference' => ['label' => 'Reference', 'w' => 100, 'align' => 'left'],
        'donor'     => ['label' => 'Donor', 'w' => 110, 'align' => 'left'],
        'supporting'=> ['label' => 'Supporting', 'w' => 100, 'align' => 'left'],
        'status'    => ['label' => 'Status', 'w' => 62, 'align' => 'left'],
        'amount'    => ['label' => 'Amount', 'w' => 81, 'align' => 'right'],
    ];
    $pdfRows = array_map(fn($r) => [
        'date' => substr((string) $r['date'], 0, 10), 'reference' => $r['reference'],
        'donor' => $r['first_name'] . ' ' . $r['last_name'], 'supporting' => $r['supporting'],
        'status' => $r['status'], 'amount' => money_format_plain($r['amount'], $r['currency']),
    ], $rows);
    $range = trim(($_GET['from'] ?? 'All time') . ' – ' . ($_GET['to'] ?? 'today'));
    Response::file(ReportService::pdfTable('Donation report', $range, $cols, $pdfRows, [
        'Donations' => $summary['donations'],
        'Unique donors' => $summary['donors'],
        "Net verified total ({$base})" => number_format((float) $summary['net_total'], 2),
        "Average gift ({$base})" => number_format((float) $summary['average'], 2),
    ]), 'donation-report-' . gmdate('Ymd') . '.pdf', 'application/pdf');
}

Response::success(['summary' => $summary, 'rows' => array_slice($rows, 0, 500)], 'Report generated successfully');
