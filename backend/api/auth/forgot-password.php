<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /auth/forgot-password { email }
// Always returns the same response so account existence is not revealed.
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('forms');
$in = Validator::validate(Request::body(), ['email' => 'required|email|max:190']);

$admin = DB::first("SELECT id, name, email FROM admins WHERE LOWER(email) = LOWER(:e) AND status = 'active'", ['e' => $in['email']]);
if ($admin) {
    $token = bin2hex(random_bytes(32));
    DB::run(
        "UPDATE admins SET reset_token_hash = :h, reset_expires_at = NOW() + INTERVAL '1 hour' WHERE id = :id",
        ['h' => hash('sha256', $token), 'id' => $admin['id']]
    );
    $link = config('admin_url') . '/admin/forgot-password?token=' . $token . '&email=' . rawurlencode($admin['email']);
    $body = '<p>Hello ' . e($admin['name']) . ',</p><p>We received a request to reset your OUR PEOPLE admin password. This link is valid for one hour.</p>'
        . '<p style="margin:28px 0;"><a href="' . e($link) . '" style="background:#0B3D91;color:#fff;padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:bold;">Reset password</a></p>'
        . '<p style="font-size:13px;color:#5A6C7D;">If you did not request this, you can ignore this email. Your password will not change.</p>';
    EmailService::send($admin['email'], 'Reset your OUR PEOPLE admin password', EmailService::layout('Password reset', $body), [], ['template' => 'password_reset', 'related_type' => 'admin', 'related_id' => (int) $admin['id']]);
    Audit::log('password_reset_requested', 'admin', (int) $admin['id'], null, null, (int) $admin['id']);
}

Response::success(null, 'If an account exists for that email, a reset link has been sent.');
