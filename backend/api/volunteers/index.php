<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /volunteers (admin) ?status=&search=&availability=&page=&per_page=&format=csv
Request::requireMethod('GET');
Auth::require('people');

$where = [];
$p = [];
$status = Request::query('status');
if ($status && $status !== 'all') {
    $where[] = 'status = :status';
    $p['status'] = (string) $status;
}
$availability = Request::query('availability');
if ($availability && $availability !== 'all') {
    $where[] = 'availability = :av';
    $p['av'] = (string) $availability;
}
$search = (string) Request::query('search', '');
if ($search !== '') {
    $like = '%' . str_replace(['%', '_'], ['\%', '\_'], mb_substr($search, 0, 100)) . '%';
    $where[] = "((first_name || ' ' || last_name) ILIKE :s1 OR email ILIKE :s2 OR city ILIKE :s3 OR skills ILIKE :s4)";
    $p += ['s1' => $like, 's2' => $like, 's3' => $like, 's4' => $like];
}
$w = $where ? ' WHERE ' . implode(' AND ', $where) : '';

if (Request::query('format') === 'csv') {
    $rows = array_map(fn($r) => decode_json_fields($r, ['interests']), DB::all("SELECT * FROM volunteers{$w} ORDER BY created_at DESC", $p));
    Audit::log('export', 'volunteers', null, null, ['format' => 'csv']);
    Csv::download('volunteers-' . gmdate('Ymd') . '.csv', [
        'id' => 'ID', 'first_name' => 'First name', 'last_name' => 'Last name', 'email' => 'Email', 'phone' => 'Phone',
        'country' => 'Country', 'city' => 'City', 'interests' => 'Interests', 'availability' => 'Availability',
        'skills' => 'Skills', 'status' => 'Status', 'created_at' => 'Applied at',
    ], $rows);
}

[$page, $perPage, $offset] = pagination_params(20);
$total = (int) DB::value("SELECT COUNT(*) FROM volunteers{$w}", $p);
$rows = DB::all("SELECT * FROM volunteers{$w} ORDER BY created_at DESC, id DESC LIMIT {$perPage} OFFSET {$offset}", $p);
$counts = DB::all('SELECT status, COUNT(*) AS count FROM volunteers GROUP BY status');

Response::success(
    array_map(fn($r) => decode_json_fields($r, ['interests']), $rows),
    'Volunteers retrieved successfully',
    200,
    pagination_meta($total, $page, $perPage) + ['status_counts' => array_column($counts, 'count', 'status')]
);
