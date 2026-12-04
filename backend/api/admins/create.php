<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admins/create (super_admin) { name, email, role, password }
Request::requireMethod('POST');
Auth::require('users');
$in = Validator::validate(Request::body(), [
    'name'     => 'required|string|max:150',
    'email'    => 'required|email|max:190',
    'role'     => 'required|in:' . implode(',', Permissions::ROLES),
    'password' => 'required|password|max:200',
    'phone'    => 'nullable|phone',
]);
if (DB::value('SELECT 1 FROM admins WHERE LOWER(email) = LOWER(:e)', ['e' => $in['email']])) {
    throw new ApiException('Please correct the highlighted fields.', 422, ['email' => 'An admin with this email already exists.']);
}
$in['password_hash'] = password_hash($in['password'], PASSWORD_DEFAULT);
unset($in['password']);
$row = DB::insert('admins', $in);
Audit::log('create', 'admin', (int) $row['id'], null, $row);
unset($row['password_hash'], $row['reset_token_hash'], $row['token_version']);
Response::success($row, 'Admin account created successfully', 201);
