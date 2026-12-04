<?php
declare(strict_types=1);

/**
 * Bearer-token (JWT HS256) authentication for admin users.
 * Tokens carry a token_version; logging out or changing the password bumps the
 * version in PostgreSQL, which immediately revokes every token issued earlier.
 */
final class Auth
{
    private static array|false|null $admin = null;

    public static function issueToken(array $admin): array
    {
        $ttl = (int) config('jwt.ttl');
        $now = time();
        $claims = [
            'iss'  => config('jwt.issuer'),
            'sub'  => (int) $admin['id'],
            'role' => $admin['role'],
            'tv'   => (int) $admin['token_version'],
            'iat'  => $now,
            'nbf'  => $now,
            'exp'  => $now + $ttl,
            'jti'  => bin2hex(random_bytes(8)),
        ];
        return ['token' => Jwt::encode($claims, (string) config('jwt.secret')), 'expires_at' => gmdate('c', $now + $ttl)];
    }

    /** Current admin or null (no exception). */
    public static function admin(): ?array
    {
        if (self::$admin !== null) {
            return self::$admin ?: null;
        }
        self::$admin = false;
        $token = Request::bearerToken();
        if (!$token) {
            return null;
        }
        $claims = Jwt::decode($token, (string) config('jwt.secret'), (string) config('jwt.issuer'));
        if (!$claims) {
            return null;
        }
        $admin = DB::first(
            'SELECT id, name, email, role, status, phone, avatar_url, token_version, last_login_at, created_at
             FROM admins WHERE id = :id',
            ['id' => (int) $claims['sub']]
        );
        if (!$admin || $admin['status'] !== 'active' || (int) $admin['token_version'] !== (int) ($claims['tv'] ?? -1)) {
            return null;
        }
        unset($admin['token_version']);
        self::$admin = $admin;
        return $admin;
    }

    public static function requireAdmin(): array
    {
        $admin = self::admin();
        if (!$admin) {
            throw new ApiException('Authentication required. Please sign in.', 401);
        }
        return $admin;
    }

    /** Require an authenticated admin who holds the given permission (see middleware/admin.php). */
    public static function require(string $permission): array
    {
        $admin = self::requireAdmin();
        if (!Permissions::allows($admin['role'], $permission)) {
            throw new ApiException('You do not have permission to perform this action.', 403);
        }
        return $admin;
    }

    /** True when the request carries a valid admin token with the permission (for public endpoints with admin views). */
    public static function can(string $permission): bool
    {
        $admin = self::admin();
        return $admin !== null && Permissions::allows($admin['role'], $permission);
    }
}
