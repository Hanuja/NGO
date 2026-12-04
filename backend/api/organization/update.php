<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// PUT /organization/update (admin: settings) — save details and the full list of bank accounts
Request::requireMethod('PUT', 'POST');
$admin = Auth::require('settings');
header('Cache-Control: private, no-store');
$data = OrganizationService::save(Request::body(), $admin);
unset($data['bank_accounts']);
Response::success($data, 'Organization details saved');
