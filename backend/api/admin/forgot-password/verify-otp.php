<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/forgot-password/verify-otp { challenge_token, otp }
// Step 2 of password reset: verify OTP and issue a single-use reset token.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('forms');
RateLimit::check('login', 'otp:' . Request::ip());

$in = Validator::validate(Request::body(), [
    'challenge_token' => 'required|string|max:128',
    'otp'             => 'required|string|max:10',
]);

$admin = AdminOTPService::verifyOtp($in['challenge_token'], $in['otp']);
if (!$admin) {
    throw new ApiException('Verification failed. Please try again.', 400);
}

// OTP verified: issue single-use reset token
$resetToken = AdminOTPService::issueResetToken($in['challenge_token']);

Audit::log('password_reset_otp_verified', 'admin', (int) $admin['id'], null, null, (int) $admin['id']);
Response::success(['reset_token' => $resetToken], 'Code verified. You can now set a new password.');
