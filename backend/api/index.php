<?php
declare(strict_types=1);

/**
 * Front controller.
 *   /backend/api/campaigns          -> api/campaigns/index.php
 *   /backend/api/campaigns/show     -> api/campaigns/show.php
 *   /backend/api/index.php/campaigns (PATH_INFO fallback when mod_rewrite is off)
 * Also usable as the router script for the PHP built-in server:
 *   php -S 127.0.0.1:8000 -t backend backend/api/index.php
 */

require_once __DIR__ . '/../bootstrap.php';

$uriPath = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));

// Built-in PHP server: let it serve real static files (uploads) directly.
if (PHP_SAPI === 'cli-server') {
    $static = realpath(BASE_PATH . '/' . ltrim($uriPath, '/'));
    if ($static && is_file($static) && str_starts_with($static, realpath(BASE_PATH . '/uploads') ?: "\0")) {
        return false;
    }
}

if (str_contains($uriPath, '/index.php/') && !empty($_SERVER['PATH_INFO'])) {
    $route = $_SERVER['PATH_INFO'];
} else {
    $route = $uriPath;
    $pos = strrpos($route, '/api/');
    if ($pos !== false) {
        $route = substr($route, $pos + 5);
    } elseif (str_ends_with($route, '/api')) {
        $route = '';
    }
}
$route = trim(preg_replace('#(^|/)index\.php#', '', $route), '/');
$route = preg_replace('/\.php$/', '', $route);

if ($route === '') {
    Response::success([
        'name'    => config('name') . ' API',
        'version' => '1.0.0',
        'mode'    => config('payment.mode'),
        'docs'    => 'See documentation/API_DOCUMENTATION.md',
    ], 'OUR PEOPLE API is running');
}

if (!preg_match('#^[a-z0-9-]+(/[a-z0-9-]+)?$#', $route) || str_starts_with($route, '_')) {
    Response::error('Endpoint not found.', 404);
}

$candidates = [__DIR__ . '/' . $route . '.php', __DIR__ . '/' . $route . '/index.php'];
foreach ($candidates as $file) {
    if (is_file($file) && realpath($file) !== __FILE__) {
        require $file;
        exit;
    }
}

Response::error('Endpoint not found: /' . $route, 404);
