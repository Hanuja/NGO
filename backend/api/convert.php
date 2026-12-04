<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /api/convert?from=LKR&to=USD&amount=10000
Request::requireMethod('GET');
RateLimit::check('default');

$from = Request::query('from', '');
$to = Request::query('to', '');
$amount = Request::query('amount', '');

if (!preg_match('/^[A-Z]{3}$/', $from) || !preg_match('/^[A-Z]{3}$/', $to)) {
    throw new ApiException('Invalid currency codes. Use ISO 4217 format (e.g., USD, LKR).', 422);
}
if (!is_numeric($amount) || (float) $amount <= 0) {
    throw new ApiException('Amount must be a positive number.', 422);
}

$result = CurrencyService::convert($from, $to, (string) $amount);
Response::success($result, 'Conversion completed successfully');
