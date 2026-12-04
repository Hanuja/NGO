<?php
declare(strict_types=1);

// One-time Stripe adapter; signed webhooks or API retrieval are the only success authority.
final class StripeGateway implements PaymentGatewayInterface
{
    private const API_BASE = 'https://api.stripe.com/v1';
    private const ZERO_DECIMAL = ['JPY', 'KRW', 'CLP', 'VND'];

    public function __construct(private array $cfg)
    {
    }

    public function name(): string
    {
        return 'stripe';
    }

    public function mode(): string
    {
        return $this->cfg['mode'];
    }

    public function isConfigured(): bool
    {
        $c = $this->cfg['stripe'];
        $prefix = $this->mode() === 'live' ? 'live' : 'test';
        return str_starts_with($c['secret_key'], 'sk_' . $prefix . '_')
            && str_starts_with($c['publishable_key'], 'pk_' . $prefix . '_')
            && str_starts_with($c['webhook_secret'], 'whsec_')
            && in_array('card', array_map('strtolower', $c['payment_method_types']), true);
    }

    public function supportedCurrencies(): array
    {
        return array_values(array_diff(array_map('strtoupper', $this->cfg['stripe']['currencies']), ['LKR']));
    }

    public function supportedMethods(): array
    {
        $labels = ['card' => 'Card'];
        $methods = array_values(array_filter(
            array_map('strtolower', $this->cfg['stripe']['payment_method_types']),
            fn(string $method): bool => $method === 'card'
        ));
        return array_map(fn(string $method): string => $labels[$method], $methods);
    }

    public function supportsRecurring(): bool
    {
        return false;
    }

    public function createCheckoutSession(array $donation, array $donor, array $urls): array
    {
        $this->requireConfigured();
        $currency = strtoupper((string) $donation['currency']);
        if (!in_array($currency, $this->supportedCurrencies(), true)) {
            throw new ApiException('This currency is not enabled for international donations.', 422, ['currency' => 'Choose a supported international currency.']);
        }
        if ($donation['frequency'] !== 'one_time') {
            throw new ApiException('Monthly donations are not available through this checkout.', 422, ['frequency' => 'Choose a one-time donation.']);
        }

        $description = 'Donation to ' . config('name');
        if (!empty($donation['campaign_title'])) {
            $description .= ' - ' . mb_substr((string) $donation['campaign_title'], 0, 100);
        }
        $payload = [
            'amount'               => $this->minorUnits((string) $donation['amount'], $currency),
            'currency'             => strtolower($currency),
            'description'          => mb_substr($description, 0, 500),
            'payment_method_types' => ['card'],
            'metadata'             => [
                'reference'        => (string) $donation['reference'],
                'payment_category' => 'international',
                'donation_id'      => (string) $donation['id'],
            ],
            'receipt_email' => (string) $donor['email'],
        ];
        $idempotencyKey = (string) $donation['reference'];
        $previousSession = (string) ($donation['gateway_session_id'] ?? '');
        if (in_array($donation['status'], ['failed', 'cancelled'], true) && $previousSession !== '') {
            $idempotencyKey .= ':retry:' . $previousSession;
        }
        $response = $this->http('POST', '/payment_intents', $payload, $idempotencyKey);
        if (empty($response['id']) || empty($response['client_secret'])) {
            throw new ApiException('Stripe did not return a secure payment session.', 502);
        }
        $raw = $response;
        unset($raw['client_secret']);

        return [
            'session_id'        => (string) $response['id'],
            'payment_intent_id' => (string) $response['id'],
            'client_secret'     => (string) $response['client_secret'],
            'checkout_url'      => null,
            'raw'               => $raw,
        ];
    }

    public function parseWebhook(string $rawBody, array $headers): array
    {
        $this->requireConfigured();
        $header = (string) ($headers['stripe-signature'] ?? '');
        $timestamp = $this->verifySignature($header, $rawBody, (string) $this->cfg['stripe']['webhook_secret'], (int) $this->cfg['webhook_tolerance']);
        $event = json_decode($rawBody, true);
        if (!is_array($event) || empty($event['id']) || empty($event['type']) || !isset($event['data']['object']) || !is_array($event['data']['object'])) {
            throw new ApiException('Malformed Stripe webhook payload.', 400);
        }
        $object = $event['data']['object'];
        $type = (string) $event['type'];
        $status = match ($type) {
            'payment_intent.succeeded' => 'successful',
            'payment_intent.payment_failed' => 'failed',
            'payment_intent.canceled' => 'cancelled',
            'charge.refunded' => $this->refundStatus($object),
            // Refund.updated lacks the cumulative charge total; charge.refunded is authoritative.
            default => 'pending',
        };
        $paymentIntent = is_array($object['payment_intent'] ?? null)
            ? $object['payment_intent']
            : (string) ($object['payment_intent'] ?? $object['id'] ?? '');
        $metadata = is_array($object['metadata'] ?? null) ? $object['metadata'] : [];
        $method = $this->paymentMethod($object);

        return [
            'event_id'        => (string) $event['id'],
            'event_type'      => $type,
            'reference'       => (string) ($metadata['reference'] ?? ''),
            'session_id'      => $paymentIntent !== '' ? $paymentIntent : null,
            'status'          => $status,
            'transaction_id'  => $paymentIntent !== '' ? $paymentIntent : (string) ($object['id'] ?? ''),
            'amount'          => isset($object['amount']) ? $this->decimalAmount((int) $object['amount'], (string) ($object['currency'] ?? '')) : null,
            'currency'        => isset($object['currency']) ? strtoupper((string) $object['currency']) : null,
            'refunded_amount' => isset($object['amount_refunded']) ? $this->decimalAmount((int) $object['amount_refunded'], (string) ($object['currency'] ?? '')) : null,
            'payment_method'  => $method,
            'payment_method_type' => $method,
            'card_brand'      => null,
            'card_last4'      => null,
            'failure_reason'  => $status === 'failed' ? mb_substr((string) ($object['last_payment_error']['message'] ?? 'Stripe declined the payment'), 0, 500) : null,
            'raw'             => $event,
            'webhook_at'      => $timestamp,
        ];
    }

    public function retrievePayment(string $sessionId): ?array
    {
        $this->requireConfigured();
        if (!preg_match('/^pi_[A-Za-z0-9]+$/', $sessionId)) {
            return null;
        }
        $object = $this->http('GET', '/payment_intents/' . rawurlencode($sessionId) . '?expand[]=latest_charge', null, $sessionId);
        $status = match ((string) ($object['status'] ?? '')) {
            'succeeded' => 'successful',
            'canceled' => 'cancelled',
            'requires_payment_method' => 'failed',
            default => 'pending',
        };
        $charge = is_array($object['latest_charge'] ?? null) ? $object['latest_charge'] : [];
        $details = is_array($charge['payment_method_details'] ?? null) ? $charge['payment_method_details'] : [];
        $card = is_array($details['card'] ?? null) ? $details['card'] : [];
        $method = $this->paymentMethod($object);
        $amount = (int) ($object['amount_received'] ?? $object['amount'] ?? 0);
        $currency = (string) ($object['currency'] ?? '');

        return [
            'event_id'        => 'stripe_retrieve_' . $sessionId . '_' . (string) ($object['status'] ?? 'unknown'),
            'event_type'      => 'stripe.payment_intent.retrieved',
            'reference'       => (string) ($object['metadata']['reference'] ?? ''),
            'session_id'      => $sessionId,
            'status'          => $status,
            'transaction_id'  => $sessionId,
            'amount'          => $this->decimalAmount($amount, $currency),
            'currency'        => strtoupper($currency),
            'refunded_amount' => $this->decimalAmount((int) ($charge['amount_refunded'] ?? $object['amount_refunded'] ?? 0), $currency),
            'payment_method'  => $method,
            'payment_method_type' => $method,
            'card_brand'      => $card['brand'] ?? null,
            'card_last4'      => isset($card['last4']) ? (string) $card['last4'] : null,
            'failure_reason'  => $status === 'failed' ? mb_substr((string) ($object['last_payment_error']['message'] ?? 'Stripe declined the payment'), 0, 500) : null,
            'raw'             => $object,
        ];
    }

    public function refund(array $donation, string $amount, string $reason): array
    {
        $this->requireConfigured();
        $currency = strtoupper((string) $donation['currency']);
        $payload = [
            'payment_intent' => (string) $donation['gateway_transaction_id'],
            'amount'         => $this->minorUnits($amount, $currency),
            'reason'         => 'requested_by_customer',
            'metadata'       => ['reference' => (string) $donation['reference'], 'note' => mb_substr($reason, 0, 500)],
        ];
        $response = $this->http('POST', '/refunds', $payload, 'refund_' . $donation['reference'] . '_' . $amount);
        if (($response['status'] ?? '') === 'failed') {
            throw new ApiException('Stripe declined the refund.', 502);
        }
        return ['status' => ($response['status'] ?? '') === 'succeeded' ? 'succeeded' : 'pending', 'refund_id' => $response['id'] ?? null, 'raw' => $response];
    }

    public static function verifySignature(string $header, string $rawBody, string $secret, int $tolerance): int
    {
        $parts = [];
        foreach (explode(',', $header) as $item) {
            [$key, $value] = array_pad(explode('=', trim($item), 2), 2, '');
            $parts[$key] = $value;
        }
        if (!ctype_digit((string) ($parts['t'] ?? '')) || empty($parts['v1']) || $secret === '') {
            throw new WebhookSignatureException('Missing or malformed Stripe signature.');
        }
        $timestamp = (int) $parts['t'];
        if (abs(time() - $timestamp) > $tolerance) {
            throw new WebhookSignatureException('Stripe signature timestamp is outside the allowed tolerance.');
        }
        $expected = hash_hmac('sha256', $timestamp . '.' . $rawBody, $secret);
        $valid = false;
        foreach (explode(' ', $parts['v1']) as $signature) {
            $valid = $valid || hash_equals($expected, $signature);
        }
        if (!$valid) {
            throw new WebhookSignatureException('Stripe signature mismatch.');
        }
        return $timestamp;
    }

    private function requireConfigured(): void
    {
        if (!$this->isConfigured()) {
            throw new ApiException('International payments are not configured. Add valid Stripe test or live keys in backend/.env.', 503);
        }
    }

    private function minorUnits(string $amount, string $currency): int
    {
        if (!preg_match('/^\d+(?:\.\d{1,2})?$/', $amount)) {
            throw new ApiException('Invalid donation amount.', 422, ['amount' => 'Enter a valid donation amount.']);
        }
        $zeroDecimal = in_array($currency, self::ZERO_DECIMAL, true);
        if ($zeroDecimal && str_contains($amount, '.')) {
            throw new ApiException('This currency accepts whole numbers only.', 422, ['amount' => 'Enter a whole-number amount.']);
        }
        $normalized = $zeroDecimal ? $amount : number_format((float) $amount, 2, '.', '');
        return (int) round((float) $normalized * ($zeroDecimal ? 1 : 100));
    }

    private function decimalAmount(int $amount, string $currency): string
    {
        $divisor = in_array(strtoupper($currency), self::ZERO_DECIMAL, true) ? 1 : 100;
        return number_format($amount / $divisor, $divisor === 1 ? 0 : 2, '.', '');
    }

    private function refundStatus(array $object): string
    {
        $refunded = (int) ($object['amount_refunded'] ?? 0);
        $original = (int) ($object['amount'] ?? 0);
        return $original > 0 && $refunded < $original ? 'partially_refunded' : 'refunded';
    }

    private function paymentMethod(array $object): string
    {
        if (!empty($object['payment_method_types'])) {
            return strtolower((string) $object['payment_method_types'][0]);
        }
        if (!empty($object['type'])) {
            return strtolower((string) $object['type']);
        }
        return 'card';
    }

    private function http(string $method, string $path, ?array $body, string $idempotencyKey): array
    {
        $ch = curl_init(self::API_BASE . $path);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST  => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 20,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_HTTPHEADER     => [
                'Authorization: Bearer ' . $this->cfg['stripe']['secret_key'],
                'Content-Type: application/x-www-form-urlencoded',
                'Accept: application/json',
                'Stripe-Version: 2025-03-31.basil',
                'Idempotency-Key: ' . substr(hash('sha256', $idempotencyKey), 0, 64),
            ],
            CURLOPT_POSTFIELDS     => $body !== null ? http_build_query($body) : null,
        ]);
        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        if ($response === false) {
            log_error('Stripe unreachable', ['error' => $error]);
            throw new ApiException('The payment provider could not be reached. Please try again.', 502);
        }
        $data = json_decode((string) $response, true);
        if ($status >= 400 || !is_array($data)) {
            log_error('Stripe request rejected', ['status' => $status, 'type' => $data['error']['type'] ?? 'unknown']);
            throw new ApiException('The payment provider could not process this request. Please try again.', 502);
        }
        return $data;
    }
}
