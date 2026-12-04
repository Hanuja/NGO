<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /donations/refund?id=1  { amount, reason }  (admin: finance/admin/super_admin)
Request::requireMethod('POST');
$admin = Auth::require('refunds');
$id = Request::requireId();
$in = Validator::validate(Request::body(), [
    'amount' => 'required|money',
    'reason' => 'required|string|minlen:3|max:300',
]);
$updated = DonationService::refund($id, $in['amount'], $in['reason'], $admin);
Response::success(DonationService::full((int) $updated['id']), 'Refund recorded successfully');
