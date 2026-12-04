<?php
declare(strict_types=1);

/** Resource definitions shared by the endpoint files. */
final class Resources
{
    public static function campaigns(): Resource
    {
        return Resource::make([
            'table'  => 'campaigns',
            'entity' => 'campaign',
            'alias'  => 'c',
            'select' => 'c.*, cc.name AS category_name, cc.slug AS category_slug, cc.color AS category_color, cc.icon AS category_icon,
                         COALESCE(t.raised_amount, 0) AS raised_amount, COALESCE(t.raised_base, 0) AS raised_base,
                         COALESCE(t.donation_count, 0) AS donation_count,
                         COALESCE(t.donor_count, 0) AS donor_count',
            'from'   => 'campaigns c
                         LEFT JOIN campaign_categories cc ON cc.id = c.category_id
                         LEFT JOIN v_campaign_totals t ON t.campaign_id = c.id',
            'searchable'   => ['c.title', 'c.summary', 'c.location', 'c.slug'],
            'filters'      => ['status' => 'c.status', 'category_id' => 'c.category_id', 'category' => 'cc.slug', 'currency' => 'c.currency'],
            'bool_filters' => ['featured' => 'c.is_featured'],
            'sortable'     => ['created_at' => 'c.created_at', 'title' => 'c.title', 'goal_amount' => 'c.goal_amount', 'raised' => 'raised_amount', 'end_date' => 'c.end_date'],
            'default_sort' => 'c.is_featured DESC, c.created_at DESC',
            // Public: active, paused and completed campaigns. Drafts, archived and deleted are hidden.
            'public_where' => "c.status IN ('active', 'paused', 'completed')",
            // Soft-deleted campaigns are never public; admins see them only with ?deleted=1.
            'scope' => fn(bool $isAdmin, string $context): ?string => match (true) {
                !$isAdmin => 'c.deleted_at IS NULL',
                $context === 'find' => null,
                Request::query('deleted') === '1' => 'c.deleted_at IS NOT NULL',
                default => 'c.deleted_at IS NULL',
            },
            'slug_from'    => 'title',
            'rules' => [
                'title'       => 'required|string|max:200',
                'slug'        => 'nullable|slug|max:220',
                'category_id' => 'nullable|integer',
                'summary'     => 'nullable|html|max:500',
                'description' => 'nullable|html|max:20000',
                'image_url'   => 'nullable|media|max:500',
                'goal_amount' => 'required|money',
                'currency'    => 'nullable|in:LKR,USD',
                'location'    => 'nullable|string|max:200',
                'start_date'  => 'nullable|date',
                'end_date'    => 'nullable|date',
                'status'      => 'required|in:draft,active,paused,completed,archived',
                'is_featured' => 'nullable|boolean',
            ],
            'before_save' => function (array $d, ?array $existing, array $admin): array {
                if ($existing && $existing['deleted_at'] !== null) {
                    throw new ApiException('This campaign has been deleted. Restore it before editing.', 409);
                }
                if (!$existing) {
                    $d['created_by'] = (int) $admin['id'];
                    $d['currency'] = $d['currency'] ?? 'LKR';
                }
                if ($existing && isset($d['currency']) && $d['currency'] !== $existing['currency']
                    && DB::value('SELECT 1 FROM donations WHERE campaign_id = :id LIMIT 1', ['id' => (int) $existing['id']])) {
                    throw new ApiException('Please correct the highlighted fields.', 422, ['currency' => 'The currency cannot change after donations have been made.']);
                }
                $status = $d['status'] ?? $existing['status'] ?? 'draft';
                $goal = $d['goal_amount'] ?? $existing['goal_amount'] ?? '0';
                if ($status === 'active' && bccomp_safe((string) $goal, '0') <= 0) {
                    throw new ApiException('Please correct the highlighted fields.', 422, ['goal_amount' => 'Set a target amount before publishing the campaign.']);
                }
                if (array_key_exists('currency', $d) && $d['currency'] === null) {
                    unset($d['currency']);
                }
                if (array_key_exists('is_featured', $d)) {
                    $d['is_featured'] = (bool) $d['is_featured'];
                }
                $start = $d['start_date'] ?? $existing['start_date'] ?? null;
                $end = $d['end_date'] ?? $existing['end_date'] ?? null;
                if ($start && $end && $end < $start) {
                    throw new ApiException('Please correct the highlighted fields.', 422, ['end_date' => 'End date must be on or after the start date.']);
                }
                if (!empty($d['category_id']) && !DB::value('SELECT 1 FROM campaign_categories WHERE id = :id', ['id' => $d['category_id']])) {
                    throw new ApiException('Please correct the highlighted fields.', 422, ['category_id' => 'Selected category does not exist.']);
                }
                return $d;
            },
            'transform' => function (array $r, bool $isAdmin = false): array {
                $demoRaised = (float) (DB::value(
                    "SELECT COALESCE(SUM(amount),0) FROM demo_donations WHERE campaign_id = :cid AND status = 'completed_demo'",
                    ['cid' => $r['id']]
                ) ?: 0);
                if ($demoRaised > 0) {
                    $r['raised_amount'] = bcadd((string) $r['raised_amount'], (string) $demoRaised, 2);
                }
                $r = $r + CampaignService::progress((string) $r['goal_amount'], (string) $r['raised_amount']);
                $r['progress'] = $r['display_percentage'];
                $r['base_currency'] = config('base_currency');
                $r['accepting_donations'] = $r['status'] === 'active' && $r['deleted_at'] === null
                    && ($r['end_date'] === null || $r['end_date'] >= date('Y-m-d'));
                if (!$isAdmin) {
                    unset($r['created_by'], $r['deleted_at'], $r['raised_base']);
                }
                return $r;
            },
        ]);
    }

    public static function programs(): Resource
    {
        return Resource::make([
            'table'  => 'programs',
            'entity' => 'program',
            'alias'  => 'p',
            'select' => 'p.*, cc.name AS category_name, cc.slug AS category_slug, cc.color AS category_color, cc.icon AS category_icon',
            'from'   => 'programs p LEFT JOIN campaign_categories cc ON cc.id = p.category_id',
            'searchable'   => ['p.title', 'p.summary', 'p.location'],
            'filters'      => ['status' => 'p.status', 'category_id' => 'p.category_id'],
            'bool_filters' => ['featured' => 'p.is_featured'],
            'sortable'     => ['created_at' => 'p.created_at', 'title' => 'p.title', 'sort_order' => 'p.sort_order'],
            'default_sort' => 'p.sort_order ASC, p.created_at DESC',
            'public_where' => "p.status = 'active'",
            'slug_from'    => 'title',
            'rules' => [
                'title'               => 'required|string|max:200',
                'slug'                => 'nullable|slug|max:220',
                'category_id'         => 'nullable|integer',
                'summary'             => 'nullable|html|max:500',
                'description'         => 'nullable|html|max:20000',
                'image_url'           => 'nullable|media|max:500',
                'icon'                => 'nullable|string|max:60',
                'location'            => 'nullable|string|max:200',
                'beneficiaries_count' => 'nullable|integer|min:0',
                'status'              => 'required|in:active,inactive',
                'is_featured'         => 'nullable|boolean',
                'sort_order'          => 'nullable|integer',
            ],
            'before_save' => function (array $d): array {
                if (array_key_exists('sort_order', $d) && $d['sort_order'] === null) {
                    $d['sort_order'] = 0;
                }
                if (array_key_exists('is_featured', $d)) {
                    $d['is_featured'] = (bool) $d['is_featured'];
                }
                return $d;
            },
        ]);
    }

    public static function news(): Resource
    {
        return Resource::make([
            'table'  => 'news',
            'entity' => 'news article',
            'alias'  => 'n',
            'searchable'   => ['n.title', 'n.excerpt', 'n.category'],
            'filters'      => ['status' => 'n.status', 'category' => 'n.category'],
            'bool_filters' => ['featured' => 'n.is_featured'],
            'sortable'     => ['published_at' => 'n.published_at', 'title' => 'n.title', 'created_at' => 'n.created_at'],
            'default_sort' => 'n.published_at DESC NULLS LAST, n.created_at DESC',
            'public_where' => "n.status = 'published' AND n.published_at <= NOW()",
            'slug_from'    => 'title',
            'per_page'     => 9,
            'rules' => [
                'title'        => 'required|string|max:220',
                'slug'         => 'nullable|slug|max:240',
                'excerpt'      => 'nullable|html|max:500',
                'content'      => 'nullable|html|max:50000',
                'image_url'    => 'nullable|media|max:500',
                'category'     => 'nullable|string|max:80',
                'author'       => 'nullable|string|max:150',
                'status'       => 'required|in:draft,published',
                'is_featured'  => 'nullable|boolean',
                'published_at' => 'nullable|datetime',
            ],
            'before_save' => self::publishing(...),
        ]);
    }

    public static function impact(): Resource
    {
        return Resource::make([
            'table'  => 'impact_stories',
            'entity' => 'impact story',
            'alias'  => 's',
            'select' => 's.*, p.title AS program_title, p.slug AS program_slug',
            'from'   => 'impact_stories s LEFT JOIN programs p ON p.id = s.program_id',
            'searchable'   => ['s.title', 's.summary', 's.location', 's.beneficiary_name'],
            'filters'      => ['status' => 's.status', 'program_id' => 's.program_id'],
            'bool_filters' => ['featured' => 's.is_featured'],
            'sortable'     => ['published_at' => 's.published_at', 'title' => 's.title', 'created_at' => 's.created_at'],
            'default_sort' => 's.is_featured DESC, s.published_at DESC NULLS LAST',
            'public_where' => "s.status = 'published' AND s.published_at <= NOW()",
            'slug_from'    => 'title',
            'per_page'     => 9,
            'rules' => [
                'title'            => 'required|string|max:220',
                'slug'             => 'nullable|slug|max:240',
                'program_id'       => 'nullable|integer',
                'summary'          => 'nullable|html|max:500',
                'content'          => 'nullable|html|max:50000',
                'image_url'        => 'nullable|media|max:500',
                'beneficiary_name' => 'nullable|string|max:150',
                'location'         => 'nullable|string|max:200',
                'status'           => 'required|in:draft,published',
                'is_featured'      => 'nullable|boolean',
                'published_at'     => 'nullable|datetime',
            ],
            'before_save' => self::publishing(...),
        ]);
    }

    public static function testimonials(): Resource
    {
        return Resource::make([
            'table'  => 'testimonials',
            'entity' => 'testimonial',
            'alias'  => 't',
            'searchable'   => ['t.name', 't.role', 't.quote'],
            'filters'      => ['status' => 't.status'],
            'sortable'     => ['sort_order' => 't.sort_order', 'created_at' => 't.created_at'],
            'default_sort' => 't.sort_order ASC, t.created_at DESC',
            'public_where' => "t.status = 'published'",
            'rules' => [
                'name'       => 'required|string|max:150',
                'role'       => 'nullable|string|max:150',
                'quote'      => 'required|html|max:1500',
                'avatar_url' => 'nullable|media|max:500',
                'rating'     => 'nullable|integer|min:1|maxval:5',
                'status'     => 'required|in:draft,published',
                'sort_order' => 'nullable|integer',
            ],
            'before_save' => function (array $d): array {
                if (array_key_exists('sort_order', $d) && $d['sort_order'] === null) {
                    $d['sort_order'] = 0;
                }
                return $d;
            },
        ]);
    }

    public static function categories(): Resource
    {
        return Resource::make([
            'table'  => 'campaign_categories',
            'entity' => 'category',
            'alias'  => 'k',
            'searchable'   => ['k.name'],
            'sortable'     => ['sort_order' => 'k.sort_order', 'name' => 'k.name'],
            'default_sort' => 'k.sort_order ASC, k.name ASC',
            'public_where' => 'k.is_active = TRUE',
            'slug_from'    => 'name',
            'per_page'     => 50,
            'rules' => [
                'name'        => 'required|string|max:120',
                'slug'        => 'nullable|slug|max:140',
                'description' => 'nullable|html|max:1000',
                'icon'        => 'nullable|string|max:60',
                'color'       => 'nullable|string|max:20',
                'sort_order'  => 'nullable|integer',
                'is_active'   => 'nullable|boolean',
            ],
        ]);
    }

    /** Sets published_at automatically when content is published without a date. */
    private static function publishing(array $d, ?array $existing): array
    {
        $status = $d['status'] ?? $existing['status'] ?? 'draft';
        if ($status === 'published' && empty($d['published_at']) && empty($existing['published_at'])) {
            $d['published_at'] = now_iso();
        }
        if (array_key_exists('published_at', $d) && $d['published_at'] === null && $status === 'published') {
            $d['published_at'] = $existing['published_at'] ?? now_iso();
        }
        if (array_key_exists('is_featured', $d)) {
            $d['is_featured'] = (bool) $d['is_featured'];
        }
        return $d;
    }
}
