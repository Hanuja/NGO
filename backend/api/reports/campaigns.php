<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /reports/campaigns ?format=json|csv|pdf — verified totals per campaign
Request::requireMethod('GET');
Auth::require('reports');
$rows = ReportService::campaigns();
$base = config('base_currency');
$format = Request::query('format', 'json');

if ($format === 'csv') {
    Audit::log('export', 'report_campaigns', null, null, ['format' => 'csv']);
    Csv::download('campaign-report-' . gmdate('Ymd') . '.csv', [
        'title' => 'Campaign', 'category_name' => 'Cause', 'status' => 'Status', 'goal_amount' => "Goal ({$base})",
        'raised' => "Raised ({$base})", 'progress' => 'Progress %', 'donation_count' => 'Donations', 'donor_count' => 'Donors',
        'start_date' => 'Start', 'end_date' => 'End',
    ], $rows);
}
if ($format === 'pdf') {
    Audit::log('export', 'report_campaigns', null, null, ['format' => 'pdf']);
    $cols = [
        'title'    => ['label' => 'Campaign', 'w' => 175, 'align' => 'left'],
        'status'   => ['label' => 'Status', 'w' => 60, 'align' => 'left'],
        'goal'     => ['label' => "Goal ({$base})", 'w' => 80, 'align' => 'right'],
        'raised'   => ['label' => "Raised ({$base})", 'w' => 85, 'align' => 'right'],
        'progress' => ['label' => 'Progress', 'w' => 55, 'align' => 'right'],
        'count'    => ['label' => 'Gifts', 'w' => 60, 'align' => 'right'],
    ];
    $pdfRows = array_map(fn($r) => [
        'title' => $r['title'], 'status' => $r['status'], 'goal' => number_format((float) $r['goal_amount'], 2),
        'raised' => number_format((float) $r['raised'], 2), 'progress' => $r['progress'] === null ? '-' : $r['progress'] . '%',
        'count' => (string) $r['donation_count'],
    ], $rows);
    Response::file(ReportService::pdfTable('Campaign performance', 'All campaigns', $cols, $pdfRows), 'campaign-report-' . gmdate('Ymd') . '.pdf', 'application/pdf');
}
Response::success($rows, 'Campaign report generated successfully', 200, ['base_currency' => $base]);
