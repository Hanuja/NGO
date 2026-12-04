<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /api/admin/receipt-submissions-review?id={id} - verify actual bank credit or reject receipt.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('default');
$admin = Auth::require('donations');

$id = Request::requireId();
$in = Validator::validate(Request::body(), [
    'action'          => 'required|in:approve,reject',
    'bank_transaction_reference' => 'nullable|string|max:190',
    'bank_transaction_amount' => 'nullable|money',
    'bank_statement_verified' => 'nullable|boolean',
    'rejection_reason'=> 'nullable|string|max:1000',
]);
if ($in['action'] === 'approve') {
    if (empty($in['bank_transaction_reference']) || ($in['bank_statement_verified'] ?? false) !== true) {
        throw new ApiException('Confirm the bank statement review and enter its transaction reference.', 422, ['bank_statement_verified' => 'Confirm the reference and credited amount against bank records.']);
    }
    Response::success(
        DonationService::verifyBankReceipt($id, (string) $in['bank_transaction_reference'], (string) $in['bank_transaction_amount'], true, $admin),
        'Bank credit verified.'
    );
}

Response::success(DonationService::rejectBankReceipt($id, (string) ($in['rejection_reason'] ?? ''), $admin), 'Receipt rejected.');
