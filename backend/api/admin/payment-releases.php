<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /admin/payment-releases — organization payments pending admin release.
Request::requireMethod('GET');
Auth::require('donations');

$page = max(1, (int) Request::query('page', 1));
$perPage = min(50, max(10, (int) Request::query('per_page', 20)));
Response::success(DonationService::pendingReleases($page, $perPage), 'Pending payment releases retrieved');
