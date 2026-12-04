<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// PUT /admins/update?id=1 (super_admin) { name?, role?, status?, phone?, password? }
Request::requireMethod('PUT', 'PATCH');
$me = Auth::require('users');
$id = Request::requireId();
$existing = DB::first('SELECT * FROM admins WHERE id = :id', ['id' => $id]);
if (!$existing) {
    throw new ApiException('Admin not found.', 404);
}
$in = Validator::validate(Request::body(), [
    'name'     => 'sometimes|required|string|max:150',
    'role'     => 'sometimes|required|in:' . implode(',', Permissions::ROLES),
    'status'   => 'sometimes|required|in:active,suspended',
    'phone'    => 'sometimes|nullable|phone',
    'password' => 'sometimes|nullable|password|max:200',
]);
if ($id === (int) $me['id'] && ((isset($in['role']) && $in['role'] !== 'super_admin') || (isset($in['status']) && $in['status'] !== 'active'))) {
    throw new ApiException('You cannot demote or suspend your own account.', 409);
}
if ($existing['role'] === 'super_admin' && ((isset($in['role']) && $in['role'] !== 'super_admin') || (isset($in['status']) && $in['status'] === 'suspended'))) {
    $others = (int) DB::value("SELECT COUNT(*) FROM admins WHERE role = 'super_admin' AND status = 'active' AND id <> :id", ['id' => $id]);
    if ($others === 0) {
        throw new ApiException('At least one active super administrator is required.', 409);
    }
}
$revoke = false;
if (!empty($in['password'])) {
    $in['password_hash'] = password_hash($in['password'], PASSWORD_DEFAULT);
    $revoke = true;
}
unset($in['password']);
if ((isset($in['role']) && $in['role'] !== $existing['role']) || (isset($in['status']) && $in['status'] !== $existing['status'])) {
    $revoke = true;
}
$row = DB::update('admins', $in, $id);
if ($revoke) {
    DB::run('UPDATE admins SET token_version = token_version + 1 WHERE id = :id', ['id' => $id]);
}
[$old, $new] = Audit::diff($existing, $row);
Audit::log('update', 'admin', $id, $old, $new);
unset($row['password_hash'], $row['reset_token_hash'], $row['token_version']);
Response::success($row, 'Admin updated successfully');
