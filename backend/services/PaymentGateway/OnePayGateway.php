<?php
declare(strict_types=1);

/**
 * OnePay (Sri Lanka) hosted-payment adapter.
 *
 * IMPORTANT: OnePay issues its API endpoint, field names and hash formula to approved
 * merchants. Everything provider-specific is isolated in this class and configured via
 * backend/.env (ONEPAY_*). Before going live, confirm each request/response field and the
 * signature formula below against the merchant documentation you receive from OnePay,
 * then test end-to-end in OnePay's sandbox.
 *
 * In PAYMENT_MODE=sandbox this adapter delegates to the built-in sandbox provider so the
 * full donation → checkout → signed webhook → receipt flow can be exercised locally.
 */
final class OnePayGateway extends ApprovedGateway
{
    public function name(): string
    {
        return 'onepay';
    }

    public function isConfigured(): bool
    {
        if ($this->mode() === 'sandbox') {
            return true;
        }
        $c = $this->cfg['onepay'];
        return $c['app_id'] !== '' && $c['app_token'] !== '' && $c['hash_salt'] !== '' && $c['api_url'] !== '';
    }

    public function supportedCurrencies(): array
    {
        return array_values(array_unique(array_map('strtoupper', $this->cfg['onepay']['currencies'])));
    }

    public function supportedMethods(): array
    {
        return ['Visa', 'Mastercard', 'American Express'];
    }

    public function supportsRecurring(): bool
    {
        return false; // enable once recurring billing is confirmed on the merchant account
    }

    public function createCheckoutSession(array $donation, array $donor, array $urls): array
    {
        if ($this->mode() === 'sandbox') {
            return parent::createCheckoutSession($donation, $donor, $urls);
        }
        $c = $this->onepay();
        $amount = $donation['amount'];
        $currency = $donation['currency'];
        $payload = [
            'app_id'               => $c['app_id'],
            'reference'            => $donation['reference'],
            'amount'               => (float) $amount,
            'currency'             => $currency,
            'customer_first_name'  => $donor['first_name'],
            'customer_last_name'   => $donor['last_name'],
            'customer_email'       => $donor['email'],
            'customer_phone_number'=> $donor['phone'] ?: '',
            'transaction_redirect_url' => $urls['success_url'],
            'additionalData'       => $donation['reference'],
            // Confirm the exact hash composition with OnePay's documentation.
            'hash'                 => hash('sha256', $c['app_id'] . $currency . $amount . $c['hash_salt']),
        ];
        $res = $this->request($c['api_url'], $payload, $c['app_token']);
        $url = $res['data']['gateway']['redirect_url'] ?? $res['redirect_url'] ?? null;
        $id = $res['data']['ipg_transaction_id'] ?? $res['transaction_id'] ?? null;
        if (!$url || !$id) {
            log_error('OnePay session error', ['response' => $res]);
            throw new ApiException('The payment provider did not return a checkout link.', 502);
        }
        return ['session_id' => (string) $id, 'checkout_url' => (string) $url, 'raw' => $res];
    }

    public function parseWebhook(string $rawBody, array $headers): array
    {
        if ($this->mode() === 'sandbox') {
            return parent::parseWebhook($rawBody, $headers);
        }
        $c = $this->onepay();
        $data = json_decode($rawBody, true);
        if (!is_array($data)) {
            throw new ApiException('Malformed webhook payload.', 400);
        }
        // OnePay callbacks are verified with an HMAC/hash using your hash salt.
        // Confirm the header name and signed fields with OnePay before go-live.
        $signature = $headers['x-onepay-signature'] ?? ($data['hash'] ?? '');
        $expected = hash_hmac('sha256', $rawBody, $c['hash_salt']);
        if ($signature === '' || !hash_equals($expected, (string) $signature)) {
            throw new WebhookSignatureException('OnePay signature mismatch.');
        }
        $statusCode = (string) ($data['status'] ?? $data['status_message'] ?? '');
        $status = match (strtolower($statusCode)) {
            '1', 'success', 'successful', 'completed' => 'successful',
            '0', 'failed', 'declined'                 => 'failed',
            'cancelled', 'canceled'                   => 'cancelled',
            default                                   => 'pending',
        };
        $txn = (string) ($data['transaction_id'] ?? '');
        return [
            'event_id'        => 'onepay_' . $txn . '_' . $status,
            'event_type'      => 'onepay.callback',
            'reference'       => (string) ($data['additional_data'] ?? $data['reference'] ?? ''),
            'session_id'      => $txn,
            'status'          => $status,
            'transaction_id'  => $txn,
            'amount'          => isset($data['amount']) ? number_format((float) $data['amount'], 2, '.', '') : null,
            'currency'        => isset($data['currency']) ? strtoupper((string) $data['currency']) : null,
            'refunded_amount' => null,
            'payment_method'  => 'card',
            'card_brand'      => $data['card_type'] ?? null,
            'card_last4'      => null,
            'failure_reason'  => $status === 'failed' ? ($data['status_message'] ?? 'Declined') : null,
            'raw'             => $data,
        ];
    }

    public function retrievePayment(string $sessionId): ?array
    {
        if ($this->mode() === 'sandbox') {
            return parent::retrievePayment($sessionId);
        }
        // Use OnePay's transaction-status endpoint here once documented for the merchant account.
        return null;
    }

    public function refund(array $donation, string $amount, string $reason): array
    {
        if ($this->mode() === 'sandbox') {
            return parent::refund($donation, $amount, $reason);
        }
        // OnePay refunds are processed from the merchant portal; record them in the admin panel.
        return ['status' => 'manual', 'refund_id' => null, 'raw' => ['note' => 'Process the refund in the OnePay merchant portal.']];
    }

    private function onepay(): array
    {
        $c = $this->cfg['onepay'];
        if (!$c['app_id'] || !$c['app_token'] || !$c['hash_salt'] || !$c['api_url']) {
            throw new ApiException('OnePay is not configured. Set ONEPAY_APP_ID, ONEPAY_APP_TOKEN, ONEPAY_HASH_SALT and ONEPAY_API_URL.', 503);
        }
        return $c;
    }

    private function request(string $url, array $payload, string $token): array
    {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 20,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json', 'Authorization: ' . $token],
            CURLOPT_POSTFIELDS     => json_encode($payload),
        ]);
        $resp = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        $data = json_decode((string) $resp, true);
        if ($resp === false || $code >= 400 || !is_array($data)) {
            log_error('OnePay request failed', ['status' => $code, 'body' => mb_substr((string) $resp, 0, 1000)]);
            throw new ApiException('The payment provider could not process the request.', 502);
        }
        return $data;
    }
}
