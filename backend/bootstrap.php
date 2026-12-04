<?php
declare(strict_types=1);

/**
 * OUR PEOPLE API bootstrap: environment, configuration, autoloading,
 * security headers, CORS and global JSON error handling.
 */

if (defined('BASE_PATH')) {
    return;
}
define('BASE_PATH', __DIR__);

require_once BASE_PATH . '/utils/Env.php';
Env::load(getenv('CARE_PROTECT_ENV_FILE') ?: BASE_PATH . '/.env');

require_once BASE_PATH . '/utils/Http.php';
require_once BASE_PATH . '/utils/Helpers.php';
require_once BASE_PATH . '/config/database.php';
require_once BASE_PATH . '/config/cors.php';

$GLOBALS['__config'] = require BASE_PATH . '/config/app.php';
$GLOBALS['__config']['mail'] = require BASE_PATH . '/config/mail.php';

date_default_timezone_set((string) config('timezone', 'UTC'));

if (is_file(BASE_PATH . '/vendor/autoload.php')) {
    require_once BASE_PATH . '/vendor/autoload.php';
}

spl_autoload_register(static function (string $class): void {
    $map = [
        'Auth'        => '/middleware/auth.php',
        'Permissions' => '/middleware/admin.php',
        'Csrf'        => '/middleware/csrf.php',
        'RateLimit'   => '/middleware/rate-limit.php',
        'Validator'   => '/utils/Validator.php',
        'Jwt'         => '/utils/Jwt.php',
        'Audit'       => '/utils/Audit.php',
        'Settings'    => '/utils/Settings.php',
        'Upload'      => '/utils/Upload.php',
        'Csv'         => '/utils/Csv.php',
        'Pdf'         => '/utils/Pdf.php',
        'Resource'    => '/utils/Resource.php',
        'Resources'   => '/utils/Resources.php',
        'Countries'   => '/utils/Countries.php',
        'CountryMetadata' => '/utils/CountryMetadata.php',
        'EmailService'    => '/services/EmailService.php',
        'TextLKService'   => '/services/TextLKService.php',
        'AdminOTPService' => '/services/AdminOTPService.php',
        'CurrencyService' => '/services/CurrencyService.php',
        'MonthlySubscriptionService' => '/services/MonthlySubscriptionService.php',
        'PaymentRoutingService' => '/services/PaymentRoutingService.php',
        'ReceiptService' => '/services/ReceiptService.php',
        'DonationService'=> '/services/DonationService.php',
        'ReportService'  => '/services/ReportService.php',
        'PaymentGatewayInterface' => '/services/PaymentGateway/PaymentGatewayInterface.php',
        'PaymentGatewayFactory'   => '/services/PaymentGateway/PaymentGatewayFactory.php',
        'ApprovedGateway'         => '/services/PaymentGateway/ApprovedGateway.php',
        'OnePayGateway'           => '/services/PaymentGateway/OnePayGateway.php',
        'PayHereGateway'          => '/services/PaymentGateway/PayHereGateway.php',
        'StripeGateway'           => '/services/PaymentGateway/StripeGateway.php',
        'OrganizationService'     => '/services/OrganizationService.php',
        'OrganizationApprovalService' => '/services/OrganizationApprovalService.php',
        'CampaignService'         => '/services/CampaignService.php',
        'WebhookSignatureException' => '/services/PaymentGateway/PaymentGatewayInterface.php',
    ];
    if (isset($map[$class])) {
        require_once BASE_PATH . $map[$class];
    }
});

$isCli = PHP_SAPI === 'cli';

if (!$isCli) {
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Cross-Origin-Resource-Policy: cross-origin');
    if (str_starts_with((string) config('url'), 'https://')) {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
    Cors::apply();
}

ini_set('display_errors', '0');
error_reporting(E_ALL);

set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) {
        return false;
    }
    throw new ErrorException($message, 0, $severity, $file, $line);
});

set_exception_handler(static function (Throwable $e) use ($isCli): void {
    if ($isCli) {
        fwrite(STDERR, get_class($e) . ': ' . $e->getMessage() . "\n" . $e->getTraceAsString() . "\n");
        exit(1);
    }
    if ($e instanceof ApiException) {
        Response::error($e->getMessage(), $e->status(), $e->errors);
    }
    if ($e instanceof PDOException) {
        $state = $e->errorInfo[0] ?? $e->getCode();
        if ($state === '23505') {
            Response::error('A record with the same unique value already exists.', 409);
        }
        if ($state === '23503') {
            Response::error('This record is linked to other records and cannot be changed this way.', 409);
        }
        if ($state === '23514' || $state === '22P02' || $state === '22001') {
            Response::error('One or more values are invalid.', 422);
        }
    }
    $ref = random_code(8);
    log_error("Unhandled [{$ref}] " . get_class($e) . ': ' . $e->getMessage(), ['file' => $e->getFile(), 'line' => $e->getLine()]);
    $message = config('debug') ? get_class($e) . ': ' . $e->getMessage() : 'An unexpected server error occurred.';
    Response::error($message . " (ref {$ref})", 500);
});
