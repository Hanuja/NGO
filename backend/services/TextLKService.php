<?php
declare(strict_types=1);

/**
 * Text.lk SMS gateway (https://app.text.lk).
 * Configuration lives only in backend/.env — never exposed to React.
 *
 *   TEXTLK_API_TOKEN=...
 *   TEXTLK_SENDER_ID=...        (approved sender ID)
 *   TEXTLK_API_URL=https://app.text.lk/api/v3/sms/send
 *   TEXTLK_MODE=live|sandbox
 */
final class TextLKService
{
    /** Normalize a Sri Lankan mobile number to international digits (94XXXXXXXXX). */
    public static function normalizePhone(string $phone): ?string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if ($digits === '') {
            return null;
        }
        if (str_starts_with($digits, '94')) {
            $national = substr($digits, 2);
        } elseif (str_starts_with($digits, '0')) {
            $national = substr($digits, 1);
        } else {
            $national = $digits;
        }
        // Sri Lankan mobile: 9 digits starting with 7
        if (!preg_match('/^7\d{8}$/', $national)) {
            return null;
        }
        return '94' . $national;
    }

    /** Mask a phone number for display, e.g. +94 77 XXX XX45. */
    public static function maskPhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (strlen($digits) < 7) {
            return $phone;
        }
        $head = substr($digits, 0, 4);
        $tail = substr($digits, -2);
        $middle = str_repeat('X', max(0, strlen($digits) - 6));
        return '+' . $head . ' ' . $middle . ' ' . $tail;
    }

    /**
     * Send an SMS. Returns ['status' => 'queued|sandbox|failed|unknown', 'detail' => string].
     * Never logs the message body (it may contain an OTP).
     */
    public static function sendSms(string $to, string $message): array
    {
        $token    = (string) Env::get('TEXTLK_API_TOKEN', '');
        $senderId = (string) Env::get('TEXTLK_SENDER_ID', '');
        $mode     = strtolower((string) Env::get('TEXTLK_MODE', 'sandbox'));
        $url      = rtrim((string) Env::get('TEXTLK_API_URL', 'https://app.text.lk/api/v3/sms/send'), '/');

        $recipient = self::normalizePhone($to);
        if ($recipient === null) {
            return ['status' => 'failed', 'detail' => 'Invalid recipient phone number'];
        }

        if ($mode !== 'live' || $token === '') {
            // Sandbox: nothing leaves the server. Callers may surface the OTP in dev only.
            return ['status' => 'sandbox', 'detail' => 'SMS gateway is in sandbox mode or not configured'];
        }

        $payload = json_encode([
            'recipient' => $recipient,
            'sender_id' => $senderId,
            'type'      => 'plain',
            'message'   => $message,
        ], JSON_UNESCAPED_UNICODE);

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/json',
                'Accept: application/json',
                'api-key: ' . $token,
                'Authorization: Bearer ' . $token,
            ],
            CURLOPT_TIMEOUT        => 15,
            CURLOPT_CONNECTTIMEOUT => 8,
        ]);
        $body   = curl_exec($ch);
        $errno  = curl_errno($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($body === false || $errno !== 0) {
            log_error('Text.lk SMS send failed: curl error ' . $errno);
            return ['status' => 'failed', 'detail' => 'SMS gateway unreachable'];
        }

        $decoded = json_decode((string) $body, true);
        $ok = is_array($decoded)
            && ($decoded['status'] ?? '') !== 'error'
            && !isset($decoded['error'])
            && ($status === 200 || $status === 201 || ($status >= 200 && $status < 300));

        // Store a safe log line (no OTP, no full message).
        log_error(sprintf('Text.lk SMS to %s…%s HTTP %d status=%s', substr($recipient, 0, 4), substr($recipient, -2), $status, $ok ? 'accepted' : 'rejected'));

        if ($ok) {
            // HTTP 2xx means the gateway accepted the request; delivery is not guaranteed.
            return ['status' => 'queued', 'detail' => 'accepted by gateway'];
        }
        return ['status' => $status >= 500 ? 'unknown' : 'failed', 'detail' => 'gateway rejected the request (HTTP ' . $status . ')'];
    }
}
