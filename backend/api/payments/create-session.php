<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /payments/create-session { reference } — card checkout is currently disabled.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('donations');
$in = Validator::validate(Request::body(), ['reference' => 'required|string|max:40']);
Response::success(DonationService::createSession($in['reference']), 'Checkout session created');
