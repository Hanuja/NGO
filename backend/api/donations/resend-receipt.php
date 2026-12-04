<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /donations/resend-receipt?id=1 (admin)
Request::requireMethod('POST');
Auth::require('donations');
$id = Request::requireId();
$d = DB::first('SELECT id, status, receipt_number FROM donations WHERE id = :id', ['id' => $id]);
if (!$d) {
    throw new ApiException('Donation not found.', 404);
}
if (!in_array($d['status'], DonationService::VERIFIED, true)) {
    throw new ApiException('Receipts can only be sent for verified donations.', 409);
}
$ok = ReceiptService::send($id);
Audit::log('resend_receipt', 'donation', $id);
if (!$ok) {
    throw new ApiException('The receipt email could not be sent. Check the mail settings and email logs.', 502);
}
Response::success(null, 'Receipt sent to the donor');
