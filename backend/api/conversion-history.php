<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /api/conversion-history
Request::requireMethod('GET');
RateLimit::check('default');

$userId = Auth::user()['id'] ?? null;
$history = CurrencyService::getHistory($userId);
Response::success($history, 'Conversion history retrieved successfully');
