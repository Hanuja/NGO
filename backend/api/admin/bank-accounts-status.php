<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// Bank account details are donor-facing only — never exposed via admin APIs.
Response::error('Bank account management is not available.', 403);


// PATCH /admin/bank-accounts/:id/status — activate/deactivate bank account
Request::requireMethod('PATCH');
Auth::requireAdmin();

$id = Request::param('id');
$isActive = Request::input('is_active');

if (!$id) {
    Response::error('Bank account ID is required', 400);
}

if ($isActive === null) {
    Response::error('is_active status is required', 400);
}

// Check if account exists
$existing = DB::first('SELECT * FROM bank_accounts WHERE id = :id', ['id' => $id]);
if (!$existing) {
    Response::error('Bank account not found', 404);
}

// Update status
DB::run(
    'UPDATE bank_accounts SET is_active = :active, updated_at = NOW() WHERE id = :id',
    ['active' => filter_var($isActive, FILTER_VALIDATE_BOOLEAN), 'id' => $id]
);

Response::success([
    'id' => $id,
    'is_active' => filter_var($isActive, FILTER_VALIDATE_BOOLEAN),
], 'Bank account status updated');
