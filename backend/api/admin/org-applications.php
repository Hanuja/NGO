<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /admin/org-applications — list organization applications for review.
Request::requireMethod('GET');
Auth::require('donations');

$status = (string) Request::query('status', 'all');
$page = max(1, (int) Request::query('page', 1));
$perPage = min(50, max(10, (int) Request::query('per_page', 20)));

Response::success(OrganizationApprovalService::listForAdmin($status, $page, $perPage), 'Organization applications retrieved');
