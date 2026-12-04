<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /api/monthly-subscriptions/create
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('donations');

$in = Validator::validate(Request::body(), [
    'first_name'        => 'required|string|max:150',
    'last_name'         => 'required|string|max:150',
    'email'             => 'required|email|max:190',
    'phone'             => 'nullable|string|max:40',
    'country'           => 'required|country',
    'currency'          => 'required|currency',
    'monthly_amount'    => 'required|numeric|minval:1',
    'start_date'        => 'required|date',
    'payment_method'    => 'nullable|string|max:50',
]);

$result = MonthlySubscriptionService::create($in);

Response::success($result, 'Monthly subscription created successfully', 201);
