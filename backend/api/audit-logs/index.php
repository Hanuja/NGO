<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /audit-logs (admin) ?action=&entity_type=&admin_id=&search=&page=
Request::requireMethod('GET');
Auth::require('audit');
$where = [];
$p = [];
foreach (['action' => 'l.action', 'entity_type' => 'l.entity_type'] as $param => $col) {
    $v = Request::query($param);
    if ($v && $v !== 'all') {
        $where[] = "{$col} = :{$param}";
        $p[$param] = (string) $v;
    }
}
if ($id = Request::queryInt('admin_id')) {
    $where[] = 'l.admin_id = :aid';
    $p['aid'] = $id;
}
$search = (string) Request::query('search', '');
if ($search !== '') {
    $where[] = '(a.name ILIKE :s1 OR a.email ILIKE :s2 OR l.action ILIKE :s3 OR l.entity_type ILIKE :s4)';
    $like = '%' . str_replace(['%', '_'], ['\%', '\_'], mb_substr($search, 0, 100)) . '%';
    $p += ['s1' => $like, 's2' => $like, 's3' => $like, 's4' => $like];
}
$w = $where ? ' WHERE ' . implode(' AND ', $where) : '';
[$page, $perPage, $offset] = pagination_params(25);
$from = 'FROM audit_logs l LEFT JOIN admins a ON a.id = l.admin_id';
$total = (int) DB::value("SELECT COUNT(*) {$from}{$w}", $p);
$rows = DB::all("SELECT l.*, a.name AS admin_name, a.email AS admin_email {$from}{$w} ORDER BY l.created_at DESC, l.id DESC LIMIT {$perPage} OFFSET {$offset}", $p);
Response::success(array_map(fn($r) => decode_json_fields($r, ['old_values', 'new_values']), $rows), 'Audit logs retrieved successfully', 200, pagination_meta($total, $page, $perPage));
