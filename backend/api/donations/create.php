<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /donations/create — creates a pending bank-transfer donation.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('donations');

if (filter_var(Request::input('create_session', false), FILTER_VALIDATE_BOOLEAN)) {
    throw new ApiException('Online card payments are temporarily unavailable. Please use bank transfer and upload your receipt.', 503);
}

$result = DonationService::create(Request::body());
$donation = $result['donation'];

Response::success([
    'reference'         => $donation['reference'],
    'status'            => $donation['status'],
    'amount'            => $donation['amount'],
    'currency'          => $donation['currency'],
    'frequency'         => $donation['frequency'],
    'checkout_url'      => null,
    'client_secret'     => null,
    'payment_intent_id' => null,
    'gateway'           => $donation['gateway'],
    'payment_category'  => $donation['payment_category'],
    'mode'              => $donation['gateway_mode'],
], 'Donation created. Submit your bank transfer receipt for verification.', 201);
