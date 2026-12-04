<?php
declare(strict_types=1);

/** Fixed-window rate limiter backed by PostgreSQL (atomic UPSERT). */
final class RateLimit
{
    /**
     * @param string $name   limiter name from config('rate_limits'), e.g. 'login'
     * @param string|null $key  extra discriminator (defaults to client IP)
     */
    public static function check(string $name, ?string $key = null): void
    {
        [$max, $window] = config("rate_limits.{$name}", [60, 60]);
        if ($max <= 0) {
            return;
        }
        $bucket = substr($name . ':' . hash('sha256', $key ?? Request::ip()), 0, 190);
        $row = DB::first(
            'INSERT INTO rate_limits (bucket, hits, window_start) VALUES (:b, 1, NOW())
             ON CONFLICT (bucket) DO UPDATE SET
                hits = CASE WHEN rate_limits.window_start < NOW() - make_interval(secs => CAST(:w1 AS INTEGER))
                            THEN 1 ELSE rate_limits.hits + 1 END,
                window_start = CASE WHEN rate_limits.window_start < NOW() - make_interval(secs => CAST(:w2 AS INTEGER))
                            THEN NOW() ELSE rate_limits.window_start END
             RETURNING hits, EXTRACT(EPOCH FROM (rate_limits.window_start + make_interval(secs => CAST(:w3 AS INTEGER)) - NOW()))::int AS reset_in',
            ['b' => $bucket, 'w1' => $window, 'w2' => $window, 'w3' => $window]
        );
        $remaining = max(0, $max - (int) $row['hits']);
        header('X-RateLimit-Limit: ' . $max);
        header('X-RateLimit-Remaining: ' . $remaining);
        if ((int) $row['hits'] > $max) {
            $retry = max(1, (int) $row['reset_in']);
            header('Retry-After: ' . $retry);
            throw new ApiException("Too many requests. Please try again in {$retry} seconds.", 429);
        }
        // Opportunistic cleanup of stale buckets (1% of requests)
        if (random_int(1, 100) === 1) {
            DB::run("DELETE FROM rate_limits WHERE window_start < NOW() - INTERVAL '1 day'");
        }
    }

    public static function reset(string $name, ?string $key = null): void
    {
        $bucket = substr($name . ':' . hash('sha256', $key ?? Request::ip()), 0, 190);
        DB::run('DELETE FROM rate_limits WHERE bucket = :b', ['b' => $bucket]);
    }
}
