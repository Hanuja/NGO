<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /payments/verify-payment?reference=CP-... — server-to-server status check with the provider.
Request::requireMethod('GET');
RateLimit::check('default');
$reference = (string) Request::query('reference', '');
if ($reference === '') {
    throw new ApiException("A 'reference' parameter is required.", 400);
}
$view = DonationService::verify($reference);
Response::success($view, $view['status'] === 'successful' ? 'Payment verified' : 'Payment status: ' . $view['status']);
