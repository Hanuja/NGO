<?php
declare(strict_types=1);

/**
 * OTP challenge service for login and password reset (2FA).
 * Centralizes OTP generation, verification, and Text.lk SMS sending.
 */
final class AdminOTPService
{
    private const OTP_LENGTH = 6;
    private const OTP_TTL_SECONDS = 300; // 5 minutes
    private const RESEND_COOLDOWN_SECONDS = 60;
    private const MAX_ATTEMPTS = 5;
    private const MAX_RESENDS = 10;

    /**
     * Create a new OTP challenge for an admin.
     * Returns the challenge token (to be sent to React) and optionally the dev OTP (in sandbox).
     */
    public static function createChallenge(int $adminId, string $type, string $ip): array
    {
        if (!in_array($type, ['login', 'password_reset'], true)) {
            throw new InvalidArgumentException('Invalid challenge type');
        }

        // Invalidate any existing unverified challenges of the same type for this admin.
        DB::run(
            'DELETE FROM admin_otp_challenges
             WHERE admin_id = :id AND challenge_type = :type AND verified_at IS NULL AND consumed_at IS NULL',
            ['id' => $adminId, 'type' => $type]
        );

        $challengeToken = bin2hex(random_bytes(32));
        DB::insert('admin_otp_challenges', [
            'admin_id'       => $adminId,
            'challenge_type' => $type,
            'challenge_token'=> $challengeToken,
            'expires_at'     => date('Y-m-d H:i:s', time() + self::OTP_TTL_SECONDS),
            'ip_address'     => $ip,
        ]);

        return ['challenge_token' => $challengeToken];
    }

    /**
     * Generate and send an OTP for an existing challenge.
     * Returns ['status' => 'queued|sandbox|failed', 'detail' => string, 'dev_otp' => '123456' (sandbox only)].
     */
    public static function sendOtp(string $challengeToken, string $mobile): array
    {
        $row = DB::first(
            'SELECT * FROM admin_otp_challenges
             WHERE challenge_token = :t AND expires_at > NOW() AND verified_at IS NULL AND consumed_at IS NULL
             ORDER BY id DESC LIMIT 1',
            ['t' => $challengeToken]
        );
        if (!$row) {
            throw new ApiException('Challenge expired or not found. Please start again.', 400);
        }
        if ($row['last_sent_at'] !== null && strtotime((string) $row['last_sent_at']) > time() - self::RESEND_COOLDOWN_SECONDS) {
            $wait = self::RESEND_COOLDOWN_SECONDS - (time() - strtotime((string) $row['last_sent_at']));
            throw new ApiException("Please wait {$wait} seconds before requesting another code.", 429);
        }
        if ((int) $row['resend_count'] >= self::MAX_RESENDS) {
            throw new ApiException('Too many code requests. Please start the process again.', 429);
        }

        $normalized = TextLKService::normalizePhone($mobile);
        if ($normalized === null) {
            throw new ApiException('No valid mobile number is registered for this account. Contact an administrator.', 422);
        }

        $otp = str_pad((string) random_int(0, 999999), self::OTP_LENGTH, '0', STR_PAD_LEFT);
        $purpose = $row['challenge_type'] === 'login' ? 'Admin Login' : 'Admin Password Reset';
        $message = "Your {$purpose} OTP is {$otp}. Valid for 5 minutes. Do not share this code.";

        $sms = TextLKService::sendSms($normalized, $message);
        if ($sms['status'] === 'failed') {
            throw new ApiException('We could not send the SMS right now. Please try again later.', 502);
        }

        DB::run(
            'UPDATE admin_otp_challenges SET otp_hash = :h, last_sent_at = NOW(), resend_count = resend_count + 1, attempts = 0 WHERE id = :id',
            ['h' => password_hash($otp, PASSWORD_DEFAULT), 'id' => (int) $row['id']]
        );

        $result = [
            'status' => $sms['status'],
            'detail' => $sms['detail'],
            'resend_after' => self::RESEND_COOLDOWN_SECONDS,
            'expires_in' => self::OTP_TTL_SECONDS,
        ];

        // Development convenience only — never expose the OTP outside local dev.
        if (config('env') === 'development' && config('debug') && $sms['status'] === 'sandbox') {
            $result['dev_otp'] = $otp;
        }

        return $result;
    }

    /**
     * Verify an OTP for a challenge.
     * Returns the admin record if verified (for login) or null (for password reset, caller handles further steps).
     */
    public static function verifyOtp(string $challengeToken, string $otp): ?array
    {
        if (!preg_match('/^\d{6}$/', $otp)) {
            throw new ApiException('Please enter the 6-digit code from the SMS.', 422, ['otp' => 'Enter the 6-digit code.']);
        }

        $row = DB::first(
            'SELECT * FROM admin_otp_challenges
             WHERE challenge_token = :t AND expires_at > NOW() AND verified_at IS NULL AND consumed_at IS NULL
             ORDER BY id DESC LIMIT 1',
            ['t' => $challengeToken]
        );
        if (!$row || $row['otp_hash'] === null) {
            throw new ApiException('The code has expired. Please request a new one.', 400);
        }
        if ((int) $row['attempts'] >= self::MAX_ATTEMPTS) {
            throw new ApiException('Too many incorrect attempts. Please request a new code.', 429);
        }

        if (!password_verify($otp, (string) $row['otp_hash'])) {
            DB::run('UPDATE admin_otp_challenges SET attempts = attempts + 1 WHERE id = :id', ['id' => (int) $row['id']]);
            $left = self::MAX_ATTEMPTS - ((int) $row['attempts'] + 1);
            throw new ApiException("Incorrect code. {$left} attempt(s) remaining.", 422, ['otp' => 'Incorrect code.']);
        }

        // Mark as verified
        DB::run('UPDATE admin_otp_challenges SET verified_at = NOW() WHERE id = :id', ['id' => (int) $row['id']]);

        $admin = DB::first('SELECT * FROM admins WHERE id = :id', ['id' => (int) $row['admin_id']]);
        return $admin;
    }

    /**
     * Issue a reset token after OTP verification (for password reset).
     */
    public static function issueResetToken(string $challengeToken): string
    {
        $resetToken = bin2hex(random_bytes(32));
        DB::run(
            'UPDATE admin_otp_challenges SET reset_token_hash = :h, reset_token_expires = NOW() + INTERVAL \'10 minutes\'
             WHERE challenge_token = :t AND verified_at IS NOT NULL AND reset_token_hash IS NULL',
            ['h' => hash('sha256', $resetToken), 't' => $challengeToken]
        );
        return $resetToken;
    }

    /**
     * Consume a challenge after successful use (e.g., login completed or password reset).
     * Prevents reuse.
     */
    public static function consumeChallenge(string $challengeToken): void
    {
        DB::run(
            'UPDATE admin_otp_challenges SET consumed_at = NOW() WHERE challenge_token = :t AND consumed_at IS NULL',
            ['t' => $challengeToken]
        );
    }

    /**
     * Invalidate all outstanding OTP challenges for an admin (e.g., after password reset).
     */
    public static function invalidateAllForAdmin(int $adminId): void
    {
        DB::run(
            'UPDATE admin_otp_challenges SET consumed_at = NOW() WHERE admin_id = :id AND consumed_at IS NULL',
            ['id' => $adminId]
        );
    }
}
