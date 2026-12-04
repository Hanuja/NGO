<?php
declare(strict_types=1);

/**
 * Currency service using Frankfurter API (https://frankfurter.dev/)
 * No API key required for public endpoints.
 */
final class CurrencyService
{
    private const FRANKFURTER_BASE = 'https://api.frankfurter.dev/v2';
    private const CACHE_TTL_SECONDS = 86400; // 24 hours

    /**
     * Get all available currencies from Frankfurter or local cache.
     */
    public static function getCurrencies(): array
    {
        // First try local database
        $local = DB::run('SELECT * FROM supported_currencies WHERE is_active = true ORDER BY currency_code')->fetchAll();
        if ($local) {
            return $local;
        }

        // Fetch from Frankfurter
        $ch = curl_init(self::FRANKFURTER_BASE . '/currencies');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 10,
            CURLOPT_CONNECTTIMEOUT => 5,
        ]);
        $body = curl_exec($ch);
        $errno = curl_errno($ch);
        curl_close($ch);

        if ($body === false || $errno !== 0) {
            throw new ApiException('Unable to fetch currencies from exchange rate provider.', 503);
        }

        $data = json_decode((string) $body, true);
        if (!is_array($data)) {
            throw new ApiException('Invalid response from exchange rate provider.', 502);
        }

        // Map common currency symbols and decimal places
        $currencyMeta = [
            'USD' => ['US Dollar', '$', 2],
            'EUR' => ['Euro', '€', 2],
            'GBP' => ['British Pound', '£', 2],
            'LKR' => ['Sri Lankan Rupee', 'Rs', 2],
            'INR' => ['Indian Rupee', '₹', 2],
            'JPY' => ['Japanese Yen', '¥', 0],
            'AUD' => ['Australian Dollar', 'A$', 2],
            'CAD' => ['Canadian Dollar', 'C$', 2],
            'SGD' => ['Singapore Dollar', 'S$', 2],
            'MYR' => ['Malaysian Ringgit', 'RM', 2],
            'CHF' => ['Swiss Franc', 'CHF', 2],
            'CNY' => ['Chinese Yuan', '¥', 2],
            'AED' => ['UAE Dirham', 'د.إ', 2],
            'THB' => ['Thai Baht', '฿', 2],
            'BDT' => ['Bangladeshi Taka', '৳', 2],
            'PKR' => ['Pakistani Rupee', '₨', 2],
            'NPR' => ['Nepalese Rupee', '₨', 2],
            'MVR' => ['Maldivian Rufiyaa', 'Rf', 2],
        ];

        foreach ($data as $code => $name) {
            $meta = $currencyMeta[$code] ?? [$name, '', 2];
            DB::insert('supported_currencies', [
                'currency_code'  => $code,
                'currency_name'  => $name,
                'currency_symbol'=> $meta[1],
                'decimal_places' => $meta[2],
            ]);
        }

        return DB::run('SELECT * FROM supported_currencies WHERE is_active = true ORDER BY currency_code')->fetchAll();
    }

    /**
     * Get exchange rate for a pair, using cache or fetching from Frankfurter.
     */
    public static function getExchangeRate(string $base, string $target): array
    {
        $base = strtoupper($base);
        $target = strtoupper($target);

        if ($base === $target) {
            return [
                'exchange_rate' => 1.0,
                'rate_date'     => date('Y-m-d'),
                'fetched_at'    => date('Y-m-d H:i:s'),
                'source'        => 'same_currency',
            ];
        }

        // Check cache for today's rate
        $cached = DB::first(
            'SELECT * FROM exchange_rates
             WHERE base_currency = :b AND target_currency = :t AND rate_date = CURRENT_DATE
             ORDER BY fetched_at DESC LIMIT 1',
            ['b' => $base, 't' => $target]
        );
        if ($cached) {
            return [
                'exchange_rate' => (float) $cached['exchange_rate'],
                'rate_date'     => $cached['rate_date'],
                'fetched_at'    => $cached['fetched_at'],
                'source'        => 'cache',
            ];
        }

        // Fetch from Frankfurter
        $url = self::FRANKFURTER_BASE . "/latest?from={$base}&to={$target}";
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 10,
            CURLOPT_CONNECTTIMEOUT => 5,
        ]);
        $body = curl_exec($ch);
        $errno = curl_errno($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($body === false || $errno !== 0) {
            // Fall back to most recent cached rate
            $fallback = DB::first(
                'SELECT * FROM exchange_rates
                 WHERE base_currency = :b AND target_currency = :t
                 ORDER BY rate_date DESC, fetched_at DESC LIMIT 1',
                ['b' => $base, 't' => $target]
            );
            if ($fallback) {
                return [
                    'exchange_rate' => (float) $fallback['exchange_rate'],
                    'rate_date'     => $fallback['rate_date'],
                    'fetched_at'    => $fallback['fetched_at'],
                    'source'        => 'stale_cache',
                ];
            }
            throw new ApiException('Exchange rate service unavailable. Please try again later.', 503);
        }

        $data = json_decode((string) $body, true);
        if (!is_array($data) || $status !== 200 || !isset($data['rates'][$target])) {
            throw new ApiException('Currency pair not supported by exchange rate provider.', 400);
        }

        $rate = (string) $data['rates'][$target];
        $rateDate = $data['date'] ?? date('Y-m-d');

        // Cache the rate
        DB::run(
            'INSERT INTO exchange_rates (base_currency, target_currency, exchange_rate, rate_date, fetched_at)
             VALUES (:b, :t, :r, :d, NOW())
             ON CONFLICT (base_currency, target_currency, rate_date) DO UPDATE SET
                exchange_rate = EXCLUDED.exchange_rate, fetched_at = NOW()',
            ['b' => $base, 't' => $target, 'r' => $rate, 'd' => $rateDate]
        );

        DB::insert('api_sync_logs', ['status' => 'success', 'message' => "Fetched {$base}/{$target} rate: {$rate}"]);

        return [
            'exchange_rate' => (float) $rate,
            'rate_date'     => $rateDate,
            'fetched_at'    => date('Y-m-d H:i:s'),
            'source'        => 'live',
        ];
    }

    /**
     * Convert amount between currencies.
     */
    public static function convert(string $from, string $to, string $amount): array
    {
        $from = strtoupper($from);
        $to = strtoupper($to);
        $amount = (float) $amount;

        if ($amount <= 0) {
            throw new ApiException('Amount must be greater than zero.', 422, ['amount' => 'Invalid amount.']);
        }

        $rateInfo = self::getExchangeRate($from, $to);
        $converted = $amount * $rateInfo['exchange_rate'];

        // Log conversion (guest if no user)
        $userId = Auth::user()['id'] ?? null;
        DB::insert('conversion_history', [
            'user_id'         => $userId,
            'from_currency'   => $from,
            'to_currency'     => $to,
            'amount'          => $amount,
            'exchange_rate'   => $rateInfo['exchange_rate'],
            'converted_amount'=> $converted,
        ]);

        return [
            'from'            => $from,
            'to'              => $to,
            'amount'          => $amount,
            'exchange_rate'   => $rateInfo['exchange_rate'],
            'converted_amount'=> $converted,
            'rate_date'       => $rateInfo['rate_date'],
            'fetched_at'      => $rateInfo['fetched_at'],
            'source'          => $rateInfo['source'],
        ];
    }

    /**
     * Get recent conversion history (last 10).
     */
    public static function getHistory(?int $userId = null): array
    {
        $sql = 'SELECT * FROM conversion_history';
        $params = [];
        if ($userId !== null) {
            $sql .= ' WHERE user_id = :uid';
            $params['uid'] = $userId;
        }
        $sql .= ' ORDER BY created_at DESC LIMIT 10';
        return DB::run($sql, $params)->fetchAll();
    }
}
