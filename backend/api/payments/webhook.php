<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /payments/webhook[?gateway=onepay]
// Provider → server notifications. The signature is verified against PAYMENT_WEBHOOK_SECRET,
// each event id is processed exactly once (payment_webhooks unique key), and the donation
// row is locked during the state change.
Request::requireMethod('POST');

$gateway = Request::query('gateway');
if ($gateway !== null && !in_array($gateway, ['approved_provider', 'payhere', 'onepay', 'stripe'], true)) {
    throw new ApiException('Unknown gateway.', 400);
}
$raw = Request::rawBody();
if ($raw === '' || strlen($raw) > 256 * 1024) {
    throw new ApiException('Invalid webhook payload.', 400);
}
$result = DonationService::handleWebhook($raw, Request::headers(), $gateway);
Response::success($result, 'Webhook ' . $result['result']);
