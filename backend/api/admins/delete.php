<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// DELETE /admins/delete?id=1 (super_admin)
Request::requireMethod('DELETE');
$me = Auth::require('users');
$id = Request::requireId();
if ($id === (int) $me['id']) {
    throw new ApiException('You cannot delete your own account.', 409);
}
$existing = DB::first('SELECT * FROM admins WHERE id = :id', ['id' => $id]);
if (!$existing) {
    throw new ApiException('Admin not found.', 404);
}
if ($existing['role'] === 'super_admin' && (int) DB::value("SELECT COUNT(*) FROM admins WHERE role = 'super_admin' AND id <> :id", ['id' => $id]) === 0) {
    throw new ApiException('At least one super administrator is required.', 409);
}
DB::delete('admins', $id);
Audit::log('delete', 'admin', $id, ['name' => $existing['name'], 'email' => $existing['email'], 'role' => $existing['role']]);
Response::success(['id' => $id], 'Admin deleted successfully');
