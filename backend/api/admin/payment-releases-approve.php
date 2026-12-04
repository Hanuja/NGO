<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/payment-releases/:id/approve — approve a verified organization donation.
Request::requireMethod('POST');
Csrf::verifyOrigin();
$admin = Auth::require('donations');

Response::success(DonationService::approveRelease(Request::requireId(), $admin), 'Organization donation approved; no payout was initiated.');
