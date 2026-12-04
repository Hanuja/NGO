<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/forgot-password/resend-otp { challenge_token }
// Resend the password reset OTP via SMS.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('forms');

$in = Validator::validate(Request::body(), ['challenge_token' => 'required|string|max:128']);

$row = DB::first(
    'SELECT a.phone FROM admin_otp_challenges c JOIN admins a ON a.id = c.admin_id
     WHERE c.challenge_token = :t AND c.challenge_type = \'password_reset\' AND c.expires_at > NOW() AND c.verified_at IS NULL AND c.consumed_at IS NULL
     ORDER BY c.id DESC LIMIT 1',
    ['t' => $in['challenge_token']]
);
if (!$row) {
    throw new ApiException('Challenge expired or not found. Please start again.', 400);
}

$result = AdminOTPService::sendOtp($in['challenge_token'], (string) $row['phone']);
Audit::log('password_reset_otp_resent', 'admin', null, null, ['status' => $result['status']], null);

Response::success($result, 'Verification code sent.');
