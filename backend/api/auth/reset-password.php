<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /auth/reset-password { email, token, password, password_confirmation }
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('login');
$in = Validator::validate(Request::body(), [
    'email'                 => 'required|email|max:190',
    'token'                 => 'required|string|max:128',
    'password'              => 'required|password|max:200',
    'password_confirmation' => 'required|string|max:200',
]);
if ($in['password'] !== $in['password_confirmation']) {
    throw new ApiException('Please correct the highlighted fields.', 422, ['password_confirmation' => 'Passwords do not match.']);
}
$admin = DB::first(
    "SELECT id, reset_token_hash FROM admins WHERE LOWER(email) = LOWER(:e) AND status = 'active' AND reset_expires_at > NOW()",
    ['e' => $in['email']]
);
if (!$admin || !$admin['reset_token_hash'] || !hash_equals($admin['reset_token_hash'], hash('sha256', $in['token']))) {
    throw new ApiException('This reset link is invalid or has expired. Please request a new one.', 400);
}
DB::run(
    'UPDATE admins SET password_hash = :h, reset_token_hash = NULL, reset_expires_at = NULL, token_version = token_version + 1 WHERE id = :id',
    ['h' => password_hash($in['password'], PASSWORD_DEFAULT), 'id' => $admin['id']]
);
Audit::log('password_reset', 'admin', (int) $admin['id'], null, null, (int) $admin['id']);
Response::success(null, 'Your password has been reset. You can now sign in.');
