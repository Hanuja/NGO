<?php
declare(strict_types=1);

class WebhookSignatureException extends RuntimeException
{
}

/**
 * Contract every payment provider adapter implements.
 *
 * Normalised payment result (returned by parseWebhook / retrievePayment):
 * [
 *   'event_id'        => string,   // provider event id (idempotency key)
 *   'event_type'      => string,
 *   'reference'       => string,   // our donation reference
 *   'session_id'      => ?string,
 *   'status'          => 'successful'|'failed'|'cancelled'|'refunded'|'partially_refunded'|'pending',
 *   'transaction_id'  => ?string,
 *   'amount'          => ?string,  // decimal string in the transaction currency
 *   'currency'        => ?string,
 *   'refunded_amount' => ?string,
 *   'payment_method'  => ?string,
 *   'card_brand'      => ?string,
 *   'card_last4'      => ?string,
 *   'failure_reason'  => ?string,
 *   'raw'             => array,
 * ]
 */
interface PaymentGatewayInterface
{
    public function name(): string;

    public function mode(): string;

    public function isConfigured(): bool;

    /** ISO 4217 codes the merchant account can accept. */
    public function supportedCurrencies(): array;

    /** Display list of accepted payment methods. */
    public function supportedMethods(): array;

    public function supportsRecurring(): bool;

    /**
     * Create a provider-hosted checkout or PaymentIntent session server-side.
     * @return array{session_id:string, checkout_url:?string, client_secret?:string, payment_intent_id?:?string, raw:array}
     */
    public function createCheckoutSession(array $donation, array $donor, array $urls): array;

    /**
     * Verify the webhook signature and return the normalised event.
     * @throws WebhookSignatureException when the signature is missing or invalid
     */
    public function parseWebhook(string $rawBody, array $headers): array;

    /** Query the provider server-to-server for the current state of a session. */
    public function retrievePayment(string $sessionId): ?array;

    /**
     * Ask the provider to refund (part of) a payment.
     * @return array{status:string, refund_id:?string, raw:array}
     */
    public function refund(array $donation, string $amount, string $reason): array;
}
