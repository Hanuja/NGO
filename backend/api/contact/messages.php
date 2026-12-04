<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /contact/messages (admin) ?status=&search=&page=&per_page=&format=csv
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
    $like = '%' . str_replace(['%', '_'], ['\%', '\_'], mb_substr($search, 0, 100)) . '%';
    $where[] = '(name ILIKE :s1 OR email ILIKE :s2 OR subject ILIKE :s3 OR message ILIKE :s4)';
    $p += ['s1' => $like, 's2' => $like, 's3' => $like, 's4' => $like];
}
$w = $where ? ' WHERE ' . implode(' AND ', $where) : '';

if (Request::query('format') === 'csv') {
    Audit::log('export', 'contact_messages', null, null, ['format' => 'csv']);
    Csv::download('messages-' . gmdate('Ymd') . '.csv', [
        'id' => 'ID', 'name' => 'Name', 'email' => 'Email', 'phone' => 'Phone', 'subject' => 'Subject',
        'message' => 'Message', 'status' => 'Status', 'created_at' => 'Received at',
    ], DB::all("SELECT * FROM contact_messages{$w} ORDER BY created_at DESC", $p));
}

[$page, $perPage, $offset] = pagination_params(20);
$total = (int) DB::value("SELECT COUNT(*) FROM contact_messages{$w}", $p);
$rows = DB::all("SELECT * FROM contact_messages{$w} ORDER BY created_at DESC, id DESC LIMIT {$perPage} OFFSET {$offset}", $p);
$counts = DB::all('SELECT status, COUNT(*) AS count FROM contact_messages GROUP BY status');
Response::success($rows, 'Messages retrieved successfully', 200, pagination_meta($total, $page, $perPage) + ['status_counts' => array_column($counts, 'count', 'status')]);
