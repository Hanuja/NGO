<?php
declare(strict_types=1);

require_once __DIR__ . '/../bootstrap.php';

// GET /exchange-rate — fetch live exchange rate for currency conversion
Request::requireMethod('GET');

$from = Request::query('from', 'USD');
$to = Request::query('to', 'USD');
$amount = Request::query('amount', '1');

if (!preg_match('/^[A-Z]{3}$/', $from) || !preg_match('/^[A-Z]{3}$/', $to)) {
    Response::error('Invalid currency codes', 400);
}

// Check cache first
$cache = DB::first(
    "SELECT rate, expires_at FROM exchange_rates WHERE base_currency = :from AND target_currency = :to AND expires_at > NOW()",
    ['from' => $from, 'to' => $to]
);

if ($cache) {
    $rate = (float) $cache['rate'];
    $convertedAmount = round((float) $amount * $rate, 4);
    Response::success([
        'from' => $from,
        'to' => $to,
        'amount' => (float) $amount,
        'rate' => $rate,
        'converted_amount' => $convertedAmount,
        'cached' => true,
        'timestamp' => date('c'),
    ], 'Exchange rate retrieved from cache');
}

// Fetch from external API (using exchangerate-api.com free tier)
$apiUrl = "https://api.exchangerate-api.com/v4/latest/{$from}";
$context = stream_context_create([
    'http' => [
        'timeout' => 10,
        'user_agent' => 'MY-PEOPLE-NGO/1.0',
    ],
]);

$response = @file_get_contents($apiUrl, false, $context);

if ($response === false) {
    Response::error('Failed to fetch exchange rate', 500);
}

$data = json_decode($response, true);

if (!isset($data['rates'][$to])) {
    Response::error('Currency not supported', 400);
}

$rate = (float) $data['rates'][$to];
$convertedAmount = round((float) $amount * $rate, 4);

// Cache the rate for 1 hour
$expiresAt = date('Y-m-d H:i:s', strtotime('+1 hour'));
DB::run(
    "INSERT INTO exchange_rates (base_currency, target_currency, rate, source, expires_at) 
     VALUES (:from, :to, :rate, :source, :expires_at) 
     ON CONFLICT (base_currency, target_currency) 
     DO UPDATE SET rate = EXCLUDED.rate, fetched_at = NOW(), expires_at = EXCLUDED.expires_at",
    ['from' => $from, 'to' => $to, 'rate' => $rate, 'source' => 'exchangerate-api.com', 'expires_at' => $expiresAt]
);

Response::success([
    'from' => $from,
    'to' => $to,
    'amount' => (float) $amount,
    'rate' => $rate,
    'converted_amount' => $convertedAmount,
    'cached' => false,
    'timestamp' => date('c'),
], 'Exchange rate retrieved');
