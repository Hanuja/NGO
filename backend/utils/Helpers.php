<?php
declare(strict_types=1);

function config(string $path, mixed $default = null): mixed
{
    $value = $GLOBALS['__config'] ?? [];
    foreach (explode('.', $path) as $segment) {
        if (!is_array($value) || !array_key_exists($segment, $value)) {
            return $default;
        }
        $value = $value[$segment];
    }
    return $value;
}

function slugify(string $text): string
{
    $text = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $text) ?: $text;
    $text = strtolower(preg_replace('/[^A-Za-z0-9]+/', '-', $text));
    return trim($text, '-') ?: 'item';
}

/** Generate a slug that does not yet exist in $table (optionally ignoring row $exceptId). */
function unique_slug(string $table, string $base, ?int $exceptId = null): string
{
    DB::assertIdentifier($table);
    $slug = mb_substr(slugify($base), 0, 200);
    $candidate = $slug;
    $i = 2;
    while (DB::value(
        "SELECT 1 FROM {$table} WHERE slug = :s" . ($exceptId ? ' AND id <> :id' : ''),
        $exceptId ? ['s' => $candidate, 'id' => $exceptId] : ['s' => $candidate]
    )) {
        $candidate = $slug . '-' . $i++;
    }
    return $candidate;
}

/** Cryptographically random, unambiguous upper-case token. */
function random_code(int $length): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $out = '';
    for ($i = 0; $i < $length; $i++) {
        $out .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    }
    return $out;
}

function now_iso(): string
{
    return gmdate('Y-m-d\TH:i:s\Z');
}

/** Decode JSONB columns in a DB row. */
function decode_json_fields(array $row, array $fields): array
{
    foreach ($fields as $f) {
        if (isset($row[$f]) && is_string($row[$f])) {
            $row[$f] = json_decode($row[$f], true);
        }
    }
    return $row;
}

function money_format_plain(string|float|int|null $amount, string $currency): string
{
    $decimals = in_array(strtoupper($currency), ['JPY'], true) ? 0 : 2;
    return strtoupper($currency) . ' ' . number_format((float) $amount, $decimals);
}

/** Exact decimal multiplication for money (string based, no float drift). */
function money_mul(string $amount, string $rate, int $scale = 2): string
{
    if (function_exists('bcmul')) {
        return bcadd(bcmul($amount, $rate, $scale + 4), '0', $scale);
    }
    return (string) DB::value('SELECT ROUND(CAST(:a AS NUMERIC) * CAST(:r AS NUMERIC), ' . $scale . ')::text', ['a' => $amount, 'r' => $rate]);
}

function e(?string $s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function pagination_params(int $defaultPerPage = 12, int $maxPerPage = 100): array
{
    $page = max(1, Request::queryInt('page', 1));
    $perPage = min($maxPerPage, max(1, Request::queryInt('per_page', $defaultPerPage)));
    return [$page, $perPage, ($page - 1) * $perPage];
}

function pagination_meta(int $total, int $page, int $perPage): array
{
    return [
        'total'        => $total,
        'page'         => $page,
        'per_page'     => $perPage,
        'total_pages'  => max(1, (int) ceil($total / $perPage)),
    ];
}

function storage_path(string $sub = ''): string
{
    $dir = BASE_PATH . '/storage' . ($sub ? '/' . trim($sub, '/') : '');
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    return $dir;
}

function log_error(string $message, array $context = []): void
{
    $line = sprintf("[%s] %s %s\n", gmdate('c'), $message, $context ? json_encode($context, JSON_UNESCAPED_SLASHES) : '');
    @file_put_contents(storage_path('logs') . '/app-' . gmdate('Y-m-d') . '.log', $line, FILE_APPEND | LOCK_EX);
}

function bccomp_safe(string $a, string $b): int
{
    if (function_exists('bccomp')) {
        return bccomp($a, $b, 2);
    }
    return (int) DB::value('SELECT SIGN(CAST(:a AS NUMERIC) - CAST(:b AS NUMERIC))::int', ['a' => $a, 'b' => $b]);
}

function money_add(string $a, string $b): string
{
    if (function_exists('bcadd')) {
        return bcadd($a, $b, 2);
    }
    return (string) DB::value('SELECT (CAST(:a AS NUMERIC) + CAST(:b AS NUMERIC))::NUMERIC(14,2)::text', ['a' => $a, 'b' => $b]);
}
