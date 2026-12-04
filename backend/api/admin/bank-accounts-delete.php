<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// Bank account details are donor-facing only — never exposed via admin APIs.
Response::error('Bank account management is not available.', 403);


// DELETE /admin/bank-accounts/:id — delete bank account
Request::requireMethod('DELETE');
Auth::requireAdmin();

$id = Request::param('id');

if (!$id) {
    Response::error('Bank account ID is required', 400);
}

// Check if account exists
$existing = DB::first('SELECT * FROM bank_accounts WHERE id = :id', ['id' => $id]);
if (!$existing) {
    Response::error('Bank account not found', 404);
}

// Check if account is used in any donations
$usageCount = DB::value(
    'SELECT COUNT(*) FROM donations WHERE bank_account_id = :id',
    ['id' => $id]
);

if ($usageCount > 0) {
    Response::error('Cannot delete bank account that is used in donations. Please deactivate it instead.', 400);
}

// Delete bank account
DB::run('DELETE FROM bank_accounts WHERE id = :id', ['id' => $id]);

Response::success(null, 'Bank account deleted');
