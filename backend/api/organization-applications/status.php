<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /organization-applications/status?email=...&ref=... — public approval status.
Request::requireMethod('GET');
RateLimit::check('donations');

$email = trim((string) Request::query('email', ''));
$ref = trim((string) Request::query('ref', ''));

if ($email === '' && $ref === '') {
    Response::error('Provide an email or application reference.', 422);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    Response::error('Provide a valid email address.', 422);
}

$status = OrganizationApprovalService::statusFor($email, $ref !== '' ? $ref : null);
Response::success($status, 'Application status retrieved');
