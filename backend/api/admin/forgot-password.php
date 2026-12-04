<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /admin/forgot-password { mobile }
// Step 1 of password reset: find admin by mobile number and issue OTP challenge.
// Response is intentionally generic when the account does not exist or has no phone.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('forms');

$in = Validator::validate(Request::body(), ['mobile' => 'required|string|max:40']);
RateLimit::check('forms', 'mobile:' . $in['mobile']);

$normalized = TextLKService::normalizePhone($in['mobile']);
$response = ['message' => 'If an account exists for that mobile number, a verification code will be sent.'];

if ($normalized !== null) {
    $admin = DB::first(
        "SELECT id, name, email, phone FROM admins WHERE phone = :p AND status = 'active'",
        ['p' => $normalized]
    );
    if ($admin) {
        $challenge = AdminOTPService::createChallenge((int) $admin['id'], 'password_reset', Request::ip());
        $response['challenge_token'] = $challenge['challenge_token'];
        $response['masked_phone'] = TextLKService::maskPhone((string) $admin['phone']);
        Audit::log('password_reset_requested', 'admin', (int) $admin['id'], null, null, (int) $admin['id']);
    }
}

Response::success($response, $response['message']);
