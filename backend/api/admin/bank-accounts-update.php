<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// Bank account details are donor-facing only — never exposed via admin APIs.
Response::error('Bank account management is not available.', 403);


// PUT /admin/bank-accounts/:id — update bank account
Request::requireMethod('PUT');
Auth::requireAdmin();

$id = Request::param('id');
$data = Request::body();

if (!$id) {
    Response::error('Bank account ID is required', 400);
}

// Check if account exists
$existing = DB::first('SELECT * FROM bank_accounts WHERE id = :id', ['id' => $id]);
if (!$existing) {
    Response::error('Bank account not found', 404);
}

// Update bank account
$updated = DB::update('bank_accounts', [
    'bank_name' => $data['bank_name'] ?? $existing['bank_name'],
    'account_holder_name' => $data['account_holder_name'] ?? $existing['account_holder_name'],
    'account_number' => $data['account_number'] ?? $existing['account_number'],
    'branch_name' => $data['branch_name'] ?? $existing['branch_name'],
    'account_type' => $data['account_type'] ?? $existing['account_type'],
    'currency' => isset($data['currency']) ? strtoupper($data['currency']) : $existing['currency'],
    'is_demo' => isset($data['is_demo']) ? filter_var($data['is_demo'], FILTER_VALIDATE_BOOLEAN) : $existing['is_demo'],
    'is_active' => isset($data['is_active']) ? filter_var($data['is_active'], FILTER_VALIDATE_BOOLEAN) : $existing['is_active'],
    'updated_at' => gmdate('Y-m-d H:i:sP'),
], $id);

Response::success($updated, 'Bank account updated');
