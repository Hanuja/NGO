<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

Request::requireMethod('POST');
Csrf::verifyOrigin();
$admin = Auth::require('donations');
$submissionId = Request::requireId();
$body = Request::body();
$bankReference = trim((string) ($body['bank_transaction_reference'] ?? ''));
$bankAmount = trim((string) ($body['bank_transaction_amount'] ?? ''));
$bankStatementVerified = ($body['bank_statement_verified'] ?? false) === true;

Response::success(
    DonationService::verifyBankReceipt($submissionId, $bankReference, $bankAmount, $bankStatementVerified, $admin),
    'Bank credit verified against the bank statement.'
);
