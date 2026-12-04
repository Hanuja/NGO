<?php
declare(strict_types=1);

/**
 * Dynamic payment routing service
 * Selects gateway based on country, currency, and donation frequency
 */
final class PaymentRoutingService
{
    /**
     * Get available payment routes for a country and currency
     */
    public static function getRoutes(string $country, string $currency, string $frequency = 'one_time'): array
    {
        $routes = [];

        // Sri Lanka local route
        if ($country === 'LK') {
            $gateways = DB::run(
                'SELECT * FROM payment_gateways WHERE is_active = true AND supports_recurring = :rec AND \'LKR\' = ANY(supported_currencies)',
                ['rec' => $frequency === 'monthly']
            )->fetchAll();
            foreach ($gateways as $gateway) {
                $routes[] = [
                    'type' => 'local',
                    'gateway' => $gateway['gateway_code'],
                    'currency' => 'LKR',
                    'supports_recurring' => $gateway['supports_recurring'],
                ];
            }
        }

        // International route
        $internationalGateways = DB::run(
            'SELECT * FROM payment_gateways WHERE is_active = true AND supports_recurring = :rec AND :curr = ANY(supported_currencies)',
            ['rec' => $frequency === 'monthly', 'curr' => $currency]
        )->fetchAll();

        foreach ($internationalGateways as $gateway) {
            $routes[] = [
                'type' => 'international',
                'gateway' => $gateway['gateway_code'],
                'currency' => $currency,
                'supports_recurring' => $gateway['supports_recurring'],
            ];
        }

        return $routes;
    }

    /**
     * Select best route for payment
     */
    public static function selectRoute(string $country, string $currency, string $frequency = 'one_time'): ?array
    {
        $routes = self::getRoutes($country, $currency, $frequency);
        if (empty($routes)) return null;

        // Prefer local route for Sri Lanka
        if ($country === 'LK') {
            foreach ($routes as $route) {
                if ($route['type'] === 'local') return $route;
            }
        }

        // Otherwise return first available
        return $routes[0];
    }

    /**
     * Validate if currency is supported for checkout
     */
    public static function validateCurrencyForGateway(string $gatewayCode, string $currency): bool
    {
        $gateway = DB::first('SELECT supported_currencies FROM payment_gateways WHERE gateway_code = :g', ['g' => $gatewayCode]);
        if (!$gateway) return false;
        return in_array($currency, $gateway['supported_currencies'], true);
    }

    /**
     * Get supported currencies for a gateway
     */
    public static function getGatewayCurrencies(string $gatewayCode): array
    {
        $gateway = DB::first('SELECT supported_currencies FROM payment_gateways WHERE gateway_code = :g', ['g' => $gatewayCode]);
        return $gateway ? $gateway['supported_currencies'] : [];
    }
}
