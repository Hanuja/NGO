<?php
declare(strict_types=1);

$appUrl = rtrim((string) Env::get('APP_URL', 'http://localhost/ngo'), '/');
$configuredGateway = strtolower((string) Env::get('PAYMENT_GATEWAY', 'approved_provider'));
$defaultLocalGateway = strtolower((string) Env::get('PAYMENT_LOCAL_GATEWAY', $configuredGateway));
if (!in_array($defaultLocalGateway, ['payhere', 'onepay', 'approved_provider'], true)) {
    $defaultLocalGateway = in_array($configuredGateway, ['payhere', 'onepay', 'approved_provider'], true) ? $configuredGateway : 'approved_provider';
}
$configuredCurrencies = array_values(array_unique(array_map('strtoupper', Env::list('PAYMENT_CURRENCIES', ['USD', 'LKR', 'GBP', 'EUR', 'CAD', 'AUD', 'INR', 'AED', 'SGD', 'JPY']))));
$stripeCurrencies = array_values(array_intersect(
    array_map('strtoupper', Env::list('STRIPE_CURRENCIES', ['USD', 'GBP', 'EUR', 'CAD', 'AUD', 'INR', 'AED', 'SGD', 'JPY'])),
    $configuredCurrencies
));

return [
    'name'          => Env::get('APP_NAME', 'OUR PEOPLE'),
    'env'           => Env::get('APP_ENV', 'production'),
    'debug'         => Env::bool('APP_DEBUG', false),
    'url'           => $appUrl,
    'api_url'       => rtrim((string) Env::get('API_URL', $appUrl . '/backend/api'), '/'),
    'uploads_url'   => rtrim((string) Env::get('UPLOADS_URL', $appUrl . '/backend/uploads'), '/'),
    'frontend_url'  => rtrim((string) Env::get('FRONTEND_URL', 'http://localhost:5173'), '/'),
    'admin_url'     => rtrim((string) Env::get('ADMIN_URL', 'http://localhost:5174'), '/'),
    'timezone'      => Env::get('APP_TIMEZONE', 'UTC'),

    'jwt' => [
        'secret' => (string) Env::get('JWT_SECRET', ''),
        'ttl'    => Env::int('JWT_TTL', 8 * 3600),
        'issuer' => 'care-protect-api',
    ],

    'base_currency' => strtoupper((string) Env::get('BASE_CURRENCY', 'USD')),

    'uploads' => [
        'max_bytes'    => Env::int('UPLOAD_MAX_BYTES', 5 * 1024 * 1024),
        'allowed_mime' => ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'],
    ],

    'payment' => [
        'gateway'         => $configuredGateway,
        'local_gateway'   => $defaultLocalGateway,
        'mode'            => strtolower((string) Env::get('PAYMENT_MODE', 'sandbox')) === 'live' ? 'live' : 'sandbox',
        'secret'          => (string) Env::get('PAYMENT_SECRET', ''),
        'webhook_secret'  => (string) Env::get('PAYMENT_WEBHOOK_SECRET', (string) Env::get('PAYMENT_SECRET', '')),
        'merchant_id'     => (string) Env::get('PAYMENT_MERCHANT_ID', ''),
        'api_base_url'    => rtrim((string) Env::get('PAYMENT_API_BASE_URL', ''), '/'),
        'currencies'      => $configuredCurrencies,
        'recurring'       => Env::bool('PAYMENT_RECURRING_ENABLED', false),
        'webhook_tolerance' => Env::int('PAYMENT_WEBHOOK_TOLERANCE', 300),
        // PayHere (Sri Lanka) — https://support.payhere.lk/api-&-mobile-sdk/checkout-api
        // The merchant secret is issued per registered domain/app in the PayHere portal
        // (Integrations > Add Domain/App) and is used only on this server.
        'payhere' => [
            'merchant_id'     => (string) Env::get('PAYHERE_MERCHANT_ID', ''),
            'merchant_secret' => (string) Env::get('PAYHERE_MERCHANT_SECRET', ''),
            // Optional Business App credentials (Settings > API Keys) for the Retrieval and Refund APIs
            'app_id'          => (string) Env::get('PAYHERE_APP_ID', ''),
            'app_secret'      => (string) Env::get('PAYHERE_APP_SECRET', ''),
            'currencies'      => Env::list('PAYHERE_CURRENCIES', ['LKR']),
            // Must be reachable from the internet (PayHere cannot call localhost)
            'notify_url'      => (string) Env::get('PAYHERE_NOTIFY_URL', ''),
        ],
        'onepay' => [
            'app_id'      => (string) Env::get('ONEPAY_APP_ID', ''),
            'app_token'   => (string) Env::get('ONEPAY_APP_TOKEN', ''),
            'hash_salt'   => (string) Env::get('ONEPAY_HASH_SALT', ''),
            'api_url'     => rtrim((string) Env::get('ONEPAY_API_URL', ''), '/'),
            'currencies'  => Env::list('ONEPAY_CURRENCIES', ['LKR', 'USD']),
        ],
        'stripe' => [
            'secret_key'            => (string) Env::get('STRIPE_SECRET_KEY', ''),
            'publishable_key'       => (string) Env::get('STRIPE_PUBLISHABLE_KEY', ''),
            'webhook_secret'        => (string) Env::get('STRIPE_WEBHOOK_SECRET', ''),
            'currencies'            => $stripeCurrencies,
            'payment_method_types'  => array_map('strtolower', Env::list('STRIPE_PAYMENT_METHOD_TYPES', ['card'])),
        ],
        'country_lookup' => [
            'url'     => (string) Env::get('IP_GEOLOCATION_URL', 'https://ipapi.co/{ip}/json/'),
            'timeout' => Env::int('IP_GEOLOCATION_TIMEOUT', 3),
        ],
    ],

    'rate_limits' => [
        'default'   => [Env::int('RATE_LIMIT_DEFAULT', 120), 60],
        'login'     => [Env::int('RATE_LIMIT_LOGIN', 5), 300],
        'forms'     => [Env::int('RATE_LIMIT_FORMS', 10), 600],
        'donations' => [Env::int('RATE_LIMIT_DONATIONS', 100), 600], // Increased for development
    ],
];
