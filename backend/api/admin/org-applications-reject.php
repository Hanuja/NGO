<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/org-applications/:id/reject — reject an organization application.
Request::requireMethod('POST');
Csrf::verifyOrigin();
Auth::require('donations');

$id = Request::requireId();
$body = Request::body();
$reason = isset($body['reason']) ? trim((string) $body['reason']) : null;
if ($reason !== null && mb_strlen($reason) > 1000) {
    Response::error('Rejection reason is too long.', 422);
}
Response::success(OrganizationApprovalService::reject($id, Auth::requireAdmin(), $reason), 'Application rejected.');
