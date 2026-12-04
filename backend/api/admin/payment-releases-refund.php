<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

Request::requireMethod('POST');
Csrf::verifyOrigin();
$admin = Auth::require('donations');
$id = Request::requireId();
$body = Request::body();
$confirmationReference = trim((string) ($body['confirmation_reference'] ?? ''));
$statementVerified = ($body['statement_verified'] ?? false) === true;

Response::success(
    DonationService::confirmManualRefund($id, $confirmationReference, $statementVerified, $admin),
    'Bank refund confirmed and recorded.'
);
