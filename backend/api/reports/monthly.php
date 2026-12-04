<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /reports/monthly ?year=2026 | ?months=12  &format=json|csv|pdf
Request::requireMethod('GET');
Auth::require('reports');
$year = Request::queryInt('year');
if ($year !== null && ($year < 2000 || $year > 2100)) {
    throw new ApiException('Invalid year.', 422);
}
$rows = ReportService::monthly(Request::queryInt('months', 12), $year);
$base = config('base_currency');
$format = Request::query('format', 'json');

if ($format === 'csv') {
    Audit::log('export', 'report_monthly', null, null, ['format' => 'csv']);
    Csv::download('monthly-report-' . ($year ?? 'last-' . count($rows)) . '.csv', ['month' => 'Month', 'total' => "Net verified ({$base})", 'count' => 'Donations', 'donors' => 'Donors'], $rows);
}
if ($format === 'pdf') {
    Audit::log('export', 'report_monthly', null, null, ['format' => 'pdf']);
    $cols = [
        'label'  => ['label' => 'Month', 'w' => 175, 'align' => 'left'],
        'total'  => ['label' => "Net verified ({$base})", 'w' => 140, 'align' => 'right'],
        'count'  => ['label' => 'Donations', 'w' => 100, 'align' => 'right'],
        'donors' => ['label' => 'Donors', 'w' => 100, 'align' => 'right'],
    ];
    $grand = array_reduce($rows, fn($c, $r) => $c + (float) $r['total'], 0.0);
    Response::file(ReportService::pdfTable('Monthly donations', $year ? (string) $year : 'Last ' . count($rows) . ' months', $cols, array_map(fn($r) => [
        'label' => $r['label'], 'total' => number_format((float) $r['total'], 2), 'count' => (string) $r['count'], 'donors' => (string) $r['donors'],
    ], $rows), ["Total ({$base})" => number_format($grand, 2)]), 'monthly-report.pdf', 'application/pdf');
}
Response::success($rows, 'Monthly report generated successfully', 200, ['base_currency' => $base]);
