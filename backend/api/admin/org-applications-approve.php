<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/org-applications/:id/approve — approve an organization application.
Request::requireMethod('POST');
Csrf::verifyOrigin();
Auth::require('donations');

$id = Request::requireId();
Response::success(OrganizationApprovalService::approve($id, Auth::requireAdmin()), 'Application approved. Payment is now enabled for this organization.');
