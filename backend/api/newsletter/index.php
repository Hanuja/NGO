<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /newsletter (admin) ?status=&search=&page=&format=csv
Request::requireMethod('GET');
Auth::require('people');
$where = [];
$p = [];
$status = Request::query('status');
if ($status && $status !== 'all') {
    $where[] = 'status = :status';
    $p['status'] = (string) $status;
}
$search = (string) Request::query('search', '');
if ($search !== '') {
    $where[] = '(email ILIKE :s1 OR name ILIKE :s2)';
    $like = '%' . str_replace(['%', '_'], ['\%', '\_'], mb_substr($search, 0, 100)) . '%';
    $p += ['s1' => $like, 's2' => $like];
}
$w = $where ? ' WHERE ' . implode(' AND ', $where) : '';
if (Request::query('format') === 'csv') {
    Audit::log('export', 'newsletter_subscribers', null, null, ['format' => 'csv']);
    Csv::download('newsletter-' . gmdate('Ymd') . '.csv', ['email' => 'Email', 'name' => 'Name', 'status' => 'Status', 'subscribed_at' => 'Subscribed at'], DB::all("SELECT * FROM newsletter_subscribers{$w} ORDER BY subscribed_at DESC", $p));
}
[$page, $perPage, $offset] = pagination_params(25);
$total = (int) DB::value("SELECT COUNT(*) FROM newsletter_subscribers{$w}", $p);
$rows = DB::all("SELECT * FROM newsletter_subscribers{$w} ORDER BY subscribed_at DESC, id DESC LIMIT {$perPage} OFFSET {$offset}", $p);
Response::success($rows, 'Subscribers retrieved successfully', 200, pagination_meta($total, $page, $perPage));
