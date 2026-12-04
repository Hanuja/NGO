<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/verify-reset-otp { request_token, otp }
// Verifies the SMS OTP and issues a single-use reset authorization token.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('forms');
RateLimit::check('login', 'otp:' . Request::ip());

$in = Validator::validate(Request::body(), [
    'request_token' => 'required|string|max:128',
    'otp'          => 'required|string|max:10',
]);
if (!preg_match('/^\d{6}$/', $in['otp'])) {
    throw new ApiException('Please enter the 6-digit code from the SMS.', 422, ['otp' => 'Enter the 6-digit code.']);
}

$row = DB::first(
    'SELECT * FROM admin_password_resets
     WHERE request_token_hash = :h AND request_expires_at > NOW() AND verified_at IS NULL
     ORDER BY id DESC LIMIT 1',
    ['h' => hash('sha256', $in['request_token'])]
);
if (!$row || $row['otp_hash'] === null || $row['expires_at'] === null || strtotime((string) $row['expires_at']) <= time()) {
    throw new ApiException('The code has expired. Please request a new one.', 400);
}
if ((int) $row['attempts'] >= 5) {
    throw new ApiException('Too many incorrect attempts. Please request a new code.', 429);
}

if (!password_verify($in['otp'], (string) $row['otp_hash'])) {
    DB::run('UPDATE admin_password_resets SET attempts = attempts + 1 WHERE id = :id', ['id' => (int) $row['id']]);
    $left = 5 - ((int) $row['attempts'] + 1);
    throw new ApiException("Incorrect code. {$left} attempt(s) remaining.", 422, ['otp' => 'Incorrect code.']);
}

$resetToken = bin2hex(random_bytes(32));
DB::run(
    'UPDATE admin_password_resets SET verified_at = NOW(), reset_token_hash = :h,
            reset_token_expires_at = NOW() + INTERVAL \'10 minutes\', otp_hash = NULL WHERE id = :id',
    ['h' => hash('sha256', $resetToken), 'id' => (int) $row['id']]
);

Audit::log('password_reset_otp_verified', 'admin', (int) $row['admin_id'], null, null, (int) $row['admin_id']);
Response::success(['reset_token' => $resetToken], 'Code verified. You can now set a new password.');
