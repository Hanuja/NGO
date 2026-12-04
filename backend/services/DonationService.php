<?php
declare(strict_types=1);

/**
 * Donation lifecycle. A donation only becomes "successful" when the payment provider
 * confirms it server-side (signed webhook or server-to-server verification) — never
 * because the browser was redirected to a success page.
 */
final class DonationService
{
    public const VERIFIED = ['successful', 'partially_refunded'];

    /** Allowed state transitions: current => [allowed next states]. */
    private const TRANSITIONS = [
        'pending'            => ['processing', 'successful', 'failed', 'cancelled'],
        'processing'         => ['successful', 'failed', 'cancelled'],
        'failed'             => ['successful', 'processing'],
        'cancelled'          => ['successful', 'processing'],
        'successful'         => ['refunded', 'partially_refunded'],
        'partially_refunded' => ['refunded', 'partially_refunded'],
        'refunded'           => [],
    ];

    // ------------------------------------------------------------------ create

    public static function create(array $input): array
    {
        if (!isset($input['address_line1']) && isset($input['address'])) {
            $input['address_line1'] = $input['address'];
        }
        foreach (['first_name', 'last_name', 'email', 'phone', 'address_line1', 'city', 'state_province', 'organization_name', 'organization_registration_number'] as $field) {
            if (isset($input[$field]) && is_string($input[$field])) {
                $input[$field] = trim($input[$field]);
            }
        }
        $settings = Settings::get('donation_settings', []);

        $d = Validator::validate($input, [
            'first_name'                    => 'required|string|max:100',
            'last_name'                     => 'required|string|max:100',
            'email'                         => 'required|email|max:190',
            'phone'                         => 'required|phone|max:40',
            'country'                       => 'required|country',
            'address_line1'                 => 'required|string|max:200',
            'address_line2'                 => 'nullable|string|max:200',
            'city'                          => 'required|string|max:100',
            'state_province'                => 'nullable|string|max:120',
            'postal_code'                   => 'nullable|string|max:20',
            'donor_type'                    => 'required|in:individual,organization',
            'organization_name'             => 'nullable|string|max:200',
            'organization_registration_number' => 'nullable|string|max:100',
            'is_anonymous'                  => 'nullable|boolean',
            'amount'                        => 'required|money',
            'currency'                      => 'required|currency',
            'frequency'                     => 'required|in:one_time,monthly',
            'payment_method'                => 'required|in:physical_bank_transfer,online_payment',
            'campaign_id'                   => 'nullable|integer',
            'category'                      => 'nullable|slug|max:140',
            'message'                       => 'nullable|html|max:1000',
            'accept_terms'                  => 'required|boolean',
        ]);

        $errors = [];
        if ($d['accept_terms'] !== true) {
            $errors['accept_terms'] = 'You must accept the terms and privacy policy.';
        }
        if (!CountryMetadata::isCountry($d['country'])) {
            $errors['country'] = 'Select a valid country.';
        }
        if ($d['donor_type'] === 'organization' && trim((string) $d['organization_name']) === '') {
            $errors['organization_name'] = 'Organization name is required for organization donations.';
        }
        if ($d['donor_type'] === 'organization' && trim((string) $d['organization_registration_number']) === '') {
            $errors['organization_registration_number'] = 'Organization registration number is required.';
        }
        if ($d['donor_type'] === 'organization' && trim((string) $d['state_province']) === '') {
            $errors['state_province'] = 'State / Province is required for organization donations.';
        }
        if ($d['donor_type'] === 'individual') {
            $d['organization_name'] = null;
            $d['organization_registration_number'] = null;
        }
        if ($d['currency'] === 'JPY' && !preg_match('/^\d+(\.0{1,2})?$/', $d['amount'])) {
            $errors['amount'] = 'JPY amounts must be whole numbers.';
        }
        $min = (string) ($settings['min_amount'] ?? 1);
        $max = (string) ($settings['max_amount'] ?? 100000);
        if (bccomp_safe($d['amount'], $min) < 0) {
            $errors['amount'] = "The minimum donation is {$min}.";
        } elseif (bccomp_safe($d['amount'], $max) > 0) {
            $errors['amount'] = "For donations above {$max} please contact us directly.";
        }
        if ($errors) {
            throw new ApiException('Please correct the highlighted fields.', 422, $errors);
        }

        if ($d['payment_method'] !== 'physical_bank_transfer') {
            throw new ApiException('Online card payments are temporarily unavailable. Please use bank transfer and upload your receipt.', 503);
        }
        $paymentCategory = strtoupper($d['country']) === 'LK' ? 'local' : 'international';
        $gatewayName = 'bank_transfer';
        $gatewayMode = 'live';
        $paymentMethodType = 'bank_transfer';

        $campaign = null;
        $categoryId = null;
        $settlementCurrency = $d['currency']; // Default to donor's currency
        $convertedAmount = $d['amount'];
        $campaignExchangeRate = null;

        if (!empty($d['campaign_id'])) {
            $campaign = DB::first(
                "SELECT id, category_id, title, currency FROM campaigns
                 WHERE id = :id AND status = 'active' AND deleted_at IS NULL
                   AND (end_date IS NULL OR end_date >= CURRENT_DATE)",
                ['id' => $d['campaign_id']]
            );
            if (!$campaign) {
                $errors['campaign_id'] = 'This campaign is not accepting donations.';
            } else {
                $categoryId = $campaign['category_id'];
                // If campaign has a specific currency, convert donor's currency to campaign currency
                if ($campaign['currency'] !== $d['currency']) {
                    $settlementCurrency = $campaign['currency'];
                    // Fetch exchange rate
                    $rateData = self::getExchangeRate($d['currency'], $settlementCurrency);
                    if ($rateData) {
                        $campaignExchangeRate = number_format((float) $rateData['rate'], 8, '.', '');
                        $convertedAmount = money_mul($d['amount'], $campaignExchangeRate);
                    } else {
                        $errors['currency'] = "Unable to convert {$d['currency']} to {$settlementCurrency}. Please try again later.";
                    }
                }
            }
        }
        if (!$campaign && !empty($d['category'])) {
            $categoryId = DB::value('SELECT id FROM campaign_categories WHERE slug = :s AND is_active = TRUE', ['s' => $d['category']]);
            if (!$categoryId) {
                $errors['category'] = 'Please choose a valid cause.';
            }
        }
        if (!$campaign && !$categoryId) {
            $categoryId = DB::value("SELECT id FROM campaign_categories WHERE slug = 'general-fund'");
        }
        if ($errors) {
            throw new ApiException('Please correct the highlighted fields.', 422, $errors);
        }

        $rate = Settings::rateFor($d['currency']);
        $amountBase = $rate !== null ? money_mul($d['amount'], $rate) : null;

        return DB::transaction(function () use ($d, $campaign, $categoryId, $rate, $amountBase, $gatewayName, $gatewayMode, $paymentCategory, $paymentMethodType, $settlementCurrency, $convertedAmount, $campaignExchangeRate) {
            $donor = DB::first(
                'INSERT INTO donors (first_name, last_name, email, phone, country, donor_type, organization_name,
                                     address_line1, address_line2, city, state_province, postal_code, organization_registration_number)
                 VALUES (:fn, :ln, :em, :ph, :co, :dt, :org, :a1, :a2, :city, :state, :postal, :reg)
                 ON CONFLICT ((LOWER(email))) DO UPDATE SET updated_at = NOW()
                 RETURNING *',
                [
                    'fn' => $d['first_name'], 'ln' => $d['last_name'], 'em' => $d['email'], 'ph' => $d['phone'],
                    'co' => $d['country'], 'dt' => $d['donor_type'], 'org' => $d['organization_name'],
                    'a1' => $d['address_line1'], 'a2' => $d['address_line2'], 'city' => $d['city'],
                    'state' => $d['state_province'], 'postal' => $d['postal_code'], 'reg' => $d['organization_registration_number'],
                ]
            );

            // The form is unauthenticated: once a donor has a verified gift, a new (unpaid)
            // submission with the same email must not rewrite their record.
            DB::run(
                'UPDATE donors SET first_name = :fn, last_name = :ln, phone = :ph, country = :co,
                        donor_type = :dt, organization_name = :org, address_line1 = :a1, address_line2 = :a2,
                        city = :city, state_province = :state, postal_code = :postal,
                        organization_registration_number = :reg
                 WHERE id = :id AND NOT EXISTS (SELECT 1 FROM donations WHERE donor_id = :did AND paid_at IS NOT NULL)',
                [
                    'fn' => $d['first_name'], 'ln' => $d['last_name'], 'ph' => $d['phone'], 'co' => $d['country'],
                    'dt' => $d['donor_type'], 'org' => $d['organization_name'], 'a1' => $d['address_line1'],
                    'a2' => $d['address_line2'], 'city' => $d['city'], 'state' => $d['state_province'],
                    'postal' => $d['postal_code'], 'reg' => $d['organization_registration_number'],
                    'id' => (int) $donor['id'], 'did' => (int) $donor['id'],
                ]
            );

            do {
                $reference = 'CP-' . gmdate('ymd') . '-' . random_code(10);
            } while (DB::value('SELECT 1 FROM donations WHERE reference = :r', ['r' => $reference]));

            $snapshot = [
                'first_name' => $d['first_name'], 'last_name' => $d['last_name'],
                'email' => $d['email'], 'phone' => $d['phone'], 'country' => $d['country'],
                'address' => $d['address_line1'], 'address_line1' => $d['address_line1'],
                'address_line2' => $d['address_line2'], 'city' => $d['city'],
                'state_province' => $d['state_province'], 'postal_code' => $d['postal_code'],
                'organization_name' => $d['organization_name'],
                'organization_registration_number' => $d['organization_registration_number'],
            ];
            $donation = DB::insert('donations', [
                'reference'                       => $reference,
                'donor_id'                        => (int) $donor['id'],
                'user_id'                         => null,
                'campaign_id'                     => $campaign ? (int) $campaign['id'] : null,
                'category_id'                     => $categoryId ? (int) $categoryId : null,
                'amount'                          => $d['amount'],
                'currency'                        => $d['currency'],
                'original_currency'               => $d['currency'],
                'original_amount'                 => $d['amount'],
                'exchange_rate'                   => $rate,
                'campaign_exchange_rate'          => $campaignExchangeRate,
                'converted_amount'                => $convertedAmount,
                'settlement_currency'             => $settlementCurrency,
                'conversion_timestamp'            => $campaignExchangeRate ? gmdate('Y-m-d H:i:sP') : null,
                'base_currency'                   => config('base_currency'),
                'amount_base'                     => $amountBase,
                'frequency'                       => $d['frequency'],
                'donor_type'                      => $d['donor_type'],
                'donor_first_name'                => $d['first_name'],
                'donor_last_name'                 => $d['last_name'],
                'donor_email'                     => $d['email'],
                'donor_phone'                     => $d['phone'],
                'donor_country'                   => $d['country'],
                'donor_city'                      => $d['city'],
                'donor_address_line1'             => $d['address_line1'],
                'donor_address_line2'             => $d['address_line2'],
                'donor_state_province'            => $d['state_province'],
                'donor_postal_code'               => $d['postal_code'],
                'organization_name'               => $d['organization_name'],
                'organization_registration_number' => $d['organization_registration_number'],
                'is_anonymous'                    => (bool) $d['is_anonymous'],
                'message'                         => $d['message'],
                'status'                          => 'pending',
                'gateway'                         => $gatewayName,
                'gateway_mode'                    => $gatewayMode,
                'payment_category'                => $paymentCategory,
                'payment_method_type'             => $paymentMethodType,
                'fee_amount'                      => '0.00',
                'ip_address'                      => Request::ip(),
                'user_agent'                      => Request::userAgent(),
                'metadata'                        => json_encode(['donor_snapshot' => $snapshot], JSON_UNESCAPED_UNICODE),
            ]);
            return ['donation' => $donation, 'donor' => $donor];
        });
    }

    // ------------------------------------------------------------------ exchange rate

    private static function getExchangeRate(string $from, string $to): ?array
    {
        // Check cache first
        $cached = DB::first(
            "SELECT rate FROM exchange_rates WHERE base_currency = :from AND target_currency = :to AND expires_at > NOW()",
            ['from' => $from, 'to' => $to]
        );
        
        if ($cached) {
            return ['rate' => (float) $cached['rate']];
        }

        // Fetch from external API
        $apiUrl = "https://api.exchangerate-api.com/v4/latest/{$from}";
        $context = stream_context_create([
            'http' => [
                'timeout' => 10,
                'user_agent' => 'MY-PEOPLE-NGO/1.0',
            ],
        ]);

        $response = @file_get_contents($apiUrl, false, $context);
        if ($response === false) {
            return null;
        }

        $data = json_decode($response, true);
        if (!isset($data['rates'][$to])) {
            return null;
        }

        $rate = (float) $data['rates'][$to];
        $expiresAt = date('Y-m-d H:i:s', strtotime('+1 hour'));
        
        // Cache the rate
        DB::run(
            "INSERT INTO exchange_rates (base_currency, target_currency, rate, source, expires_at) 
             VALUES (?, ?, ?, ?, ?) 
             ON CONFLICT (base_currency, target_currency) 
             DO UPDATE SET rate = EXCLUDED.rate, fetched_at = NOW(), expires_at = EXCLUDED.expires_at",
            [$from, $to, $rate, 'exchangerate-api.com', $expiresAt]
        );

        return ['rate' => $rate];
    }

    // ------------------------------------------------------------------ checkout session

    public static function createSession(string $reference): array
    {
        throw new ApiException('Online card payments are temporarily unavailable. Please use bank transfer and upload your receipt.', 503);
    }

    /** Return, cancel and server-notification URLs for a donation. */
    public static function urls(string $reference, string $gatewayName): array
    {
        $ref = rawurlencode($reference);
        $notify = config('api_url') . '/payments/webhook?gateway=' . rawurlencode($gatewayName);
        if ($gatewayName === 'payhere') {
            $notify = (string) (config('payment.payhere.notify_url') ?: config('api_url') . '/payments/payhere-notify');
        }
        return [
            'success_url' => config('frontend_url') . '/donation-success?reference=' . $ref,
            'cancel_url'  => config('frontend_url') . '/donation-failed?reference=' . $ref,
            'notify_url'  => $notify,
        ];
    }

    // ------------------------------------------------------------------ webhook

    /** @return array{result:string, reference:?string, status:?string} */
    public static function handleWebhook(string $raw, array $headers, ?string $gatewayName = null): array
    {
        $gateway = PaymentGatewayFactory::make($gatewayName);

        try {
            $event = $gateway->parseWebhook($raw, $headers);
        } catch (WebhookSignatureException $e) {
            $decoded = json_decode($raw, true);
            DB::run(
                'INSERT INTO payment_webhooks (gateway, event_id, event_type, payload, signature, signature_valid, processed, error)
                 VALUES (:g, :e, :t, CAST(:p AS JSONB), :s, FALSE, FALSE, :err) ON CONFLICT (gateway, event_id) DO NOTHING',
                [
                    'g' => $gateway->name(), 'e' => 'invalid_' . hash('sha256', $raw), 't' => is_array($decoded) ? (string) ($decoded['type'] ?? '') : null,
                    'p' => json_encode(is_array($decoded) ? $decoded : ['raw' => mb_substr($raw, 0, 2000)]),
                    's' => mb_substr((string) ($headers[ApprovedGateway::SIGNATURE_HEADER] ?? $headers['x-onepay-signature'] ?? $headers['stripe-signature'] ?? ''), 0, 500),
                    'err' => $e->getMessage(),
                ]
            );
            log_error('Rejected webhook: ' . $e->getMessage());
            throw new ApiException('Invalid webhook signature.', 400);
        }

        $row = DB::first(
            'INSERT INTO payment_webhooks (gateway, event_id, event_type, donation_reference, payload, signature, signature_valid)
             VALUES (:g, :e, :t, :r, CAST(:p AS JSONB), :s, TRUE)
             ON CONFLICT (gateway, event_id) DO NOTHING RETURNING id',
            [
                'g' => $gateway->name(), 'e' => $event['event_id'], 't' => $event['event_type'],
                'r' => mb_substr($event['reference'], 0, 40) ?: null, 'p' => json_encode($event['raw'], JSON_UNESCAPED_UNICODE),
                's' => mb_substr((string) ($headers[ApprovedGateway::SIGNATURE_HEADER] ?? $headers['x-onepay-signature'] ?? $headers['stripe-signature'] ?? ''), 0, 500),
            ]
        );
        if (!$row) {
            $existing = DB::first('SELECT id, processed FROM payment_webhooks WHERE gateway = :g AND event_id = :e', ['g' => $gateway->name(), 'e' => $event['event_id']]);
            if ($existing && $existing['processed']) {
                return ['result' => 'duplicate', 'reference' => $event['reference'], 'status' => null];
            }
            $row = $existing; // previous attempt failed: process again
        }
        $webhookId = (int) $row['id'];

        try {
            $outcome = DB::transaction(function () use ($event, $gateway, $webhookId) {
                $donation = $event['reference'] !== '' ? self::byReference($event['reference'], true) : null;
                if (!$donation && $event['session_id']) {
                    $donation = DB::first('SELECT * FROM donations WHERE gateway = :g AND gateway_session_id = :s FOR UPDATE', ['g' => $gateway->name(), 's' => $event['session_id']]);
                }
                if (!$donation) {
                    DB::run("UPDATE payment_webhooks SET processed = TRUE, processed_at = NOW(), error = 'Donation not found' WHERE id = :id", ['id' => $webhookId]);
                    return ['result' => 'ignored', 'donation' => null, 'became_successful' => false];
                }
                $applied = self::applyResult($donation, $event, 'webhook');
                DB::run('UPDATE payment_webhooks SET processed = TRUE, processed_at = NOW(), error = NULL, donation_reference = :r WHERE id = :id', ['id' => $webhookId, 'r' => $donation['reference']]);
                return ['result' => $applied['changed'] ? 'processed' : 'no_change'] + $applied;
            });
        } catch (Throwable $e) {
            DB::run('UPDATE payment_webhooks SET error = :err WHERE id = :id', ['id' => $webhookId, 'err' => mb_substr($e->getMessage(), 0, 1000)]);
            throw $e;
        }

        if ($outcome['became_successful']) {
            self::afterSuccess((int) $outcome['donation']['id']);
        }
        return ['result' => $outcome['result'], 'reference' => $outcome['donation']['reference'] ?? null, 'status' => $outcome['donation']['status'] ?? null];
    }

    // ------------------------------------------------------------------ verification

    /** Re-check a pending payment with the provider (server-to-server) and return the public view. */
    public static function verify(string $reference): array
    {
        $donation = self::byReference($reference);
        if (!$donation) {
            throw new ApiException('Donation not found.', 404);
        }
        if (in_array($donation['status'], ['pending', 'processing'], true) && $donation['gateway_session_id']) {
            $gateway = PaymentGatewayFactory::make($donation['gateway']);
            $result = $gateway->retrievePayment((string) $donation['gateway_session_id']);
            if ($result && in_array($result['status'], ['successful', 'failed', 'cancelled'], true)) {
                $outcome = DB::transaction(function () use ($reference, $result) {
                    $locked = self::byReference($reference, true);
                    return self::applyResult($locked, $result, 'verification');
                });
                if ($outcome['became_successful']) {
                    self::afterSuccess((int) $outcome['donation']['id']);
                }
            }
        }
        return self::publicView(self::full((int) $donation['id']));
    }

    // ------------------------------------------------------------------ refunds (admin)

    public static function refund(int $id, string $amount, string $reason, array $admin): array
    {
        // The row stays locked while the provider is called, so two simultaneous refunds
        // can never both pass the balance check.
        return DB::transaction(function () use ($id, $amount, $reason, $admin) {
            $donation = DB::first('SELECT * FROM donations WHERE id = :id FOR UPDATE', ['id' => $id]);
            if (!$donation) {
                throw new ApiException('Donation not found.', 404);
            }
            if (!in_array($donation['status'], self::VERIFIED, true)) {
                throw new ApiException('Only verified donations can be refunded.', 409);
            }
            if ($donation['gateway'] === 'bank_transfer') {
                throw new ApiException('Bank transfer donations require a manual refund outside the payment system.', 409);
            }
            $remaining = (string) DB::value('SELECT (CAST(:a AS NUMERIC) - CAST(:r AS NUMERIC))::NUMERIC(14,2)::text', ['a' => $donation['amount'], 'r' => $donation['refunded_amount']]);
            if (bccomp_safe($amount, '0') <= 0 || bccomp_safe($amount, $remaining) > 0) {
                throw new ApiException('Please correct the highlighted fields.', 422, ['amount' => "Refund amount must be between 0.01 and {$remaining}."]);
            }
            $res = PaymentGatewayFactory::make($donation['gateway'])->refund($donation, $amount, $reason);
            if (!in_array($res['status'], ['succeeded', 'manual', 'pending'], true)) {
                throw new ApiException('The payment provider declined the refund.', 502);
            }
            $newRefunded = money_add((string) $donation['refunded_amount'], $amount);
            $status = bccomp_safe($newRefunded, (string) $donation['amount']) >= 0 ? 'refunded' : 'partially_refunded';
            $updated = DB::first(
                'UPDATE donations SET refunded_amount = :ra, status = :st, refunded_at = NOW() WHERE id = :id RETURNING *',
                ['ra' => $newRefunded, 'st' => $status, 'id' => $id]
            );
            self::ledger($id, $donation['gateway'], 'refund', $res['refund_id'], $amount, $donation['currency'], $res['status'], $res['raw'] + ['reason' => $reason], (int) $admin['id']);
            Audit::log('refund', 'donation', $id, ['status' => $donation['status'], 'refunded_amount' => $donation['refunded_amount']], ['status' => $status, 'refunded_amount' => $newRefunded, 'reason' => $reason]);
            if ($updated['frequency'] === 'monthly' && $status === 'refunded') {
                DB::run("UPDATE recurring_donations SET status = 'cancelled', cancelled_at = NOW() WHERE initial_donation_id = :id AND status = 'active'", ['id' => $id]);
            }
            return $updated;
        });
    }

    // ------------------------------------------------------------------ internals

    /**
     * Apply a provider-confirmed result to a locked donation row (must run inside a transaction).
     * @return array{donation:array, changed:bool, became_successful:bool}
     */
    public static function applyResult(array $donation, array $event, string $source): array
    {
        $current = $donation['status'];
        $next = $event['status'];
        $id = (int) $donation['id'];

        if ($next === 'pending' || $next === $current && $next !== 'partially_refunded') {
            return ['donation' => $donation, 'changed' => false, 'became_successful' => false];
        }
        if (!in_array($next, self::TRANSITIONS[$current] ?? [], true)) {
            self::ledger($id, $donation['gateway'], 'verification', $event['transaction_id'], $event['amount'], $event['currency'], 'ignored_transition', ['from' => $current, 'to' => $next, 'source' => $source]);
            return ['donation' => $donation, 'changed' => false, 'became_successful' => false];
        }

        // Anti-tampering: the confirmed amount and currency must match what we asked for.
        if ($next === 'successful') {
            $amountOk = $event['amount'] === null || bccomp_safe((string) $event['amount'], (string) $donation['amount']) === 0;
            $currencyOk = $event['currency'] === null || strtoupper($event['currency']) === $donation['currency'];
            if (!$amountOk || !$currencyOk) {
                $updated = DB::first(
                    "UPDATE donations SET status = 'failed', failure_reason = :fr WHERE id = :id RETURNING *",
                    ['id' => $id, 'fr' => 'Amount or currency mismatch reported by provider - flagged for review']
                );
                self::ledger($id, $donation['gateway'], 'failure', $event['transaction_id'], $event['amount'], $event['currency'], 'mismatch', $event['raw']);
                log_error('Payment amount mismatch', ['reference' => $donation['reference'], 'event' => $event['event_id']]);
                return ['donation' => $updated, 'changed' => true, 'became_successful' => false];
            }
        }

        $set = ['status' => $next];
        if ($next === 'successful') {
            // Organization donations require admin release after payment capture.
            if (($donation['donor_type'] ?? null) === 'organization') {
                $set['release_status'] = 'pending_admin_approval';
            }
            $paidAt = gmdate('Y-m-d H:i:sP');
            $set += [
                'paid_at'                => $paidAt,
                'verified_at'            => $paidAt,
                'gateway_transaction_id' => $event['transaction_id'],
                'payment_method'         => $event['payment_method'] ? mb_substr((string) $event['payment_method'], 0, 50) : 'card',
                'payment_method_type'    => !empty($event['payment_method_type']) ? mb_substr((string) $event['payment_method_type'], 0, 50) : ($donation['payment_method_type'] ?? null),
                'card_brand'             => $event['card_brand'] ? mb_substr((string) $event['card_brand'], 0, 30) : null,
                'card_last4'             => $event['card_last4'] ?: null,
                'failure_reason'         => null,
                'receipt_number'         => $donation['receipt_number'] ?: ReceiptService::receiptNumber($id, $paidAt),
            ];
        } elseif (in_array($next, ['failed', 'cancelled'], true)) {
            $set['failure_reason'] = $event['failure_reason'] ? mb_substr((string) $event['failure_reason'], 0, 500) : ($next === 'cancelled' ? 'Cancelled by donor' : 'Payment declined');
        } elseif (in_array($next, ['refunded', 'partially_refunded'], true)) {
            $set['refunded_amount'] = $event['refunded_amount'] ?? ($next === 'refunded' ? $donation['amount'] : $donation['refunded_amount']);
            if (bccomp_safe((string) $set['refunded_amount'], (string) $donation['amount']) > 0) {
                $set['refunded_amount'] = $donation['amount'];
            }
            $set['refunded_at'] = gmdate('Y-m-d H:i:sP');
        }

        $updated = DB::update('donations', $set, $id);
        $type = match ($next) {
            'successful' => 'payment',
            'failed', 'cancelled' => 'failure',
            default => 'refund',
        };
        self::ledger($id, $donation['gateway'], $type, $event['transaction_id'], $event['amount'], $event['currency'], $next, $event['raw'] + ['_source' => $source]);

        return ['donation' => $updated, 'changed' => true, 'became_successful' => $next === 'successful'];
    }

    // ------------------------------------------------- bank receipt verification (admin)

    /** Verify a bank credit from an administrator's bank-statement review. */
    public static function verifyBankReceipt(int $submissionId, string $bankReference, string $bankAmount, bool $bankStatementVerified, array $admin): array
    {
        $bankReference = trim($bankReference);
        $bankAmount = trim($bankAmount);
        if (!$bankStatementVerified) {
            throw new ApiException('Confirm the bank statement review before verifying this payment.', 422, ['bank_statement_verified' => 'Confirm the reference and credited amount against bank records.']);
        }
        if ($bankReference === '' || mb_strlen($bankReference) > 190) {
            throw new ApiException('A valid bank transaction reference is required.', 422, ['bank_transaction_reference' => 'Enter a reference of no more than 190 characters from the bank.']);
        }
        if (!preg_match('/^\d{1,12}(\.\d{1,4})?$/', $bankAmount) || bccomp_safe($bankAmount, '0') <= 0) {
            throw new ApiException('A valid credited amount is required.', 422, ['bank_transaction_amount' => 'Enter the amount shown in the bank records.']);
        }

        $result = DB::transaction(function () use ($submissionId, $bankReference, $bankAmount, $admin) {
            $submission = DB::first(
                'SELECT rs.*, d.reference, d.id AS donation_id, d.status AS donation_status,
                        d.payment_method_type, d.donor_type, d.amount, d.currency, d.gateway
                 FROM receipt_submissions rs
                 JOIN donations d ON d.id = rs.donation_id
                 WHERE rs.id = :id
                 FOR UPDATE OF rs, d',
                ['id' => $submissionId]
            );
            if (!$submission) {
                throw new ApiException('Receipt submission not found.', 404);
            }
            if ($submission['payment_status'] !== 'pending_verification' || $submission['donation_status'] !== 'pending') {
                throw new ApiException('This receipt is no longer pending verification.', 409);
            }
            if ($submission['payment_method_type'] !== 'bank_transfer' || $submission['gateway'] !== 'bank_transfer') {
                throw new ApiException('Only bank-transfer donations can be verified here.', 409);
            }
            if (bccomp_safe($bankAmount, (string) $submission['amount']) !== 0) {
                throw new ApiException('The verified bank credit must exactly match the donation amount.', 422, [
                    'bank_transaction_amount' => 'The credited amount does not match the donation. Do not mark this payment verified.',
                ]);
            }

            $adminId = (int) $admin['id'];
            $verifiedAt = gmdate('Y-m-d H:i:sP');
            $donationId = (int) $submission['donation_id'];
            $receiptNumber = ReceiptService::receiptNumber($donationId, $verifiedAt);

            DB::run(
                "UPDATE receipt_submissions
                 SET payment_status = 'verified', verified_bank_reference = :ref,
                     bank_verified_by = :admin, bank_verified_at = NOW(),
                     reviewed_by = :admin, reviewed_at = NOW(), updated_at = NOW()
                 WHERE id = :id",
                ['ref' => $bankReference, 'admin' => $adminId, 'id' => $submissionId]
            );
            $donation = DB::first(
                "UPDATE donations
                 SET payment_status = 'paid', status = 'successful', paid_at = NOW(), verified_at = NOW(),
                     gateway_transaction_id = :ref, receipt_number = :receipt,
                     release_status = CASE WHEN donor_type = 'organization' THEN 'pending_admin_approval' ELSE 'not_required' END,
                     updated_at = NOW()
                 WHERE id = :id
                 RETURNING *",
                ['ref' => $bankReference, 'receipt' => $receiptNumber, 'id' => $donationId]
            );

            self::ledger($donationId, 'bank_transfer', 'payment', $bankReference, $bankAmount, (string) $submission['currency'], 'verified', ['source' => 'admin_bank_statement', 'statement_verified' => true], $adminId);
            Audit::log('bank_transfer.verified', 'receipt_submission', $submissionId, ['payment_status' => 'pending_verification'], [
                'payment_status' => 'verified',
                'bank_reference' => $bankReference,
                'bank_amount' => $bankAmount,
                'bank_statement_verified' => true,
                'donation_reference' => $submission['reference'],
            ], $adminId);

            return [
                'donation_id' => $donationId,
                'reference' => $donation['reference'],
                'status' => $donation['status'],
                'payment_status' => $donation['payment_status'],
                'paid_at' => $donation['paid_at'],
                'transaction_id' => $donation['gateway_transaction_id'],
            ];
        });

        try {
            ReceiptService::send((int) $result['donation_id']);
        } catch (Throwable $e) {
            log_error('Verified bank receipt email failed: ' . $e->getMessage());
        }
        unset($result['donation_id']);
        return $result;
    }

    /** Reject an unverified receipt without marking the bank transfer as paid. */
    public static function rejectBankReceipt(int $submissionId, string $reason, array $admin): array
    {
        $reason = trim($reason);
        if ($reason === '' || mb_strlen($reason) > 1000) {
            throw new ApiException('A rejection reason is required.', 422, ['reason' => 'Enter a reason up to 1000 characters.']);
        }

        $result = DB::transaction(function () use ($submissionId, $reason, $admin) {
            $submission = DB::first(
                'SELECT rs.*, d.id AS donation_id, d.reference, d.donor_email, d.organization_name
                 FROM receipt_submissions rs
                 JOIN donations d ON d.id = rs.donation_id
                 WHERE rs.id = :id
                 FOR UPDATE OF rs, d',
                ['id' => $submissionId]
            );
            if (!$submission) {
                throw new ApiException('Receipt submission not found.', 404);
            }
            if ($submission['payment_status'] !== 'pending_verification') {
                throw new ApiException('This receipt is no longer pending verification.', 409);
            }

            $adminId = (int) $admin['id'];
            DB::run(
                "UPDATE receipt_submissions
                 SET payment_status = 'rejected', reviewed_by = :admin, reviewed_at = NOW(),
                     rejection_reason = :reason, updated_at = NOW()
                 WHERE id = :id",
                ['admin' => $adminId, 'reason' => $reason, 'id' => $submissionId]
            );
            DB::run(
                "UPDATE donations SET payment_status = 'pending', updated_at = NOW() WHERE id = :id",
                ['id' => $submission['donation_id']]
            );
            Audit::log('bank_transfer.receipt_rejected', 'receipt_submission', $submissionId, ['payment_status' => 'pending_verification'], [
                'payment_status' => 'rejected',
                'reason' => $reason,
                'donation_reference' => $submission['reference'],
            ], $adminId);

            return $submission;
        });

        try {
            EmailService::send(
                (string) $result['donor_email'],
                '[MY PEOPLE] Bank transfer receipt needs attention',
                EmailService::layout('Receipt not verified', '<p>We could not verify the bank transfer receipt for donation ' . e($result['reference']) . '.</p><p>Reason: ' . e($reason) . '</p><p>Please contact our team if you have already transferred the funds.</p>')
            );
        } catch (Throwable $e) {
            log_error('Receipt rejection email failed: ' . $e->getMessage());
        }
        return ['submission_id' => $submissionId, 'payment_status' => 'rejected'];
    }

    // ------------------------------------------------- organization donation approval (admin)

    /** Organization donations awaiting approval or bank-refund confirmation. */
    public static function pendingReleases(int $page = 1, int $perPage = 20): array
    {
        $where = "d.donor_type = 'organization' AND d.gateway = 'bank_transfer'
                  AND d.payment_method_type = 'bank_transfer'
                  AND d.release_status IN ('pending_admin_approval', 'refund_processing')";
        $total = (int) DB::value("SELECT COUNT(*) FROM donations d WHERE {$where}");
        $offset = ($page - 1) * $perPage;
        $rows = DB::all(
            "SELECT d.*, CONCAT_WS(' ', d.donor_first_name, d.donor_last_name) AS donor_name,
                    c.title AS campaign_title, cc.name AS category_name,
                    rs.payment_status AS receipt_status, rs.receipt_file_name,
                    rs.verified_bank_reference, rs.bank_verified_at, av.name AS bank_verified_admin_name,
                    rs.refund_transfer_reference
             FROM donations d
             LEFT JOIN campaigns c ON c.id = d.campaign_id
             LEFT JOIN campaign_categories cc ON cc.id = d.category_id
             LEFT JOIN receipt_submissions rs ON rs.id = d.receipt_submission_id
             LEFT JOIN admins av ON av.id = rs.bank_verified_by
             WHERE {$where}
             ORDER BY COALESCE(d.approved_at, d.paid_at, d.created_at) DESC
             LIMIT :limit OFFSET :offset",
            ['limit' => $perPage, 'offset' => $offset]
        );
        return ['data' => $rows, 'pagination' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'pages' => (int) ceil($total / $perPage)]];
    }

    /** Approve the organization donation without claiming that the application released funds. */
    public static function approveRelease(int $id, array $admin): array
    {
        $result = DB::transaction(function () use ($id, $admin) {
            $d = DB::first(
                'SELECT d.*, rs.payment_status AS receipt_status, rs.bank_verified_at
                 FROM donations d
                 JOIN receipt_submissions rs ON rs.id = d.receipt_submission_id
                 WHERE d.id = :id FOR UPDATE OF d',
                ['id' => $id]
            );
            if (!$d) throw new ApiException('Donation not found.', 404);
            if ($d['donor_type'] !== 'organization') throw new ApiException('Only organization donations require release approval.', 409);
            if ($d['release_status'] !== 'pending_admin_approval') throw new ApiException('This payment is not pending admin approval.', 409);
            if ($d['status'] !== 'successful') throw new ApiException('Only bank-verified donations can be approved.', 409);
            if ($d['gateway'] !== 'bank_transfer' || $d['payment_method_type'] !== 'bank_transfer' || $d['receipt_status'] !== 'verified' || !$d['bank_verified_at']) {
                throw new ApiException('The actual bank credit must be verified before donation approval.', 409);
            }
            $updated = DB::first(
                "UPDATE donations SET release_status = 'approved', approved_by = :by, approved_at = NOW(), updated_at = NOW() WHERE id = :id RETURNING *",
                ['by' => (int) $admin['id'], 'id' => $id]
            );
            Audit::log('org_donation.approved', 'donation', $id, ['release_status' => 'pending_admin_approval'], ['release_status' => 'approved'], (int) $admin['id']);
            return ['donation' => $updated, 'email' => $d['donor_email'] ?? ''];
        });

        try {
            EmailService::send($result['email'], '[MY PEOPLE] Donation Approved',
                EmailService::layout('Donation Approved', '<p>Your organization donation has been approved. The bank transfer was verified against our bank records. No additional payout was initiated by this application.</p>'));
        } catch (Throwable $e) {
            log_error('Donation approval email failed: ' . $e->getMessage());
        }
        return $result['donation'];
    }

    /** Record that a manual bank refund has been initiated after beneficiary verification. */
    public static function rejectRelease(int $id, array $admin, ?string $reason, string $refundTransferReference, bool $beneficiaryVerified): array
    {
        $reason = trim((string) $reason);
        $refundTransferReference = trim($refundTransferReference);
        if ($reason === '') {
            throw new ApiException('A rejection reason is required.', 422, ['reason' => 'Enter a reason for rejecting this donation.']);
        }
        if (!$beneficiaryVerified) {
            throw new ApiException('Verify the donor bank account before initiating a refund.', 422, ['beneficiary_verified' => 'Confirm the recipient account belongs to the donor.']);
        }
        if ($refundTransferReference === '' || mb_strlen($refundTransferReference) > 200) {
            throw new ApiException('The bank refund transfer reference is required.', 422, ['refund_transfer_reference' => 'Enter the bank reference for the initiated transfer.']);
        }
        if (mb_strlen($reason) > 1000) {
            throw new ApiException('Rejection reason is too long.', 422, ['reason' => 'Use no more than 1000 characters.']);
        }

        $result = DB::transaction(function () use ($id, $admin, $reason, $refundTransferReference) {
            $d = DB::first(
                'SELECT d.*, rs.id AS submission_id, rs.payment_status AS receipt_status,
                        rs.bank_verified_at, rs.bank_verified_by
                 FROM donations d
                 JOIN receipt_submissions rs ON rs.id = d.receipt_submission_id
                 WHERE d.id = :id FOR UPDATE OF d, rs',
                ['id' => $id]
            );
            if (!$d) throw new ApiException('Donation not found.', 404);
            if ($d['donor_type'] !== 'organization') throw new ApiException('Only organization donations require release approval.', 409);
            if ($d['release_status'] !== 'pending_admin_approval') throw new ApiException('This payment is not pending admin approval.', 409);
            if ($d['status'] !== 'successful') throw new ApiException('Only bank-verified donations can be rejected.', 409);
            if ($d['gateway'] !== 'bank_transfer' || $d['receipt_status'] !== 'verified' || !$d['bank_verified_at']) {
                throw new ApiException('A verified bank credit is required before a refund can be initiated.', 409);
            }
            $adminId = (int) $admin['id'];
            DB::run(
                "UPDATE donations SET release_status = 'refund_processing', updated_at = NOW() WHERE id = :id",
                ['id' => $id]
            );
            DB::run(
                "UPDATE receipt_submissions
                 SET payment_status = 'refund_processing', refund_transfer_reference = :ref,
                     refund_beneficiary_verified = TRUE,
                     refund_initiated_by = :admin, refund_initiated_at = NOW(),
                     rejection_reason = :reason, updated_at = NOW()
                 WHERE id = :id",
                ['ref' => $refundTransferReference, 'admin' => $adminId, 'reason' => $reason, 'id' => $d['submission_id']]
            );
            Audit::log('org_donation.refund_processing', 'donation', $id, ['release_status' => 'pending_admin_approval'], [
                'release_status' => 'refund_processing',
                'refund_transfer_reference' => $refundTransferReference,
                'refund_beneficiary_verified' => true,
                'reason' => $reason,
            ], $adminId);
            return ['donor_email' => $d['donor_email'] ?? ''];
        });

        try {
            EmailService::send($result['donor_email'], '[MY PEOPLE] Donation rejected; refund processing',
                EmailService::layout('Refund Processing', '<p>Your organization donation was rejected. An administrator has recorded the outgoing bank transfer; the refund will be marked complete after confirmation against the bank statement.</p>'));
        } catch (Throwable $e) {
            log_error('Refund processing email failed: ' . $e->getMessage());
        }
        return ['id' => $id, 'release_status' => 'refund_processing'];
    }

    /** Confirm a manual refund only after checking the completed transfer against the bank statement. */
    public static function confirmManualRefund(int $id, string $confirmationReference, bool $statementVerified, array $admin): array
    {
        $confirmationReference = trim($confirmationReference);
        if (!$statementVerified) {
            throw new ApiException('Confirm the completed refund against the bank statement.', 422, ['statement_verified' => 'Confirm that the outgoing transfer has cleared.']);
        }
        if ($confirmationReference === '' || mb_strlen($confirmationReference) > 200) {
            throw new ApiException('A confirmed bank transaction reference is required.', 422, ['confirmation_reference' => 'Enter the reference shown on the bank statement.']);
        }
        $result = DB::transaction(function () use ($id, $confirmationReference, $admin) {
            $d = DB::first(
                'SELECT d.*, rs.id AS submission_id, rs.payment_status AS receipt_status,
                        rs.refund_transfer_reference, rs.refund_beneficiary_verified
                 FROM donations d
                 JOIN receipt_submissions rs ON rs.id = d.receipt_submission_id
                 WHERE d.id = :id FOR UPDATE OF d, rs',
                ['id' => $id]
            );
            if (!$d) throw new ApiException('Donation not found.', 404);
            if ($d['release_status'] !== 'refund_processing' || $d['receipt_status'] !== 'refund_processing' || !$d['refund_beneficiary_verified']) {
                throw new ApiException('This donation is not awaiting refund confirmation.', 409);
            }
            $adminId = (int) $admin['id'];
            DB::run(
                "UPDATE donations
                 SET release_status = 'refunded', payment_status = 'refunded', status = 'refunded',
                     refunded_amount = amount, refunded_at = NOW(), updated_at = NOW()
                 WHERE id = :id",
                ['id' => $id]
            );
            DB::run(
                "UPDATE receipt_submissions
                 SET payment_status = 'refunded', refund_confirmation_reference = :ref,
                     refund_confirmed_by = :admin, refund_confirmed_at = NOW(), updated_at = NOW()
                 WHERE id = :id",
                ['ref' => $confirmationReference, 'admin' => $adminId, 'id' => $d['submission_id']]
            );
            self::ledger($id, 'bank_transfer', 'refund', $confirmationReference, (string) $d['amount'], (string) $d['currency'], 'refunded', ['outgoing_transfer_reference' => $d['refund_transfer_reference'], 'statement_verified' => true], $adminId);
            Audit::log('org_donation.refund_confirmed', 'donation', $id, ['release_status' => 'refund_processing'], [
                'release_status' => 'refunded',
                'refund_confirmation_reference' => $confirmationReference,
                'statement_verified' => true,
            ], $adminId);
            return $d;
        });

        try {
            EmailService::send($result['donor_email'] ?? '', '[MY PEOPLE] Donation refunded',
                EmailService::layout('Refund Confirmed', '<p>Your donation refund has been confirmed against the bank statement.</p>'));
        } catch (Throwable $e) {
            log_error('Refund confirmation email failed: ' . $e->getMessage());
        }
        return ['id' => $id, 'release_status' => 'refunded'];
    }

    /** Post-commit side effects of a verified payment (never inside the payment transaction). */
    private static function afterSuccess(int $donationId): void
    {
        try {
            $d = DB::first('SELECT * FROM donations WHERE id = :id', ['id' => $donationId]);
            if ($d && $d['frequency'] === 'monthly') {
                DB::run(
                    "INSERT INTO recurring_donations (donor_id, initial_donation_id, campaign_id, amount, currency, gateway, gateway_subscription_id, status, next_charge_at)
                     VALUES (:donor, :did, :cid, :amt, :cur, :gw, :sub, 'active', CAST(:paid AS TIMESTAMPTZ) + INTERVAL '1 month')
                     ON CONFLICT (initial_donation_id) DO NOTHING",
                    ['donor' => $d['donor_id'], 'did' => $d['id'], 'cid' => $d['campaign_id'], 'amt' => $d['amount'], 'cur' => $d['currency'],
                     'gw' => $d['gateway'], 'sub' => $d['gateway_session_id'], 'paid' => $d['paid_at']]
                );
            }
            ReceiptService::send($donationId);
        } catch (Throwable $e) {
            log_error('Post-payment action failed', ['donation' => $donationId, 'error' => $e->getMessage()]);
        }
    }

    public static function ledger(int $donationId, string $gateway, string $type, ?string $ref, ?string $amount, ?string $currency, string $status, array $raw, ?int $adminId = null): void
    {
        DB::insert('payment_transactions', [
            'donation_id'       => $donationId,
            'gateway'           => $gateway,
            'type'              => $type,
            'gateway_reference' => $ref,
            'amount'            => $amount,
            'currency'          => $currency,
            'status'            => mb_substr($status, 0, 30),
            'raw_response'      => json_encode($raw, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'created_by'        => $adminId,
        ]);
    }

    public static function byReference(string $reference, bool $lock = false): ?array
    {
        if (!preg_match('/^CP-\d{6}-[A-Z0-9]{10}$/', $reference)) {
            return null;
        }
        return DB::first('SELECT * FROM donations WHERE reference = :r' . ($lock ? ' FOR UPDATE' : ''), ['r' => $reference]);
    }

    /** Donation joined with donor, campaign and category. */
    public static function full(int $id): ?array
    {
        $row = DB::first(
            'SELECT d.*,
                    COALESCE(d.donor_first_name, dn.first_name) AS first_name,
                    COALESCE(d.donor_last_name, dn.last_name) AS last_name,
                    COALESCE(d.donor_email, dn.email) AS email,
                    COALESCE(d.donor_phone, dn.phone) AS phone,
                    COALESCE(d.donor_country, dn.country) AS country,
                    COALESCE(d.donor_city, dn.city) AS city,
                    COALESCE(d.donor_address_line1, dn.address_line1) AS address_line1,
                    COALESCE(d.donor_address_line2, dn.address_line2) AS address_line2,
                    COALESCE(d.donor_state_province, dn.state_province) AS state_province,
                    COALESCE(d.donor_postal_code, dn.postal_code) AS postal_code,
                    COALESCE(d.organization_name, dn.organization_name) AS organization_name,
                    COALESCE(d.organization_registration_number, dn.organization_registration_number) AS organization_registration_number,
                    CASE WHEN COALESCE(d.donor_country, dn.country) = \'LK\' THEN \'Sri Lanka\' ELSE COALESCE(d.donor_country, dn.country) END AS country_name,
                    c.title AS campaign_title, c.slug AS campaign_slug, cc.name AS category_name, cc.slug AS category_slug
             FROM donations d
             JOIN donors dn ON dn.id = d.donor_id
             LEFT JOIN campaigns c ON c.id = d.campaign_id
             LEFT JOIN campaign_categories cc ON cc.id = d.category_id
             WHERE d.id = :id',
            ['id' => $id]
        );
        if (!$row) {
            return null;
        }
        $row = decode_json_fields($row, ['metadata']);
        // Use the details given with THIS donation, so receipts never change afterwards.
        return array_merge($row, $row['metadata']['donor_snapshot'] ?? []);
    }

    /** Safe subset shown to the donor on the success/failed pages. */
    public static function publicView(array $d): array
    {
        $email = (string) $d['email'];
        [$user, $domain] = array_pad(explode('@', $email, 2), 2, '');
        $verified = in_array($d['status'], self::VERIFIED, true);
        $receiptStatus = null;
        $receiptSubmittedAt = null;
        $reportedTransferReference = null;
        if (!empty($d['receipt_submission_id'])) {
            $receipt = DB::first(
                'SELECT payment_status, transaction_reference, created_at FROM receipt_submissions WHERE id = :id',
                ['id' => $d['receipt_submission_id']]
            );
            if ($receipt) {
                $receiptStatus = $receipt['payment_status'];
                $receiptSubmittedAt = $receipt['created_at'];
                $reportedTransferReference = $receipt['transaction_reference'];
            }
        }
        return [
            'reference'            => $d['reference'],
            'status'               => $d['status'],
            'payment_status'       => $d['payment_status'] ?? null,
            'amount'               => $d['amount'],
            'currency'             => $d['currency'],
            'fee_amount'           => $d['fee_amount'] ?? '0.00',
            'frequency'            => $d['frequency'],
            'campaign'             => $d['campaign_title'],
            'campaign_id'          => $d['campaign_id'] !== null ? (int) $d['campaign_id'] : null,
            'campaign_slug'        => $d['campaign_slug'],
            'cause'                => $d['category_name'],
            'cause_slug'           => $d['category_slug'],
            'donor_type'           => $d['donor_type'],
            'organization_name'    => $d['organization_name'] ?? null,
            'release_status'       => $d['donor_type'] === 'organization' ? $d['release_status'] : null,
            'receipt_status'       => $receiptStatus,
            'receipt_submitted_at' => $receiptSubmittedAt,
            'reported_transfer_reference' => $reportedTransferReference,
            'first_name'           => $d['first_name'],
            'last_name'            => $d['last_name'],
            'email_masked'         => mb_substr($user, 0, 2) . str_repeat('•', max(1, mb_strlen($user) - 2)) . '@' . $domain,
            'country'              => $d['country'],
            'payment_category'     => $d['payment_category'] ?? null,
            'payment_method'       => $d['payment_method'] ?? null,
            'payment_method_type'  => $d['payment_method_type'] ?? null,
            'gateway'              => $d['gateway'],
            'transaction_id'       => $verified ? $d['gateway_transaction_id'] : null,
            'paid_at'              => $d['paid_at'],
            'receipt_number'       => $d['receipt_number'],
            'receipt_available'    => $verified && $d['receipt_number'] !== null,
            'receipt_emailed'      => $d['receipt_sent_at'] !== null,
            'failure_reason'       => in_array($d['status'], ['failed', 'cancelled'], true) ? $d['failure_reason'] : null,
            'mode'                 => $d['gateway_mode'],
            'created_at'           => $d['created_at'],
        ];
    }
}
