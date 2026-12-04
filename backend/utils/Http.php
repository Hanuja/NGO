<?php
declare(strict_types=1);

/** Exception that maps directly to an HTTP error response. */
class ApiException extends RuntimeException
{
    public function __construct(string $message, int $status = 400, public readonly ?array $errors = null)
    {
        parent::__construct($message, $status);
    }

    public function status(): int
    {
        $c = $this->getCode();
        return ($c >= 400 && $c < 600) ? $c : 400;
    }
}

final class Response
{
    public static function json(array $payload, int $status = 200): never
    {
        if (!headers_sent()) {
            http_response_code($status);
            header('Content-Type: application/json; charset=utf-8');
        }
        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
        exit;
    }

    public static function success(mixed $data = null, string $message = 'Request completed successfully', int $status = 200, ?array $meta = null): never
    {
        $payload = ['success' => true, 'message' => $message, 'data' => $data];
        if ($meta !== null) {
            $payload['meta'] = $meta;
        }
        self::json($payload, $status);
    }

    public static function error(string $message, int $status = 400, ?array $errors = null): never
    {
        $payload = ['success' => false, 'message' => $message, 'data' => null];
        if ($errors) {
            $payload['errors'] = $errors;
        }
        self::json($payload, $status);
    }

    public static function file(string $content, string $filename, string $mime, bool $inline = false): never
    {
        $safe = preg_replace('/[^A-Za-z0-9._-]/', '_', $filename);
        http_response_code(200);
        header('Content-Type: ' . $mime);
        header('Content-Length: ' . strlen($content));
        header(sprintf('Content-Disposition: %s; filename="%s"', $inline ? 'inline' : 'attachment', $safe));
        header('Cache-Control: private, no-store');
        echo $content;
        exit;
    }
}

final class Request
{
    private static ?array $body = null;

    public static function method(): string
    {
        $m = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        if ($m === 'POST') {
            $override = strtoupper($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'] ?? ($_POST['_method'] ?? ''));
            if (in_array($override, ['PUT', 'PATCH', 'DELETE'], true)) {
                return $override;
            }
        }
        return $m;
    }

    public static function requireMethod(string ...$methods): void
    {
        if (!in_array(self::method(), $methods, true)) {
            header('Allow: ' . implode(', ', $methods));
            throw new ApiException('Method not allowed. Use ' . implode(' or ', $methods) . '.', 405);
        }
    }

    public static function rawBody(): string
    {
        static $raw = null;
        return $raw ??= (string) file_get_contents('php://input');
    }

    /** Parsed request body: JSON, form-encoded or multipart. */
    public static function body(): array
    {
        if (self::$body !== null) {
            return self::$body;
        }
        $type = strtolower($_SERVER['CONTENT_TYPE'] ?? '');
        if (str_contains($type, 'application/json')) {
            $raw = self::rawBody();
            if (trim($raw) === '') {
                return self::$body = [];
            }
            $decoded = json_decode($raw, true);
            if (!is_array($decoded)) {
                throw new ApiException('Request body must be valid JSON.', 400);
            }
            return self::$body = $decoded;
        }
        if ($_POST) {
            return self::$body = $_POST;
        }
        parse_str(self::rawBody(), $parsed);
        return self::$body = is_array($parsed) ? $parsed : [];
    }

    public static function input(string $key, mixed $default = null): mixed
    {
        return self::body()[$key] ?? $default;
    }

    public static function query(string $key, mixed $default = null): mixed
    {
        $v = $_GET[$key] ?? $default;
        return is_string($v) ? trim($v) : $v;
    }

    public static function queryInt(string $key, ?int $default = null): ?int
    {
        $v = $_GET[$key] ?? null;
        return ($v !== null && preg_match('/^\d+$/', (string) $v)) ? (int) $v : $default;
    }

    public static function requireId(string $key = 'id'): int
    {
        $id = self::queryInt($key) ?? (is_numeric(self::input($key)) ? (int) self::input($key) : null);
        if (!$id || $id < 1) {
            throw new ApiException("A valid '{$key}' parameter is required.", 400);
        }
        return $id;
    }

    public static function header(string $name): ?string
    {
        $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
        return $_SERVER[$key] ?? null;
    }

    public static function headers(): array
    {
        $out = [];
        foreach ($_SERVER as $k => $v) {
            if (str_starts_with($k, 'HTTP_')) {
                $out[strtolower(str_replace('_', '-', substr($k, 5)))] = $v;
            }
        }
        return $out;
    }

    public static function bearerToken(): ?string
    {
        $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? null;
        if (!$h && function_exists('apache_request_headers')) {
            $all = array_change_key_case(apache_request_headers() ?: [], CASE_LOWER);
            $h = $all['authorization'] ?? null;
        }
        if ($h && preg_match('/^Bearer\s+([A-Za-z0-9\-_\.]+)$/i', trim($h), $m)) {
            return $m[1];
        }
        return null;
    }

    public static function ip(): string
    {
        // Only trust X-Forwarded-For when explicitly configured behind a proxy.
        if (Env::bool('TRUST_PROXY', false) && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
            $first = trim(explode(',', $_SERVER['HTTP_X_FORWARDED_FOR'])[0]);
            if (filter_var($first, FILTER_VALIDATE_IP)) {
                return $first;
            }
        }
        return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    }

    public static function userAgent(): string
    {
        return mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 500);
    }
}
