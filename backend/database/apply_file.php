<?php
declare(strict_types=1);
// Usage: php database/apply_file.php <migration.sql>
require_once __DIR__ . '/../bootstrap.php';
$file = $argv[1] ?? '';
$sql = file_get_contents($file);
// Strip line comments, then split on semicolons.
$sql = preg_replace('/^\s*--.*$/m', '', $sql);
foreach (array_filter(array_map('trim', explode(';', $sql))) as $stmt) {
    DB::run($stmt);
}
echo basename($file) . " applied\n";
