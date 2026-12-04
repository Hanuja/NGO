<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /payments/config — non-secret gateway capabilities for the donation form.
Request::requireMethod('GET');
$cfg = PaymentGatewayFactory::publicConfig();
$cfg['donation_settings'] = Settings::get('donation_settings', ['preset_amounts' => [10, 25, 50, 100, 250]]);
Response::success($cfg, 'Payment configuration retrieved');
