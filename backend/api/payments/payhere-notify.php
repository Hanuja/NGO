<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

/*
 * POST /payments/payhere-notify   (PayHere notify_url — server to server)
 * Body: application/x-www-form-urlencoded (merchant_id, order_id, payment_id, payhere_amount,
 * payhere_currency, status_code, md5sig, ...).
 *
 * The md5sig and merchant_id are verified, each (payment_id, status_code) pair is processed
 * once (payment_webhooks unique key), the donation row is locked, and the amount and currency
 * must match the donation before it is marked successful.
 */
Request::requireMethod('POST');

$raw = Request::rawBody();
if ($raw === '' || strlen($raw) > 64 * 1024) {
    throw new ApiException('Invalid notification payload.', 400);
}
$result = DonationService::handleWebhook($raw, Request::headers(), 'payhere');
Response::success($result, 'Notification ' . $result['result']);
