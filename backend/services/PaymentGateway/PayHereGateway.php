<?php
declare(strict_types=1);

/**
 * PayHere (Sri Lanka) adapter.
 *
 * Implemented from the official documentation (support.payhere.lk, "Checkout API",
 * "Retrieval API" and "Refund API" pages):
 *
 *  Checkout  POST (form) https://sandbox.payhere.lk/pay/checkout   (sandbox)
 *                        https://www.payhere.lk/pay/checkout       (live — "www" is required)
 *            hash = UPPER(md5(merchant_id + order_id + amount + currency + UPPER(md5(merchant_secret))))
 *            amount formatted with 2 decimals and no thousands separator.
 *  Notify    POST application/x-www-form-urlencoded to notify_url (server to server):
 *            md5sig = UPPER(md5(merchant_id + order_id + payhere_amount + payhere_currency
 *                               + status_code + UPPER(md5(merchant_secret))))
 *            status_code: 2 success, 0 pending, -1 canceled, -2 failed, -3 chargedback
 *  OAuth     POST {base}/merchant/v1/oauth/token  (Basic base64(app_id:app_secret), grant_type=client_credentials)
 *  Retrieval GET  {base}/merchant/v1/payment/search?order_id=
 *  Refund    POST {base}/merchant/v1/payment/refund  {payment_id, description, amount?}
 *
 * Our donation reference is used as PayHere's order_id. The browser is sent to
 * /payments/payhere-checkout, which posts the signed form to PayHere; the merchant
 * secret never leaves the server. A donation is only marked successful from a
 * verified notification or a Retrieval API response — never from the return_url.
 */
final class PayHereGateway implements PaymentGatewayInterface
{
    private const SANDBOX_BASE = 'https://sandbox.payhere.lk';
    private const LIVE_BASE = 'https://www.payhere.lk';

    public function __construct(private array $cfg)
    {
    }

    public function name(): string
    {
        return 'payhere';
    }

    public function mode(): string
    {
        return $this->cfg['mode'];
    }

    public function isConfigured(): bool
    {
        return $this->c()['merchant_id'] !== '' && $this->c()['merchant_secret'] !== '';
    }

    public function supportedCurrencies(): array
    {
        $allowed = ['LKR', 'USD'];
        return array_values(array_intersect(array_map('strtoupper', $this->c()['currencies']), $allowed)) ?: ['LKR'];
    }

    public function supportedMethods(): array
    {
        return ['Visa', 'Mastercard', 'American Express', 'eZ Cash', 'mCash', 'Genie', 'FriMi', 'HNB'];
    }

    public function supportsRecurring(): bool
    {
        return false; // PayHere recurring uses a separate Recurring API; not enabled here.
    }

    public function baseUrl(): string
    {
        return $this->mode() === 'live' ? self::LIVE_BASE : self::SANDBOX_BASE;
    }

    public function checkoutUrl(): string
    {
        return $this->baseUrl() . '/pay/checkout';
    }

    /** No server-side session exists at PayHere: we hand the browser a signed link to our own form page. */
    public function createCheckoutSession(array $donation, array $donor, array $urls): array
    {
        $this->requireMerchant();
        $token = self::checkoutToken((string) $donation['reference']);
        $url = config('api_url') . '/payments/payhere-checkout?reference=' . rawurlencode((string) $donation['reference']) . '&token=' . $token;
        return [
            'session_id'   => (string) $donation['reference'],
            'checkout_url' => $url,
            'raw'          => ['gateway' => 'payhere', 'mode' => $this->mode(), 'order_id' => $donation['reference']],
        ];
    }

    /** Fields POSTed by the browser to PayHere's checkout. */
    public function checkoutFields(array $donation, array $donor, array $urls): array
    {
        $c = $this->requireMerchant();
        $amount = self::formatAmount((string) $donation['amount']);
        $currency = strtoupper((string) $donation['currency']);
        $orderId = (string) $donation['reference'];
        $item = $donation['campaign_title'] ?? null;
        return [
            'merchant_id' => $c['merchant_id'],
            'return_url'  => $urls['success_url'],
            'cancel_url'  => $urls['cancel_url'],
            'notify_url'  => $urls['notify_url'],
            'order_id'    => $orderId,
            'items'       => mb_substr('Donation to ' . config('name') . ($item ? ' - ' . $item : ''), 0, 250),
            'currency'    => $currency,
            'amount'      => $amount,
            'first_name'  => (string) $donor['first_name'],
            'last_name'   => (string) $donor['last_name'],
            'email'       => (string) $donor['email'],
            'phone'       => (string) ($donor['phone'] ?? ''),
            'address'     => implode(', ', array_filter([
                (string) ($donor['address_line1'] ?? $donor['address'] ?? ''),
                (string) ($donor['address_line2'] ?? ''),
                (string) ($donor['state_province'] ?? ''),
                (string) ($donor['postal_code'] ?? ''),
            ])),
            'city'        => (string) ($donor['city'] ?? ''),
            'country'     => (string) ($donor['country_name'] ?? $donor['country'] ?? ''),
            'custom_1'    => $orderId,
            'hash'        => self::checkoutHash($c['merchant_id'], $orderId, $amount, $currency, $c['merchant_secret']),
        ];
    }

    public function parseWebhook(string $rawBody, array $headers): array
    {
        $c = $this->requireMerchant();
        parse_str($rawBody, $p);
        foreach (['merchant_id', 'order_id', 'payment_id', 'payhere_amount', 'payhere_currency', 'status_code', 'md5sig'] as $k) {
            if (!isset($p[$k]) || !is_string($p[$k]) || $p[$k] === '') {
                throw new WebhookSignatureException("PayHere notification is missing '{$k}'.");
            }
        }
        if (!hash_equals($c['merchant_id'], $p['merchant_id'])) {
            throw new WebhookSignatureException('PayHere notification merchant_id does not match.');
        }
        $expected = self::notifySignature($p['merchant_id'], $p['order_id'], $p['payhere_amount'], $p['payhere_currency'], $p['status_code'], $c['merchant_secret']);
        if (!hash_equals($expected, strtoupper($p['md5sig']))) {
            throw new WebhookSignatureException('PayHere md5sig mismatch.');
        }

        $code = (string) $p['status_code'];
        $status = match ($code) {
            '2'  => 'successful',
            '0'  => 'pending',
            '-1' => 'cancelled',
            '-2' => 'failed',
            '-3' => 'refunded', // chargeback: the money was returned to the payer
            default => 'pending',
        };
        $method = isset($p['method']) ? strtoupper((string) $p['method']) : null;
        $raw = $p;
        unset($raw['card_holder_name']); // not needed; card_no is already masked by PayHere

        return [
            'event_id'        => 'payhere_' . $p['payment_id'] . '_' . $code,
            'event_type'      => 'payhere.notify.' . $code,
            'reference'       => (string) $p['order_id'],
            'session_id'      => (string) $p['order_id'],
            'status'          => $status,
            'transaction_id'  => (string) $p['payment_id'],
            'amount'          => self::formatAmount((string) $p['payhere_amount']),
            'currency'        => strtoupper((string) $p['payhere_currency']),
            'refunded_amount' => $code === '-3' ? self::formatAmount((string) $p['payhere_amount']) : null,
            'payment_method'  => $method,
            'card_brand'      => in_array($method, ['VISA', 'MASTER', 'AMEX'], true) ? $method : null,
            'card_last4'      => isset($p['card_no']) ? (substr(preg_replace('/\D/', '', (string) $p['card_no']), -4) ?: null) : null,
            'failure_reason'  => in_array($status, ['failed', 'cancelled'], true)
                ? mb_substr((string) ($p['status_message'] ?? ($status === 'cancelled' ? 'Cancelled at PayHere' : 'Payment failed')), 0, 500)
                : ($code === '-3' ? 'Chargeback reported by PayHere' : null),
            'raw'             => $raw,
        ];
    }

    /** Server-to-server status check through the Retrieval API (needs PAYHERE_APP_ID / PAYHERE_APP_SECRET). */
    public function retrievePayment(string $sessionId): ?array
    {
        if (!$this->hasApiCredentials()) {
            return null;
        }
        $res = $this->api('GET', '/merchant/v1/payment/search?order_id=' . rawurlencode($sessionId));
        $top = (int) ($res['status'] ?? -1);
        $payments = is_array($res['data'] ?? null) ? $res['data'] : [];
        $match = null;
        foreach ($payments as $pay) {
            if (is_array($pay) && (string) ($pay['order_id'] ?? '') === $sessionId) {
                // PayHere does not enforce unique order ids; prefer a received payment.
                if ($match === null || in_array($pay['status'] ?? '', ['RECEIVED', 'REFUNDED', 'CHARGEBACKED'], true)) {
                    $match = $pay;
                }
            }
        }
        if ($top === -1 || !$match) {
            return $top === -2 ? $this->retrieved($sessionId, 'failed', null, $res) : null;
        }
        $status = match ((string) ($match['status'] ?? '')) {
            'RECEIVED'                                            => 'successful',
            'REFUNDED', 'CHARGEBACKED'                            => 'refunded',
            'REFUND REQUESTED', 'REFUND PROCESSING'               => 'successful',
            default                                               => $top === -2 ? 'failed' : 'pending',
        };
        return $this->retrieved($sessionId, $status, $match, $res);
    }

    public function refund(array $donation, string $amount, string $reason): array
    {
        if (!$this->hasApiCredentials()) {
            throw new ApiException('PayHere refunds need PAYHERE_APP_ID and PAYHERE_APP_SECRET (PayHere > Settings > API Keys). Nothing was changed.', 503);
        }
        if (empty($donation['gateway_transaction_id'])) {
            throw new ApiException('This donation has no PayHere payment id to refund.', 409);
        }
        $body = ['payment_id' => (string) $donation['gateway_transaction_id'], 'description' => mb_substr($reason !== '' ? $reason : 'Donation refund', 0, 250)];
        if (bccomp_safe($amount, (string) $donation['amount']) < 0) {
            $body['amount'] = self::formatAmount($amount);
        }
        $res = $this->api('POST', '/merchant/v1/payment/refund', $body);
        if ((int) ($res['status'] ?? 0) !== 1) {
            log_error('PayHere refund declined', ['reference' => $donation['reference'], 'response' => $res]);
            throw new ApiException('PayHere did not process the refund: ' . mb_substr((string) ($res['msg'] ?? 'unknown error'), 0, 200), 502);
        }
        return ['status' => 'succeeded', 'refund_id' => isset($res['data']) ? (string) $res['data'] : null, 'raw' => $res];
    }

    // ------------------------------------------------------------------ signatures

    public static function formatAmount(string $amount): string
    {
        return number_format((float) $amount, 2, '.', '');
    }

    public static function checkoutHash(string $merchantId, string $orderId, string $amount, string $currency, string $secret): string
    {
        return strtoupper(md5($merchantId . $orderId . self::formatAmount($amount) . $currency . strtoupper(md5($secret))));
    }

    public static function notifySignature(string $merchantId, string $orderId, string $amount, string $currency, string $statusCode, string $secret): string
    {
        return strtoupper(md5($merchantId . $orderId . $amount . $currency . $statusCode . strtoupper(md5($secret))));
    }

    /** Link token so only the donor who created the donation can open its checkout form. */
    public static function checkoutToken(string $reference): string
    {
        return hash_hmac('sha256', 'payhere-checkout|' . $reference, (string) config('jwt.secret'));
    }

    // ------------------------------------------------------------------ internals

    private function c(): array
    {
        return $this->cfg['payhere'];
    }

    private function requireMerchant(): array
    {
        $c = $this->c();
        if ($c['merchant_id'] === '' || $c['merchant_secret'] === '') {
            throw new ApiException('PayHere is not configured. Set PAYHERE_MERCHANT_ID and PAYHERE_MERCHANT_SECRET in backend/.env.', 503);
        }
        return $c;
    }

    private function hasApiCredentials(): bool
    {
        return $this->c()['app_id'] !== '' && $this->c()['app_secret'] !== '';
    }

    private function retrieved(string $orderId, string $status, ?array $pay, array $raw): array
    {
        $amount = $pay['amount_detail']['gross'] ?? $pay['amount'] ?? null;
        $method = $pay['payment_method']['method'] ?? null;
        return [
            'event_id'        => 'payhere_retrieval_' . $orderId . '_' . $status,
            'event_type'      => 'payhere.retrieval',
            'reference'       => $orderId,
            'session_id'      => $orderId,
            'status'          => $status,
            'transaction_id'  => isset($pay['payment_id']) ? (string) $pay['payment_id'] : null,
            'amount'          => $amount !== null ? self::formatAmount((string) $amount) : null,
            'currency'        => isset($pay['currency']) ? strtoupper((string) $pay['currency']) : null,
            'refunded_amount' => $status === 'refunded' && $amount !== null ? self::formatAmount((string) $amount) : null,
            'payment_method'  => $method ? strtoupper((string) $method) : null,
            'card_brand'      => in_array(strtoupper((string) $method), ['VISA', 'MASTER', 'AMEX'], true) ? strtoupper((string) $method) : null,
            'card_last4'      => isset($pay['payment_method']['card_no']) ? (substr(preg_replace('/\D/', '', (string) $pay['payment_method']['card_no']), -4) ?: null) : null,
            'failure_reason'  => $status === 'failed' ? 'Declined by PayHere' : null,
            'raw'             => ['status' => $raw['status'] ?? null, 'msg' => $raw['msg'] ?? null, 'payment' => $pay ? array_diff_key($pay, ['customer' => 1]) : null],
        ];
    }

    private function accessToken(): string
    {
        $cacheFile = storage_path('logs') . '/payhere-token-' . $this->mode() . '.json';
        $cached = is_file($cacheFile) ? json_decode((string) file_get_contents($cacheFile), true) : null;
        if (is_array($cached) && ($cached['expires_at'] ?? 0) > time() + 30 && !empty($cached['token'])) {
            return (string) $cached['token'];
        }
        $c = $this->c();
        $res = $this->http('POST', $this->baseUrl() . '/merchant/v1/oauth/token', 'grant_type=client_credentials', [
            'Authorization: Basic ' . base64_encode($c['app_id'] . ':' . $c['app_secret']),
            'Content-Type: application/x-www-form-urlencoded',
        ]);
        if (empty($res['access_token'])) {
            log_error('PayHere OAuth failed', ['response' => $res]);
            throw new ApiException('Could not authenticate with PayHere. Check PAYHERE_APP_ID / PAYHERE_APP_SECRET.', 502);
        }
        @file_put_contents($cacheFile, json_encode(['token' => $res['access_token'], 'expires_at' => time() + (int) ($res['expires_in'] ?? 300)]), LOCK_EX);
        return (string) $res['access_token'];
    }

    private function api(string $method, string $path, ?array $body = null): array
    {
        return $this->http($method, $this->baseUrl() . $path, $body !== null ? json_encode($body, JSON_UNESCAPED_SLASHES) : null, [
            'Authorization: Bearer ' . $this->accessToken(),
            'Content-Type: application/json',
            'Accept: application/json',
        ]);
    }

    private function http(string $method, string $url, ?string $body, array $headers): array
    {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST  => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 20,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_HTTPHEADER     => $headers,
        ]);
        if ($body !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
        }
        $resp = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($resp === false) {
            log_error('PayHere unreachable', ['error' => $err]);
            throw new ApiException('PayHere could not be reached. Please try again.', 502);
        }
        $data = json_decode((string) $resp, true);
        if (!is_array($data)) {
            log_error('PayHere invalid response', ['status' => $code, 'body' => mb_substr((string) $resp, 0, 500)]);
            throw new ApiException('PayHere returned an unexpected response.', 502);
        }
        if ($code >= 400 && !isset($data['status'])) {
            log_error('PayHere error', ['status' => $code, 'body' => $data]);
            throw new ApiException('PayHere rejected the request.', 502);
        }
        return $data;
    }
}
