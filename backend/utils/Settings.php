<?php
declare(strict_types=1);

final class Settings
{
    private static array $cache = [];

    public static function get(string $key, mixed $default = null): mixed
    {
        if (!array_key_exists($key, self::$cache)) {
            $v = DB::value('SELECT value FROM organization_settings WHERE key = :k', ['k' => $key]);
            self::$cache[$key] = $v === null ? null : json_decode((string) $v, true);
        }
        return self::$cache[$key] ?? $default;
    }

    public static function all(bool $publicOnly): array
    {
        $rows = DB::all(
            'SELECT key, value, setting_group, is_public, description, updated_at FROM organization_settings'
            . ($publicOnly ? ' WHERE is_public = TRUE' : '') . ' ORDER BY setting_group, key'
        );
        return array_map(fn($r) => decode_json_fields($r, ['value']), $rows);
    }

    /**
     * Exchange rate that converts 1 unit of $currency into the base currency.
     * Returns null when no rate is configured (amount_base then stays null and the
     * donation is reported in its original currency only).
     */
    public static function rateFor(string $currency): ?string
    {
        $base = config('base_currency');
        if ($currency === $base) {
            return '1';
        }
        $cfg = self::get('exchange_rates', []);
        $rate = $cfg['rates'][$currency] ?? null;
        if ($rate === null || !is_numeric($rate) || (float) $rate <= 0) {
            return null;
        }
        return rtrim(rtrim(number_format((float) $rate, 8, '.', ''), '0'), '.');
    }

    public static function forget(): void
    {
        self::$cache = [];
    }
}
