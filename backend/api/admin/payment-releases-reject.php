<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/payment-releases/:id/reject — start the recorded manual bank-refund workflow.
Request::requireMethod('POST');
Csrf::verifyOrigin();
$admin = Auth::require('donations');

$id = Request::requireId();
$body = Request::body();
$reason = isset($body['reason']) ? trim((string) $body['reason']) : null;
$refundTransferReference = trim((string) ($body['refund_transfer_reference'] ?? ''));
$beneficiaryVerified = ($body['beneficiary_verified'] ?? false) === true;
if ($reason !== null && mb_strlen($reason) > 1000) {
    Response::error('Rejection reason is too long.', 422);
}
Response::success(
    DonationService::rejectRelease($id, $admin, $reason, $refundTransferReference, $beneficiaryVerified),
    'Donation rejected; manual refund processing recorded.'
);
