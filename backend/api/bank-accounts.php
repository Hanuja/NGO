<?php
declare(strict_types=1);

require_once __DIR__ . '/../bootstrap.php';

// GET /bank-accounts — fetch active bank accounts by currency
Request::requireMethod('GET');

$currency = Request::query('currency', 'LKR');

$accounts = DB::all(
    "SELECT id, bank_name, account_holder_name, account_number, branch_name, account_type, currency, is_demo, is_active
     FROM bank_accounts 
     WHERE currency = :currency AND is_active = TRUE 
     ORDER BY is_demo DESC, bank_name ASC",
    ['currency' => strtoupper($currency)]
);

Response::success($accounts, 'Bank accounts retrieved');
