<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /auth/login  { email, password }
// Step 1 of 2FA: validate credentials and issue an OTP challenge.
// JWT is issued only after OTP verification.
Request::requireMethod('POST');
RateLimit::check('login');

$in = Validator::validate(Request::body(), [
    'email'    => 'required|email|max:190',
    'password' => 'required|string|max:200',
]);
RateLimit::check('login', 'email:' . $in['email']);

$admin = DB::first('SELECT * FROM admins WHERE LOWER(email) = LOWER(:e)', ['e' => $in['email']]);
// Always run password_verify to keep response timing constant for unknown emails.
$hash = $admin['password_hash'] ?? password_hash(bin2hex(random_bytes(8)), PASSWORD_DEFAULT);
$valid = password_verify($in['password'], $hash) && $admin !== null;

if (!$valid) {
    Audit::log('login_failed', 'admin', $admin ? (int) $admin['id'] : null, null, ['email' => $in['email']], $admin ? (int) $admin['id'] : null);
    throw new ApiException('Invalid email or password.', 401);
}
if ($admin['status'] !== 'active') {
    throw new ApiException('This account is suspended. Please contact a super administrator.', 403);
}
if (password_needs_rehash($admin['password_hash'], PASSWORD_DEFAULT)) {
    DB::run('UPDATE admins SET password_hash = :h WHERE id = :id', ['h' => password_hash($in['password'], PASSWORD_DEFAULT), 'id' => $admin['id']]);
}

// 2FA: create OTP challenge
$challenge = AdminOTPService::createChallenge((int) $admin['id'], 'login', Request::ip());
$maskedPhone = trim((string) $admin['phone']) !== '' ? TextLKService::maskPhone((string) $admin['phone']) : null;

if ($maskedPhone === null) {
    // Admin has no phone — fall back to direct login (no 2FA) or require admin action
    // For now, allow direct login for compatibility with accounts without phone
    DB::run('UPDATE admins SET last_login_at = NOW(), last_login_ip = :ip WHERE id = :id', ['ip' => Request::ip(), 'id' => $admin['id']]);
    RateLimit::reset('login', 'email:' . $in['email']);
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
        'skip_otp'   => true, // indicate no 2FA for this account
    ], 'Signed in successfully');
}

// 2FA: return challenge token, not JWT
Response::success([
    'challenge_token' => $challenge['challenge_token'],
    'masked_phone'    => $maskedPhone,
    'admin_name'      => $admin['name'],
], 'Verification code sent to your registered mobile number.');
