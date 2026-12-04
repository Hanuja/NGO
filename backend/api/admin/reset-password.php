<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/reset-password { reset_token, password, password_confirmation }
// Requires a verified OTP — the reset token alone (without OTP verification) is useless.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('login');

$in = Validator::validate(Request::body(), [
    'reset_token'           => 'required|string|max:128',
    'password'              => 'required|password|minlen:12|max:200',
    'password_confirmation' => 'required|string|max:200',
]);
if ($in['password'] !== $in['password_confirmation']) {
    throw new ApiException('Please correct the highlighted fields.', 422, ['password_confirmation' => 'Passwords do not match.']);
}
// Reject the admin's current password.
$lower = [
    'password'              => mb_strtolower($in['password']),
    'password_confirmation' => mb_strtolower($in['password_confirmation']),
];
if (in_array($lower['password'], ['password', 'password123', 'admin123456', 'letmein12345', 'welcome12345', 'qwerty123456'], true)) {
    throw new ApiException('Please choose a stronger password.', 422, ['password' => 'This password is too common.']);
}

$row = DB::first(
    'SELECT c.*, a.password_hash FROM admin_otp_challenges c JOIN admins a ON a.id = c.admin_id
     WHERE c.reset_token_hash = :h AND c.verified_at IS NOT NULL AND c.reset_token_expires > NOW() AND c.consumed_at IS NULL
     ORDER BY c.id DESC LIMIT 1',
    ['h' => hash('sha256', $in['reset_token'])]
);
if (!$row) {
    throw new ApiException('This reset authorization has expired. Please verify the code again.', 400);
}

if (password_verify($in['password'], (string) $row['password_hash'])) {
    throw new ApiException('Please choose a different password from your current one.', 422, ['password' => 'Cannot reuse your current password.']);
}

DB::transaction(function () use ($row, $in): void {
    DB::run(
        'UPDATE admins SET password_hash = :h, reset_token_hash = NULL, reset_expires_at = NULL,
                token_version = token_version + 1 WHERE id = :id',
        ['h' => password_hash($in['password'], PASSWORD_DEFAULT), 'id' => (int) $row['admin_id']]
    );
    // Consume the challenge row so the token and OTP cannot be replayed.
    DB::run('UPDATE admin_otp_challenges SET consumed_at = NOW() WHERE id = :id', ['id' => (int) $row['id']]);
    // Invalidate all other outstanding OTP challenges for this admin.
    AdminOTPService::invalidateAllForAdmin((int) $row['admin_id']);
});

Audit::log('password_reset_completed', 'admin', (int) $row['admin_id'], null, null, (int) $row['admin_id']);
Response::success(null, 'Your password has been reset. You can now sign in with your new password.');
