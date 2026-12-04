<?php
declare(strict_types=1);

/** Minimal HS256 JSON Web Token implementation (no external dependency). */
final class Jwt
{
    public static function encode(array $claims, string $secret): string
    {
        self::assertSecret($secret);
        $header = ['alg' => 'HS256', 'typ' => 'JWT'];
        $segments = [self::b64(json_encode($header)), self::b64(json_encode($claims))];
        $segments[] = self::b64(hash_hmac('sha256', implode('.', $segments), $secret, true));
        return implode('.', $segments);
    }

    public static function decode(string $token, string $secret, string $issuer): ?array
    {
        self::assertSecret($secret);
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return null;
        }
        [$h, $p, $s] = $parts;
        $header = json_decode(self::unb64($h), true);
        if (!is_array($header) || ($header['alg'] ?? '') !== 'HS256') {
            return null;
        }
        $expected = self::b64(hash_hmac('sha256', "{$h}.{$p}", $secret, true));
        if (!hash_equals($expected, $s)) {
            return null;
        }
        $claims = json_decode(self::unb64($p), true);
        if (!is_array($claims)) {
            return null;
        }
        $now = time();
        if (($claims['exp'] ?? 0) < $now || ($claims['nbf'] ?? 0) > $now + 30 || ($claims['iss'] ?? '') !== $issuer) {
            return null;
        }
        return $claims;
    }

    private static function assertSecret(string $secret): void
    {
        if (strlen($secret) < 32) {
            throw new ApiException('Server misconfiguration: JWT_SECRET must be at least 32 characters.', 500);
        }
    }

    private static function b64(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function unb64(string $data): string
    {
        return (string) base64_decode(strtr($data, '-_', '+/') . str_repeat('=', (4 - strlen($data) % 4) % 4));
    }
}
