<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /organization-applications/submit — public organization registration.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('donations');
Response::success(OrganizationApprovalService::submit(Request::body()), 'Application submitted successfully', 201);
