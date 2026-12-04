<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /admin/org-applications/:id — application detail with documents & notifications.
Request::requireMethod('GET');
Auth::require('donations');

$id = Request::requireId();
Response::success(OrganizationApprovalService::detail($id), 'Application retrieved');
