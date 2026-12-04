<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /settings           public settings as { key: value }
// GET /settings?all=1     every setting with metadata (admin: settings permission)
Request::requireMethod('GET');
if (Request::query('all') === '1') {
    Auth::require('settings');
    Response::success(Settings::all(false), 'Settings retrieved successfully');
}
$out = [];
foreach (Settings::all(true) as $row) {
    $out[$row['key']] = $row['value'];
}
Response::success($out, 'Settings retrieved successfully');
