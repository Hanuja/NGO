<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/send-reset-otp { request_token }
// Generates a 6-digit OTP, stores only its hash, and sends it via Text.lk SMS.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('forms');

$in = Validator::validate(Request::body(), ['request_token' => 'required|string|max:128']);

$row = DB::first(
    'SELECT r.*, a.phone, a.email FROM admin_password_resets r JOIN admins a ON a.id = r.admin_id
     WHERE r.request_token_hash = :h AND r.request_expires_at > NOW() AND r.verified_at IS NULL
     ORDER BY r.id DESC LIMIT 1',
    ['h' => hash('sha256', $in['request_token'])]
);
if (!$row) {
    throw new ApiException('This reset request has expired. Please start again.', 400);
}
if ($row['reset_token_hash'] !== null) {
    throw new ApiException('This reset request was already verified.', 400);
}
if ($row['last_sent_at'] !== null && strtotime((string) $row['last_sent_at']) > time() - 60) {
    $wait = 60 - (time() - strtotime((string) $row['last_sent_at']));
    throw new ApiException("Please wait {$wait} seconds before requesting another code.", 429);
}
if ((int) $row['resend_count'] >= 10) {
    throw new ApiException('Too many code requests. Please start the reset process again.', 429);
}

$phone = TextLKService::normalizePhone((string) $row['phone']);
if ($phone === null) {
    throw new ApiException('No valid mobile number is registered for this account. Contact an administrator.', 422);
}

$otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
$message = "Your MY PEOPLE admin password reset code is {$otp}. It is valid for 5 minutes. Do not share it with anyone.";

$sms = TextLKService::sendSms($phone, $message);
if ($sms['status'] === 'failed') {
    throw new ApiException('We could not send the SMS right now. Please try again later.', 502);
}

DB::run(
    'UPDATE admin_password_resets SET otp_hash = :h, expires_at = NOW() + INTERVAL \'5 minutes\', attempts = 0,
            resend_count = resend_count + 1, last_sent_at = NOW() WHERE id = :id',
    ['h' => password_hash($otp, PASSWORD_DEFAULT), 'id' => (int) $row['id']]
);

Audit::log('password_reset_otp_sent', 'admin', (int) $row['admin_id'], null, ['sms' => $sms['status']], (int) $row['admin_id']);

$data = ['resend_after' => 60, 'expires_in' => 300, 'sms_status' => $sms['status']];
// Development convenience only — never expose the OTP outside local dev.
if (config('env') === 'development' && config('debug') && $sms['status'] === 'sandbox') {
    $data['dev_otp'] = $otp;
}
Response::success($data, 'Verification code sent to your registered mobile number.');
