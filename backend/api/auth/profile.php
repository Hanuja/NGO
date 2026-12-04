<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /auth/profile            current admin
// PUT /auth/profile            { name, phone, avatar_url, email, current_password? }
// PUT /auth/profile?action=password { current_password, new_password, new_password_confirmation }
$admin = Auth::requireAdmin();
$method = Request::method();

if ($method === 'GET') {
    Response::success($admin + ['permissions' => Permissions::forRole($admin['role'])], 'Profile retrieved successfully');
}

Request::requireMethod('PUT', 'PATCH');
$full = DB::first('SELECT * FROM admins WHERE id = :id', ['id' => $admin['id']]);

if (Request::query('action') === 'password') {
    RateLimit::check('login', 'pw:' . $admin['id']);
    $in = Validator::validate(Request::body(), [
        'current_password'          => 'required|string|max:200',
        'new_password'              => 'required|password|max:200',
        'new_password_confirmation' => 'required|string|max:200',
    ]);
    if (!password_verify($in['current_password'], $full['password_hash'])) {
        throw new ApiException('Please correct the highlighted fields.', 422, ['current_password' => 'Current password is incorrect.']);
    }
    if ($in['new_password'] !== $in['new_password_confirmation']) {
        throw new ApiException('Please correct the highlighted fields.', 422, ['new_password_confirmation' => 'Passwords do not match.']);
    }
    $updated = DB::first(
        'UPDATE admins SET password_hash = :h, token_version = token_version + 1 WHERE id = :id RETURNING *',
        ['h' => password_hash($in['new_password'], PASSWORD_DEFAULT), 'id' => $admin['id']]
    );
    Audit::log('password_change', 'admin', (int) $admin['id']);
    $token = Auth::issueToken($updated);
    Response::success(['token' => $token['token'], 'expires_at' => $token['expires_at']], 'Password changed. Other sessions have been signed out.');
}

$in = Validator::validate(Request::body(), [
    'name'             => 'required|string|max:150',
    'email'            => 'required|email|max:190',
    'phone'            => 'nullable|phone',
    'avatar_url'       => 'nullable|media|max:500',
    'current_password' => 'nullable|string|max:200',
]);
if (strtolower($in['email']) !== strtolower($full['email'])) {
    if (empty($in['current_password']) || !password_verify($in['current_password'], $full['password_hash'])) {
        throw new ApiException('Please correct the highlighted fields.', 422, ['current_password' => 'Enter your current password to change your email address.']);
    }
}
unset($in['current_password']);
$updated = DB::update('admins', $in, (int) $admin['id']);
[$old, $new] = Audit::diff($full, $updated);
Audit::log('profile_update', 'admin', (int) $admin['id'], $old, $new);

Response::success([
    'id' => (int) $updated['id'], 'name' => $updated['name'], 'email' => $updated['email'], 'role' => $updated['role'],
    'phone' => $updated['phone'], 'avatar_url' => $updated['avatar_url'], 'status' => $updated['status'],
    'last_login_at' => $updated['last_login_at'], 'created_at' => $updated['created_at'],
    'permissions' => Permissions::forRole($updated['role']),
], 'Profile updated successfully');
