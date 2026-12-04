<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /api/currencies
Request::requireMethod('GET');
RateLimit::check('default');

$currencies = CurrencyService::getCurrencies();
Response::success($currencies, 'Currencies retrieved successfully');
