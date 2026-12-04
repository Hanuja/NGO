<?php
declare(strict_types=1);

final class PaymentGatewayFactory
{
    private const ONLINE_PAYMENTS_ENABLED = false;
    private const ONLINE_PAYMENTS_MESSAGE = 'Online card payments are temporarily unavailable. Please use bank transfer and upload your receipt.';

    public static function make(?string $name = null): PaymentGatewayInterface
    {
        $name = strtolower($name ?? (string) config('payment.gateway'));
        return match ($name) {
            'payhere'           => new PayHereGateway(config('payment')),
            'onepay'            => new OnePayGateway(config('payment')),
            'approved_provider' => new ApprovedGateway(config('payment')),
            'stripe'            => new StripeGateway(config('payment')),
            default             => throw new ApiException("Unknown payment gateway '{$name}'. Set PAYMENT_GATEWAY in backend/.env.", 500),
        };
    }

    /** @return array{gateway:PaymentGatewayInterface, category:string} */
    public static function resolve(string $country, string $currency, string $frequency = 'one_time'): array
    {
        if (!self::ONLINE_PAYMENTS_ENABLED) {
            throw new ApiException(self::ONLINE_PAYMENTS_MESSAGE, 503);
        }

        $category = strtoupper($country) === 'LK' ? 'local' : 'international';
        $name = $category === 'local' ? (string) config('payment.local_gateway') : 'stripe';
        $gateway = self::make($name);
        $errors = [];

        if (!$gateway->isConfigured()) {
            $errors['payment'] = $category === 'local'
                ? 'Local donations are not configured yet. Please contact us or choose an international payment method from another country.'
                : 'International donations are not configured yet. Please contact us for assistance.';
        }
        if (!in_array(strtoupper($currency), self::routeCurrencies($category, $gateway), true)) {
            $errors['currency'] = $category === 'local'
                ? 'Local donations in Sri Lanka must be made in LKR.'
                : 'This currency is not enabled for international donations.';
        }
        if ($frequency === 'monthly' && !$gateway->supportsRecurring()) {
            $errors['frequency'] = 'Monthly donations are not available with this payment method.';
        }
        if ($errors) {
            throw new ApiException('Please correct the highlighted fields.', 422, $errors);
        }
        return ['gateway' => $gateway, 'category' => $category];
    }

    /** Public, non-secret configuration for the donation form. */
    public static function publicConfig(): array
    {
        $local = self::make((string) config('payment.local_gateway'));
        $international = self::make('stripe');
        $routes = [
            'local'         => self::route('local', $local),
            'international' => self::route('international', $international),
        ];
        $currencies = array_values(array_unique(array_merge($routes['local']['currencies'], $routes['international']['currencies'])));

        return [
            'gateway'             => 'bank_transfer',
            'mode'                => 'live',
            'currencies'          => $currencies,
            'payment_methods'     => $routes['local']['payment_methods'],
            'supports_recurring'  => $routes['local']['supports_recurring'],
            'base_currency'       => config('base_currency'),
            'zero_decimal'        => ['JPY', 'KRW', 'CLP', 'VND'],
            'required_fields'     => ['phone', 'address_line1', 'city'],
            'checkout_provider'   => 'Bank transfer',
            'suggested_country'   => CountryMetadata::suggestedCountry(),
            'routes'              => $routes,
        ];
    }

    private static function route(string $category, PaymentGatewayInterface $gateway): array
    {
        $available = self::ONLINE_PAYMENTS_ENABLED && $gateway->isConfigured() && self::routeCurrencies($category, $gateway) !== [];
        $route = [
            'available'        => $available,
            'gateway'          => 'bank_transfer',
            'gateway_label'    => 'Bank transfer',
            'currencies'       => $available ? self::routeCurrencies($category, $gateway) : [],
            'payment_methods'  => $available ? $gateway->supportedMethods() : [],
            'supports_recurring' => $available && $gateway->supportsRecurring(),
            'mode'             => 'live',
            'message'          => $available ? null : self::configurationMessage(),
        ];
        if ($category === 'international') {
            $route['publishable_key'] = $available ? (string) config('payment.stripe.publishable_key') : '';
        }
        return $route;
    }

    private static function routeCurrencies(string $category, PaymentGatewayInterface $gateway): array
    {
        if ($category === 'local') {
            return array_values(array_intersect($gateway->supportedCurrencies(), ['LKR']));
        }
        return array_values(array_diff($gateway->supportedCurrencies(), ['LKR']));
    }

    private static function configurationMessage(): string
    {
        return self::ONLINE_PAYMENTS_MESSAGE;
    }
}
