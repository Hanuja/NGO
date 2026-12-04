<?php
declare(strict_types=1);

final class Csv
{
    /**
     * @param array $columns  ['key' => 'Header label', ...]
     * @param iterable $rows  associative rows
     */
    public static function download(string $filename, array $columns, iterable $rows): never
    {
        $fh = fopen('php://temp', 'w+');
        fwrite($fh, "\xEF\xBB\xBF"); // UTF-8 BOM so Excel opens it correctly
        fputcsv($fh, array_values($columns));
        foreach ($rows as $row) {
            $line = [];
            foreach (array_keys($columns) as $key) {
                $line[] = self::safe($row[$key] ?? '');
            }
            fputcsv($fh, $line);
        }
        rewind($fh);
        $content = stream_get_contents($fh);
        fclose($fh);
        Response::file($content, $filename, 'text/csv; charset=utf-8');
    }

    /** Neutralise spreadsheet formula injection. */
    private static function safe(mixed $value): string
    {
        if (is_bool($value)) {
            return $value ? 'Yes' : 'No';
        }
        if (is_array($value)) {
            $value = implode('; ', array_map('strval', $value));
        }
        $s = (string) $value;
        if ($s !== '' && in_array($s[0], ['=', '+', '-', '@', "\t", "\r"], true) && !is_numeric($s)) {
            $s = "'" . $s;
        }
        return $s;
    }
}
