<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /organization (admin: settings) — organisation details only; bank accounts are never exposed to admin APIs.
Request::requireMethod('GET');
Auth::require('settings');
header('Cache-Control: private, no-store');
$data = OrganizationService::admin();
unset($data['bank_accounts']);
Response::success($data, 'Organization details retrieved successfully');
