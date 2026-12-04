<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /donations/verify?reference=CP-...
// Returns the donation status as confirmed by the payment provider (webhook or
// server-to-server check). A browser redirect alone never marks a donation successful.
Request::requireMethod('GET');
RateLimit::check('default');
$reference = (string) Request::query('reference', '');
if ($reference === '') {
    throw new ApiException("A 'reference' parameter is required.", 400);
}
Response::success(DonationService::verify($reference), 'Donation status retrieved');
