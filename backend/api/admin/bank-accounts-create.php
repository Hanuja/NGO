<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// Bank account details are donor-facing only — never exposed via admin APIs.
Response::error('Bank account management is not available.', 403);


// POST /admin/bank-accounts — create bank account
Request::requireMethod('POST');
Auth::requireAdmin();

$data = Request::body();

// Validate required fields
if (empty($data['bank_name']) || empty($data['account_holder_name']) || empty($data['account_number']) || empty($data['currency'])) {
    Response::error('Bank name, account holder name, account number, and currency are required', 400);
}

// Create bank account
$account = DB::insert('bank_accounts', [
    'bank_name' => $data['bank_name'],
    'account_holder_name' => $data['account_holder_name'],
    'account_number' => $data['account_number'],
    'branch_name' => $data['branch_name'] ?? null,
    'account_type' => $data['account_type'] ?? null,
    'currency' => strtoupper($data['currency']),
    'is_demo' => filter_var($data['is_demo'] ?? false, FILTER_VALIDATE_BOOLEAN),
    'is_active' => filter_var($data['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN),
]);

Response::success($account, 'Bank account created', 201);
