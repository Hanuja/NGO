<?php
declare(strict_types=1);

/**
 * Generic hosted-checkout adapter ("approved_provider").
 *
 * SANDBOX MODE (default): talks to the built-in sandbox provider served at
 *   /payments/sandbox-checkout. The sandbox keeps its own session store in
 *   backend/storage/sandbox (separate from our database, like a real provider),
 *   shows a hosted checkout page, and notifies us ONLY through an HMAC-signed
 *   webhook — exactly the flow a real provider uses. Nothing is charged.
 *
 * LIVE MODE: calls the approved provider's REST API at PAYMENT_API_BASE_URL using
 *   the contract documented in documentation/PAYMENT_INTEGRATION.md. Adjust the
 *   endpoint paths/field names in this class to match the provider's documentation
 *   once the NGO's merchant account is approved.
 *
 * Webhook signature header:  X-CP-Signature: t=<unix>,v1=<hex hmac_sha256(secret, "<t>.<raw body>")>
 */
class ApprovedGateway implements PaymentGatewayInterface
{
    public const SIGNATURE_HEADER = 'x-cp-signature';

    public function __construct(protected array $cfg)
    {
    }

    public function name(): string
    {
        return 'approved_provider';
    }

    public function mode(): string
    {
        return $this->cfg['mode'];
    }

    public function isConfigured(): bool
    {
        return $this->mode() === 'sandbox'
            || ($this->cfg['api_base_url'] !== '' && $this->cfg['merchant_id'] !== '' && $this->cfg['secret'] !== '');
    }

    public function supportedCurrencies(): array
    {
        return array_values(array_unique(array_map('strtoupper', $this->cfg['currencies'])));
    }

    public function supportedMethods(): array
    {
        if ($this->mode() === 'sandbox') {
            return ['Visa', 'Mastercard', 'American Express'];
        }
        return ['Hosted checkout'];
    }

    public function supportsRecurring(): bool
    {
        return false; // Recurring charges need a provider subscription and renewal workflow.
    }

    public function createCheckoutSession(array $donation, array $donor, array $urls): array
    {
        if ($this->mode() === 'sandbox') {
            return $this->sandboxCreate($donation, $donor, $urls);
        }
        $this->requireLiveConfig();
        $payload = [
            'merchant_id'    => $this->cfg['merchant_id'],
            'reference'      => $donation['reference'],
            'amount'         => $donation['amount'],
            'currency'       => $donation['currency'],
            'description'    => 'Donation to OUR PEOPLE',
            'customer'       => ['first_name' => $donor['first_name'], 'last_name' => $donor['last_name'], 'email' => $donor['email'], 'phone' => $donor['phone'], 'country' => $donor['country']],
            'recurring'      => $donation['frequency'] === 'monthly' ? ['interval' => 'month'] : null,
            'success_url'    => $urls['success_url'],
            'cancel_url'     => $urls['cancel_url'],
            'notify_url'     => $urls['notify_url'],
        ];
        $res = $this->http('POST', '/checkout/sessions', $payload);
        if (empty($res['id']) || empty($res['url'])) {
            throw new ApiException('The payment provider did not return a checkout session.', 502);
        }
        return ['session_id' => (string) $res['id'], 'checkout_url' => (string) $res['url'], 'raw' => $res];
    }

    public function parseWebhook(string $rawBody, array $headers): array
    {
        $header = $headers[self::SIGNATURE_HEADER] ?? '';
        self::verifySignature($rawBody, $header, $this->webhookSecret(), (int) $this->cfg['webhook_tolerance']);

        $event = json_decode($rawBody, true);
        if (!is_array($event) || empty($event['id']) || empty($event['type']) || !isset($event['data']) || !is_array($event['data'])) {
            throw new ApiException('Malformed webhook payload.', 400);
        }
        $d = $event['data'];
        $status = match ($event['type']) {
            'payment.succeeded'  => 'successful',
            'payment.failed'     => 'failed',
            'payment.cancelled'  => 'cancelled',
            'refund.succeeded'   => (isset($d['refunded_amount'], $d['amount']) && bccomp_safe((string) $d['refunded_amount'], (string) $d['amount']) < 0) ? 'partially_refunded' : 'refunded',
            default              => 'pending',
        };
        return [
            'event_id'        => (string) $event['id'],
            'event_type'      => (string) $event['type'],
            'reference'       => (string) ($d['reference'] ?? ''),
            'session_id'      => isset($d['session_id']) ? (string) $d['session_id'] : null,
            'status'          => $status,
            'transaction_id'  => isset($d['transaction_id']) ? (string) $d['transaction_id'] : null,
            'amount'          => isset($d['amount']) ? (string) $d['amount'] : null,
            'currency'        => isset($d['currency']) ? strtoupper((string) $d['currency']) : null,
            'refunded_amount' => isset($d['refunded_amount']) ? (string) $d['refunded_amount'] : null,
            'payment_method'  => $d['payment_method'] ?? 'card',
            'card_brand'      => $d['card_brand'] ?? null,
            'card_last4'      => isset($d['card_last4']) ? substr(preg_replace('/\D/', '', (string) $d['card_last4']), -4) : null,
            'failure_reason'  => $d['failure_reason'] ?? null,
            'raw'             => $event,
        ];
    }

    public function retrievePayment(string $sessionId): ?array
    {
        if ($this->mode() === 'sandbox') {
            $s = self::sandboxLoad($sessionId);
            if (!$s) {
                return null;
            }
            return [
                'event_id'        => 'verify_' . $sessionId . '_' . $s['status'],
                'event_type'      => 'session.retrieved',
                'reference'       => $s['reference'],
                'session_id'      => $sessionId,
                'status'          => match ($s['status']) {
                    'paid' => 'successful', 'failed' => 'failed', 'cancelled' => 'cancelled',
                    'refunded' => 'refunded', 'partially_refunded' => 'partially_refunded', default => 'pending',
                },
                'transaction_id'  => $s['transaction_id'] ?? null,
                'amount'          => $s['amount'],
                'currency'        => $s['currency'],
                'refunded_amount' => $s['refunded_amount'] ?? '0.00',
                'payment_method'  => 'card',
                'card_brand'      => $s['card_brand'] ?? null,
                'card_last4'      => $s['card_last4'] ?? null,
                'failure_reason'  => $s['failure_reason'] ?? null,
                'raw'             => $s,
            ];
        }
        $this->requireLiveConfig();
        $res = $this->http('GET', '/checkout/sessions/' . rawurlencode($sessionId));
        $statusMap = ['paid' => 'successful', 'succeeded' => 'successful', 'failed' => 'failed', 'cancelled' => 'cancelled', 'expired' => 'cancelled', 'refunded' => 'refunded'];
        return [
            'event_id'       => 'verify_' . $sessionId . '_' . ($res['status'] ?? 'unknown'),
            'event_type'     => 'session.retrieved',
            'reference'      => (string) ($res['reference'] ?? ''),
            'session_id'     => $sessionId,
            'status'         => $statusMap[$res['status'] ?? ''] ?? 'pending',
            'transaction_id' => $res['transaction_id'] ?? null,
            'amount'         => isset($res['amount']) ? (string) $res['amount'] : null,
            'currency'       => isset($res['currency']) ? strtoupper((string) $res['currency']) : null,
            'refunded_amount'=> isset($res['refunded_amount']) ? (string) $res['refunded_amount'] : null,
            'payment_method' => $res['payment_method'] ?? 'card',
            'card_brand'     => $res['card_brand'] ?? null,
            'card_last4'     => $res['card_last4'] ?? null,
            'failure_reason' => $res['failure_reason'] ?? null,
            'raw'            => $res,
        ];
    }

    public function refund(array $donation, string $amount, string $reason): array
    {
        if ($this->mode() === 'sandbox') {
            $s = self::sandboxLoad((string) $donation['gateway_session_id']);
            if (!$s || $s['status'] === 'open') {
                throw new ApiException('Sandbox session not found or not paid.', 409);
            }
            $s['refunded_amount'] = money_add($s['refunded_amount'] ?? '0', $amount);
            $s['status'] = bccomp_safe($s['refunded_amount'], $s['amount']) >= 0 ? 'refunded' : 'partially_refunded';
            self::sandboxSave($s);
            return ['status' => 'succeeded', 'refund_id' => 're_test_' . bin2hex(random_bytes(8)), 'raw' => ['sandbox' => true, 'amount' => $amount, 'reason' => $reason]];
        }
        $this->requireLiveConfig();
        $res = $this->http('POST', '/refunds', [
            'transaction_id' => $donation['gateway_transaction_id'],
            'amount'         => $amount,
            'currency'       => $donation['currency'],
            'reason'         => $reason,
        ]);
        return ['status' => (string) ($res['status'] ?? 'pending'), 'refund_id' => $res['id'] ?? null, 'raw' => $res];
    }

    // ------------------------------------------------------------------ signatures

    public static function sign(string $rawBody, string $secret, ?int $timestamp = null): string
    {
        $t = $timestamp ?? time();
        return 't=' . $t . ',v1=' . hash_hmac('sha256', $t . '.' . $rawBody, $secret);
    }

    public static function verifySignature(string $rawBody, string $header, string $secret, int $tolerance): void
    {
        if ($secret === '') {
            throw new ApiException('Server misconfiguration: PAYMENT_WEBHOOK_SECRET is not set.', 500);
        }
        $parts = [];
        foreach (explode(',', $header) as $kv) {
            [$k, $v] = array_pad(explode('=', trim($kv), 2), 2, '');
            $parts[$k] = $v;
        }
        if (empty($parts['t']) || empty($parts['v1']) || !ctype_digit($parts['t'])) {
            throw new WebhookSignatureException('Missing or malformed signature header.');
        }
        if (abs(time() - (int) $parts['t']) > $tolerance) {
            throw new WebhookSignatureException('Signature timestamp outside the allowed tolerance.');
        }
        $expected = hash_hmac('sha256', $parts['t'] . '.' . $rawBody, $secret);
        if (!hash_equals($expected, $parts['v1'])) {
            throw new WebhookSignatureException('Signature mismatch.');
        }
    }

    protected function webhookSecret(): string
    {
        return (string) $this->cfg['webhook_secret'];
    }

    // ------------------------------------------------------------------ sandbox provider store

    private function sandboxCreate(array $donation, array $donor, array $urls): array
    {
        $id = 'cs_test_' . bin2hex(random_bytes(12));
        $session = [
            'session_id'   => $id,
            'reference'    => $donation['reference'],
            'amount'       => $donation['amount'],
            'currency'     => $donation['currency'],
            'frequency'    => $donation['frequency'],
            'donor_name'   => trim($donor['first_name'] . ' ' . $donor['last_name']),
            'donor_email'  => $donor['email'],
            'status'       => 'open',
            'form_token'   => bin2hex(random_bytes(16)),
            'success_url'  => $urls['success_url'],
            'cancel_url'   => $urls['cancel_url'],
            'created_at'   => time(),
            'expires_at'   => time() + 3600,
        ];
        self::sandboxSave($session);
        return [
            'session_id'   => $id,
            'checkout_url' => config('api_url') . '/payments/sandbox-checkout?session=' . $id,
            'raw'          => ['sandbox' => true, 'session_id' => $id, 'expires_at' => gmdate('c', $session['expires_at'])],
        ];
    }

    public static function sandboxLoad(string $sessionId): ?array
    {
        if (!preg_match('/^cs_test_[a-f0-9]{24}$/', $sessionId)) {
            return null;
        }
        $file = storage_path('sandbox') . '/' . $sessionId . '.json';
        if (!is_file($file)) {
            return null;
        }
        $data = json_decode((string) file_get_contents($file), true);
        return is_array($data) ? $data : null;
    }

    public static function sandboxSave(array $session): void
    {
        file_put_contents(storage_path('sandbox') . '/' . $session['session_id'] . '.json', json_encode($session, JSON_PRETTY_PRINT), LOCK_EX);
    }

    // ------------------------------------------------------------------ live HTTP

    private function requireLiveConfig(): void
    {
        if (!$this->cfg['api_base_url'] || !$this->cfg['merchant_id'] || !$this->cfg['secret']) {
            throw new ApiException('Live payments are not configured. Set PAYMENT_API_BASE_URL, PAYMENT_MERCHANT_ID and PAYMENT_SECRET, or use PAYMENT_MODE=sandbox.', 503);
        }
    }

    private function http(string $method, string $path, ?array $body = null): array
    {
        $json = $body !== null ? json_encode($body, JSON_UNESCAPED_SLASHES) : '';
        $ch = curl_init($this->cfg['api_base_url'] . $path);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST  => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 20,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/json',
                'Accept: application/json',
                'Authorization: Bearer ' . $this->cfg['secret'],
                'X-Merchant-Id: ' . $this->cfg['merchant_id'],
                'Idempotency-Key: ' . hash('sha256', $method . $path . $json),
            ],
            CURLOPT_POSTFIELDS     => $body !== null ? $json : null,
        ]);
        $resp = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($resp === false) {
            log_error('Payment provider unreachable', ['error' => $err]);
            throw new ApiException('The payment provider could not be reached. Please try again.', 502);
        }
        $data = json_decode((string) $resp, true);
        if ($code >= 400 || !is_array($data)) {
            log_error('Payment provider error', ['status' => $code, 'body' => mb_substr((string) $resp, 0, 1000)]);
            throw new ApiException('The payment provider rejected the request.', 502);
        }
        return $data;
    }
}

