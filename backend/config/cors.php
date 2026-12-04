<?php
declare(strict_types=1);

/**
 * CORS allowlist. Only origins listed in CORS_ALLOWED_ORIGINS may call the API from a browser.
 */
final class Cors
{
    public static function allowedOrigins(): array
    {
        return Env::list('CORS_ALLOWED_ORIGINS', [
            'http://localhost:5173',
            'http://localhost:5174',
            'http://127.0.0.1:5173',
            'http://127.0.0.1:5174',
        ]);
    }

    public static function isAllowed(?string $origin): bool
    {
        return $origin !== null && in_array(rtrim($origin, '/'), self::allowedOrigins(), true);
    }

    public static function apply(): void
    {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? null;
        if (self::isAllowed($origin)) {
            header('Access-Control-Allow-Origin: ' . $origin);
            header('Access-Control-Allow-Credentials: true');
            header('Access-Control-Expose-Headers: Content-Disposition, X-Total-Count');
        }
        header('Vary: Origin');

        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
            if (self::isAllowed($origin)) {
                header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
                header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-HTTP-Method-Override');
                header('Access-Control-Max-Age: 600');
                http_response_code(204);
            } else {
                http_response_code(403);
            }
            exit;
        }
    }
}
