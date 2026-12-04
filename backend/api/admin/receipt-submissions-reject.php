<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

Request::requireMethod('POST');
Csrf::verifyOrigin();
$admin = Auth::require('donations');
$submissionId = Request::requireId();
$body = Request::body();
$reason = trim((string) ($body['reason'] ?? ''));

Response::success(
    DonationService::rejectBankReceipt($submissionId, $reason, $admin),
    'Receipt rejected; no payment was marked as received.'
);
