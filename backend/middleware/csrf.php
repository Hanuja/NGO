<?php
declare(strict_types=1);

/**
 * CSRF protection.
 *
 * Admin endpoints authenticate with an Authorization: Bearer header, which browsers never
 * attach automatically, so classic CSRF does not apply to them. Public state-changing
 * endpoints (donations, forms) additionally verify that a browser Origin/Referer, when
 * present, belongs to the CORS allowlist, which blocks cross-site form posts.
 */
final class Csrf
{
    public static function verifyOrigin(): void
    {
        $method = Request::method();
        if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
            return;
        }
        $origin = $_SERVER['HTTP_ORIGIN'] ?? null;
        if ($origin === null && !empty($_SERVER['HTTP_REFERER'])) {
            $p = parse_url($_SERVER['HTTP_REFERER']);
            if (!empty($p['scheme']) && !empty($p['host'])) {
                $origin = $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '');
            }
        }
        if ($origin === null) {
            return; // non-browser client (server-to-server, CLI tests)
        }
        $self = parse_url((string) config('url'));
        $selfOrigin = ($self['scheme'] ?? 'http') . '://' . ($self['host'] ?? '') . (isset($self['port']) ? ':' . $self['port'] : '');
        if (!Cors::isAllowed($origin) && rtrim($origin, '/') !== $selfOrigin) {
            throw new ApiException('Request origin is not allowed.', 403);
        }
    }
}
