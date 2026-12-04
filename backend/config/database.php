<?php
declare(strict_types=1);

/**
 * PostgreSQL connection (PDO) and small query helpers.
 * Every query uses prepared statements with bound parameters.
 */
final class DB
{
    private static ?PDO $pdo = null;

    public static function pdo(): PDO
    {
        if (self::$pdo instanceof PDO) {
            return self::$pdo;
        }
        if (!extension_loaded('pdo_pgsql')) {
            throw new ApiException('The pdo_pgsql PHP extension is not enabled. Enable it in php.ini (extension=pdo_pgsql) and restart Apache.', 500);
        }
        $dsn = sprintf(
            'pgsql:host=%s;port=%s;dbname=%s;options=\'--client_encoding=UTF8\'',
            Env::get('DB_HOST', '127.0.0.1'),
            Env::get('DB_PORT', '5432'),
            Env::get('DB_NAME', 'care_protect_db')
        );
        $sslmode = Env::get('DB_SSLMODE');
        if ($sslmode) {
            $dsn .= ';sslmode=' . $sslmode;
        }
        self::$pdo = new PDO($dsn, Env::get('DB_USER', 'postgres'), Env::get('DB_PASSWORD', ''), [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
            PDO::ATTR_STRINGIFY_FETCHES  => false,
        ]);
        self::$pdo->exec("SET TIME ZONE 'UTC'");
        return self::$pdo;
    }

    public static function run(string $sql, array $params = []): PDOStatement
    {
        $stmt = self::pdo()->prepare($sql);
        foreach ($params as $key => $value) {
            $name = is_int($key) ? $key + 1 : (str_starts_with($key, ':') ? $key : ':' . $key);
            $type = match (true) {
                is_bool($value) => PDO::PARAM_BOOL,
                is_int($value)  => PDO::PARAM_INT,
                $value === null => PDO::PARAM_NULL,
                default         => PDO::PARAM_STR,
            };
            $stmt->bindValue($name, $value, $type);
        }
        $stmt->execute();
        return $stmt;
    }

    public static function all(string $sql, array $params = []): array
    {
        return self::run($sql, $params)->fetchAll();
    }

    public static function first(string $sql, array $params = []): ?array
    {
        $row = self::run($sql, $params)->fetch();
        return $row === false ? null : $row;
    }

    public static function value(string $sql, array $params = []): mixed
    {
        $v = self::run($sql, $params)->fetchColumn();
        return $v === false ? null : $v;
    }

    /** Insert a row and return it (RETURNING *). Column names come from code, never from user input. */
    public static function insert(string $table, array $data): array
    {
        self::assertIdentifier($table);
        $cols = array_keys($data);
        array_walk($cols, [self::class, 'assertIdentifier']);
        $sql = sprintf(
            'INSERT INTO %s (%s) VALUES (%s) RETURNING *',
            $table,
            implode(', ', $cols),
            implode(', ', array_map(fn($c) => ':' . $c, $cols))
        );
        return self::run($sql, $data)->fetch();
    }

    public static function update(string $table, array $data, int $id): ?array
    {
        self::assertIdentifier($table);
        if (!$data) {
            return self::first("SELECT * FROM {$table} WHERE id = :id", ['id' => $id]);
        }
        $sets = [];
        foreach (array_keys($data) as $col) {
            self::assertIdentifier($col);
            $sets[] = "{$col} = :{$col}";
        }
        $data['__id'] = $id;
        $sql = sprintf('UPDATE %s SET %s WHERE id = :__id RETURNING *', $table, implode(', ', $sets));
        $row = self::run($sql, $data)->fetch();
        return $row === false ? null : $row;
    }

    public static function delete(string $table, int $id): bool
    {
        self::assertIdentifier($table);
        return self::run("DELETE FROM {$table} WHERE id = :id", ['id' => $id])->rowCount() > 0;
    }

    /** Run a callable inside a PostgreSQL transaction (nested calls reuse the outer transaction). */
    public static function transaction(callable $fn): mixed
    {
        $pdo = self::pdo();
        if ($pdo->inTransaction()) {
            return $fn($pdo);
        }
        $pdo->beginTransaction();
        try {
            $result = $fn($pdo);
            $pdo->commit();
            return $result;
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function assertIdentifier(string $name): void
    {
        if (!preg_match('/^[a-z_][a-z0-9_]*$/', $name)) {
            throw new InvalidArgumentException('Invalid SQL identifier: ' . $name);
        }
    }
}
