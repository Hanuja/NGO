<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /donations/receipt?reference=CP-...   (donor; reference is an unguessable token)
// GET /donations/receipt?id=1               (admin with donations permission)
Request::requireMethod('GET');
RateLimit::check('default');

if (Request::query('id') !== null) {
    Auth::require('donations');
    $d = DonationService::full(Request::requireId());
} else {
    $row = DonationService::byReference((string) Request::query('reference', ''));
    $d = $row ? DonationService::full((int) $row['id']) : null;
}
if (!$d) {
    throw new ApiException('Donation not found.', 404);
}
if (!in_array($d['status'], DonationService::VERIFIED, true) || !$d['receipt_number']) {
    throw new ApiException('A receipt is only available once the payment has been verified.', 409);
}
Response::file(ReceiptService::pdf($d), $d['receipt_number'] . '.pdf', 'application/pdf', Request::query('inline') === '1');
