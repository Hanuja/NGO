<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// Bank account details are donor-facing only — never exposed via admin APIs.
Response::error('Bank account management is not available.', 403);


// GET /admin/bank-accounts — list all bank accounts
Request::requireMethod('GET');
Auth::requireAdmin();

$accounts = DB::all(
    "SELECT * FROM bank_accounts ORDER BY is_demo DESC, bank_name ASC"
);

Response::success($accounts, 'Bank accounts retrieved');
