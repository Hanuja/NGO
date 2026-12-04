<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /api/monthly-subscriptions/status
Request::requireMethod('GET');
RateLimit::check('default');

$email = Request::query('email', '');
if (!$email) {
    throw new ApiException('Email is required', 422);
}

$subscriptions = MonthlySubscriptionService::getByEmail($email);
Response::success($subscriptions, 'Subscription status retrieved');
