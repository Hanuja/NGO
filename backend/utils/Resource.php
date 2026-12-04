<?php
declare(strict_types=1);

/**
 * Generic, configuration-driven CRUD controller used by content resources
 * (campaigns, programs, news, impact stories, testimonials, categories).
 *
 * Public visitors only see rows that match 'public_where'. Requests carrying an admin
 * token with the resource permission see everything and may create/update/delete.
 */
final class Resource
{
    private array $c;

    public function __construct(array $config)
    {
        $this->c = $config + [
            'alias'        => 't',
            'select'       => null,
            'from'         => null,
            'searchable'   => [],
            'filters'      => [],          // query param => column (with alias)
            'bool_filters' => [],
            'sortable'     => ['created_at' => 'created_at'],
            'default_sort' => 'created_at DESC',
            'public_where' => null,
            'scope'        => null,        // fn(bool $isAdmin, string $context): ?string extra WHERE for index/find
            'slug_from'    => null,
            'json'         => [],
            'permission'   => 'content',
            'entity'       => $config['table'],
            'transform'    => null,
            'before_save'  => null,
            'per_page'     => 12,
        ];
    }

    public static function make(array $config): self
    {
        return new self($config);
    }

    private function base(): string
    {
        $a = $this->c['alias'];
        $select = $this->c['select'] ?? "{$a}.*";
        $from = $this->c['from'] ?? "{$this->c['table']} {$a}";
        return "SELECT {$select} FROM {$from}";
    }

    private function isAdmin(): bool
    {
        return Auth::can($this->c['permission']);
    }

    private function present(array $row): array
    {
        $row = decode_json_fields($row, $this->c['json']);
        if (is_callable($this->c['transform'])) {
            $row = ($this->c['transform'])($row, $this->isAdmin());
        }
        return $row;
    }

    public function index(): never
    {
        Request::requireMethod('GET');
        $a = $this->c['alias'];
        [$page, $perPage, $offset] = pagination_params($this->c['per_page']);
        $where = [];
        $params = [];

        if (!$this->isAdmin() && $this->c['public_where']) {
            $where[] = $this->c['public_where'];
        }
        if (is_callable($this->c['scope']) && ($scope = ($this->c['scope'])($this->isAdmin(), 'index'))) {
            $where[] = $scope;
        }
        $q = (string) Request::query('search', Request::query('q', ''));
        if ($q !== '' && $this->c['searchable']) {
            $parts = [];
            foreach ($this->c['searchable'] as $i => $col) {
                $parts[] = "{$col} ILIKE :q{$i}";
                $params["q{$i}"] = '%' . str_replace(['%', '_'], ['\%', '\_'], mb_substr($q, 0, 100)) . '%';
            }
            $where[] = '(' . implode(' OR ', $parts) . ')';
        }
        foreach ($this->c['filters'] as $param => $col) {
            $v = Request::query($param);
            if ($v !== null && $v !== '' && $v !== 'all') {
                $key = 'f_' . preg_replace('/\W/', '_', $param);
                $where[] = "{$col} = :{$key}";
                $params[$key] = ctype_digit((string) $v) && str_ends_with($param, '_id') ? (int) $v : (string) $v;
            }
        }
        foreach ($this->c['bool_filters'] as $param => $col) {
            $v = Request::query($param);
            if ($v !== null && $v !== '') {
                $where[] = "{$col} = :b_{$param}";
                $params["b_{$param}"] = filter_var($v, FILTER_VALIDATE_BOOLEAN);
            }
        }
        $whereSql = $where ? ' WHERE ' . implode(' AND ', $where) : '';

        $sortKey = (string) Request::query('sort', '');
        $dir = strtolower((string) Request::query('order', 'desc')) === 'asc' ? 'ASC' : 'DESC';
        $orderSql = isset($this->c['sortable'][$sortKey])
            ? "{$this->c['sortable'][$sortKey]} {$dir} NULLS LAST, {$a}.id DESC"
            : $this->c['default_sort'];

        $from = $this->c['from'] ?? "{$this->c['table']} {$a}";
        $total = (int) DB::value("SELECT COUNT(*) FROM {$from}{$whereSql}", $params);
        $rows = DB::all("{$this->base()}{$whereSql} ORDER BY {$orderSql} LIMIT {$perPage} OFFSET {$offset}", $params);

        Response::success(array_map([$this, 'present'], $rows), 'Data retrieved successfully', 200, pagination_meta($total, $page, $perPage));
    }

    public function find(int|string $idOrSlug): ?array
    {
        $a = $this->c['alias'];
        $isId = is_int($idOrSlug) || ctype_digit((string) $idOrSlug);
        $where = $isId ? "{$a}.id = :v" : "{$a}.slug = :v";
        if (!$this->isAdmin() && $this->c['public_where']) {
            $where .= ' AND ' . $this->c['public_where'];
        }
        if (is_callable($this->c['scope']) && ($scope = ($this->c['scope'])($this->isAdmin(), 'find'))) {
            $where .= ' AND ' . $scope;
        }
        $row = DB::first("{$this->base()} WHERE {$where} LIMIT 1", ['v' => $isId ? (int) $idOrSlug : (string) $idOrSlug]);
        return $row ? $this->present($row) : null;
    }

    public function show(): never
    {
        Request::requireMethod('GET');
        $key = Request::query('id') ?? Request::query('slug');
        if ($key === null || $key === '' || (!ctype_digit((string) $key) && !preg_match('/^[a-z0-9-]{1,240}$/', (string) $key))) {
            throw new ApiException("An 'id' or 'slug' parameter is required.", 400);
        }
        $row = $this->find($key);
        if (!$row) {
            throw new ApiException(ucfirst(str_replace('_', ' ', $this->c['entity'])) . ' not found.', 404);
        }
        Response::success($row, 'Data retrieved successfully');
    }

    public function create(): never
    {
        Request::requireMethod('POST');
        $admin = Auth::require($this->c['permission']);
        $data = Validator::validate(Request::body(), $this->c['rules']);
        $data = $this->prepare($data, null, $admin);

        $row = DB::transaction(function () use ($data) {
            $row = DB::insert($this->c['table'], $data);
            Audit::log('create', $this->c['entity'], (int) $row['id'], null, $row);
            return $row;
        });
        Response::success($this->find((int) $row['id']), ucfirst(str_replace('_', ' ', $this->c['entity'])) . ' created successfully', 201);
    }

    public function update(): never
    {
        Request::requireMethod('PUT', 'PATCH', 'POST');
        $admin = Auth::require($this->c['permission']);
        $id = Request::requireId();
        $existing = DB::first("SELECT * FROM {$this->c['table']} WHERE id = :id", ['id' => $id]);
        if (!$existing) {
            throw new ApiException(ucfirst(str_replace('_', ' ', $this->c['entity'])) . ' not found.', 404);
        }
        $data = Validator::validate(Request::body(), $this->c['rules'], true);
        $data = $this->prepare($data, $existing, $admin);

        DB::transaction(function () use ($id, $data, $existing) {
            $row = DB::update($this->c['table'], $data, $id);
            [$old, $new] = Audit::diff($existing, $row);
            Audit::log('update', $this->c['entity'], $id, $old, $new);
        });
        Response::success($this->find($id), ucfirst(str_replace('_', ' ', $this->c['entity'])) . ' updated successfully');
    }

    public function delete(): never
    {
        Request::requireMethod('DELETE', 'POST');
        Auth::require($this->c['permission']);
        $id = Request::requireId();
        $existing = DB::first("SELECT * FROM {$this->c['table']} WHERE id = :id", ['id' => $id]);
        if (!$existing) {
            throw new ApiException(ucfirst(str_replace('_', ' ', $this->c['entity'])) . ' not found.', 404);
        }
        DB::transaction(function () use ($id, $existing) {
            DB::delete($this->c['table'], $id);
            Audit::log('delete', $this->c['entity'], $id, $existing, null);
        });
        Response::success(['id' => $id], ucfirst(str_replace('_', ' ', $this->c['entity'])) . ' deleted successfully');
    }

    private function prepare(array $data, ?array $existing, array $admin): array
    {
        foreach ($this->c['json'] as $f) {
            if (array_key_exists($f, $data)) {
                $data[$f] = json_encode($data[$f] ?? [], JSON_UNESCAPED_UNICODE);
            }
        }
        if ($this->c['slug_from']) {
            $id = $existing ? (int) $existing['id'] : null;
            if (!empty($data['slug'])) {
                $data['slug'] = unique_slug($this->c['table'], $data['slug'], $id);
            } elseif (!$existing && !empty($data[$this->c['slug_from']])) {
                $data['slug'] = unique_slug($this->c['table'], $data[$this->c['slug_from']]);
            } else {
                unset($data['slug']);
            }
        }
        if (is_callable($this->c['before_save'])) {
            $data = ($this->c['before_save'])($data, $existing, $admin);
        }
        return $data;
    }
}
