<?php
declare(strict_types=1);

final class Audit
{
    private const REDACT = ['password', 'password_hash', 'reset_token_hash', 'token_version', 'current_password', 'new_password'];

    public static function log(string $action, ?string $entityType = null, ?int $entityId = null, ?array $old = null, ?array $new = null, ?int $adminId = null): void
    {
        try {
            $adminId ??= Auth::admin()['id'] ?? null;
            DB::insert('audit_logs', [
                'admin_id'    => $adminId,
                'action'      => $action,
                'entity_type' => $entityType,
                'entity_id'   => $entityId,
                'old_values'  => $old !== null ? json_encode(self::clean($old), JSON_UNESCAPED_UNICODE) : null,
                'new_values'  => $new !== null ? json_encode(self::clean($new), JSON_UNESCAPED_UNICODE) : null,
                'ip_address'  => Request::ip(),
                'user_agent'  => Request::userAgent(),
            ]);
        } catch (Throwable $e) {
            log_error('Audit log failure: ' . $e->getMessage());
        }
    }

    /** Return only the changed keys between two rows. */
    public static function diff(array $old, array $new): array
    {
        $o = [];
        $n = [];
        foreach ($new as $k => $v) {
            if (in_array($k, ['updated_at'], true)) {
                continue;
            }
            if (!array_key_exists($k, $old) || $old[$k] !== $v) {
                $o[$k] = $old[$k] ?? null;
                $n[$k] = $v;
            }
        }
        return [$o, $n];
    }

    private static function clean(array $values): array
    {
        foreach ($values as $k => $v) {
            if (in_array($k, self::REDACT, true)) {
                $values[$k] = '[redacted]';
            } elseif (is_string($v) && mb_strlen($v) > 2000) {
                $values[$k] = mb_substr($v, 0, 2000) . '…';
            }
        }
        return $values;
    }
}
