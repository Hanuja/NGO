<?php
declare(strict_types=1);

/**
 * Create (or reset) an admin account from the command line.
 *
 *   php database/create-admin.php                       (interactive)
 *   php database/create-admin.php "Jane Doe" jane@example.org super_admin
 *       (the password is then read from the CARE_ADMIN_PASSWORD environment variable or prompted)
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require_once __DIR__ . '/../bootstrap.php';

function ask(string $q, bool $hidden = false): string
{
    echo $q;
    if ($hidden && DIRECTORY_SEPARATOR === '/') {
        system('stty -echo');
        $v = trim((string) fgets(STDIN));
        system('stty echo');
        echo "\n";
        return $v;
    }
    return trim((string) fgets(STDIN));
}

$name = $argv[1] ?? ask('Full name: ');
$email = strtolower($argv[2] ?? ask('Email: '));
$role = $argv[3] ?? 'super_admin';
$password = getenv('CARE_ADMIN_PASSWORD') ?: ask('Password (min 10 chars, upper, lower, number): ', true);

try {
    $in = Validator::validate(
        ['name' => $name, 'email' => $email, 'role' => $role, 'password' => $password],
        ['name' => 'required|string|max:150', 'email' => 'required|email|max:190', 'role' => 'required|in:' . implode(',', Permissions::ROLES), 'password' => 'required|password']
    );
} catch (ApiException $e) {
    fwrite(STDERR, "Invalid input:\n");
    foreach ($e->errors ?? [] as $f => $m) {
        fwrite(STDERR, "  - {$m}\n");
    }
    exit(1);
}

$row = DB::first(
    'INSERT INTO admins (name, email, role, password_hash, status) VALUES (:n, :e, :r, :h, \'active\')
     ON CONFLICT ((LOWER(email))) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role,
        password_hash = EXCLUDED.password_hash, status = \'active\', token_version = admins.token_version + 1
     RETURNING id, (xmax = 0) AS inserted',
    ['n' => $in['name'], 'e' => $in['email'], 'r' => $in['role'], 'h' => password_hash($in['password'], PASSWORD_DEFAULT)]
);
Audit::log($row['inserted'] ? 'create' : 'password_reset', 'admin', (int) $row['id'], null, ['via' => 'cli', 'email' => $in['email'], 'role' => $in['role']], null);
echo ($row['inserted'] ? 'Created' : 'Updated') . " {$in['role']} account for {$in['email']} (id {$row['id']}).\n";
