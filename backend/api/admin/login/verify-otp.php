<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/login/verify-otp { challenge_token, otp }
// Step 2 of 2FA: verify OTP and issue JWT.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('login');
RateLimit::check('login', 'otp:' . Request::ip());

$in = Validator::validate(Request::body(), [
    'challenge_token' => 'required|string|max:128',
    'otp'             => 'required|string|max:10',
]);

$admin = AdminOTPService::verifyOtp($in['challenge_token'], $in['otp']);
if (!$admin) {
    throw new ApiException('Verification failed. Please try again.', 400);
}

// OTP verified: issue JWT, consume challenge, update last login
DB::transaction(function () use ($admin, $in): void {
    DB::run('UPDATE admins SET last_login_at = NOW(), last_login_ip = :ip WHERE id = :id', ['ip' => Request::ip(), 'id' => (int) $admin['id']]);
    AdminOTPService::consumeChallenge($in['challenge_token']);
});

RateLimit::reset('login', 'email:' . $admin['email']);
$token = Auth::issueToken($admin);
Audit::log('login', 'admin', (int) $admin['id'], null, null, (int) $admin['id']);

Response::success([
    'token'      => $token['token'],
    'expires_at' => $token['expires_at'],
    'admin'      => [
        'id' => (int) $admin['id'], 'name' => $admin['name'], 'email' => $admin['email'], 'role' => $admin['role'],
        'phone' => $admin['phone'], 'avatar_url' => $admin['avatar_url'],
    ],
    'permissions' => Permissions::forRole($admin['role']),
], 'Signed in successfully');
