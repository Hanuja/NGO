<?php
declare(strict_types=1);

/**
 * Organisation payment and donation details entered by authorised administrators.
 * Nothing here is seeded: every value must be supplied and verified by the organisation.
 * Public visitors only see the record when it is published, and only bank accounts
 * that are both active and marked "show publicly".
 */
final class OrganizationService
{
    private const METHODS = ['Card payment (PayHere)', 'Bank transfer', 'Cheque', 'Cash at office', 'Mobile wallet'];

    /** Full record for administrators. */
    public static function admin(): array
    {
        $org = DB::first('SELECT * FROM organization_details WHERE singleton = TRUE');
        $accounts = $org ? DB::all(
            'SELECT * FROM organization_bank_accounts WHERE organization_details_id = :id ORDER BY sort_order, id',
            ['id' => (int) $org['id']]
        ) : [];
        return [
            'details'          => $org ? decode_json_fields($org, ['accepted_methods']) : null,
            'bank_accounts'    => $accounts,
            'method_options'   => self::METHODS,
        ];
    }

    /** Published details for the public donation page, or null when nothing is published. */
    public static function public(): ?array
    {
        $org = DB::first('SELECT * FROM organization_details WHERE singleton = TRUE AND is_published = TRUE');
        if (!$org) {
            return null;
        }
        $org = decode_json_fields($org, ['accepted_methods']);
        $accounts = DB::all(
            'SELECT bank_name, branch, account_holder, account_number, swift_code, currency
             FROM organization_bank_accounts
             WHERE organization_details_id = :id AND is_active = TRUE AND show_publicly = TRUE
             ORDER BY sort_order, id',
            ['id' => (int) $org['id']]
        );
        return [
            'legal_name'            => $org['legal_name'],
            'registered_name'       => $org['registered_name'],
            'registration_number'   => $org['registration_number'],
            'address'               => $org['address'],
            'official_email'        => $org['official_email'],
            'contact_number'        => $org['contact_number'],
            'accepted_methods'      => $org['accepted_methods'],
            'donation_instructions' => $org['donation_instructions'],
            'bank_accounts'         => $accounts,
            'updated_at'            => $org['updated_at'],
        ];
    }

    public static function save(array $input, array $admin): array
    {
        $d = Validator::validate($input, [
            'legal_name'            => 'nullable|string|max:200',
            'registered_name'       => 'nullable|string|max:200',
            'registration_number'   => 'nullable|string|max:100',
            'address'               => 'nullable|html|max:500',
            'official_email'        => 'nullable|email|max:190',
            'contact_number'        => 'nullable|phone',
            'accepted_methods'      => 'nullable|array',
            'donation_instructions' => 'nullable|html|max:3000',
            'is_published'          => 'required|boolean',
            'bank_accounts'         => 'nullable|array',
        ]);

        $errors = [];
        $methods = array_values(array_unique(array_filter(array_map('strval', $d['accepted_methods'] ?? []))));
        foreach ($methods as $m) {
            if (!in_array($m, self::METHODS, true)) {
                $errors['accepted_methods'] = 'Choose payment methods from the list.';
            }
        }
        $accounts = [];
        foreach (($input['bank_accounts'] ?? []) as $i => $acc) {
            if (!is_array($acc)) {
                $errors["bank_accounts.{$i}"] = 'Invalid bank account.';
                continue;
            }
            try {
                $a = Validator::validate($acc, [
                    'id'             => 'nullable|integer',
                    'bank_name'      => 'required|string|max:150',
                    'branch'         => 'nullable|string|max:150',
                    'account_holder' => 'required|string|max:200',
                    'account_number' => 'required|string|max:60',
                    'swift_code'     => 'nullable|string|max:20',
                    'currency'       => 'nullable|in:LKR,USD',
                    'is_active'      => 'nullable|boolean',
                    'show_publicly'  => 'nullable|boolean',
                ]);
            } catch (ApiException $e) {
                foreach ($e->errors ?? [] as $k => $msg) {
                    $errors["bank_accounts.{$i}.{$k}"] = $msg;
                }
                continue;
            }
            $a['account_number'] = trim($a['account_number']);
            if (!preg_match('/^[A-Za-z0-9][A-Za-z0-9 \-]{3,58}$/', $a['account_number'])) {
                $errors["bank_accounts.{$i}.account_number"] = 'Account number may contain only letters, numbers, spaces and hyphens.';
            }
            if (!empty($a['swift_code'])) {
                $a['swift_code'] = strtoupper(trim($a['swift_code']));
                if (!preg_match('/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/', $a['swift_code'])) {
                    $errors["bank_accounts.{$i}.swift_code"] = 'SWIFT/BIC must be 8 or 11 characters.';
                }
            }
            $a['sort_order'] = $i;
            $accounts[] = $a;
        }
        if ($d['is_published']) {
            if (empty($d['legal_name'])) {
                $errors['legal_name'] = 'Enter the organisation legal name before publishing.';
            }
            if (empty($d['official_email']) && empty($d['contact_number'])) {
                $errors['official_email'] = 'Add an official email or contact number before publishing.';
            }
        }
        if ($errors) {
            throw new ApiException('Please correct the highlighted fields.', 422, $errors);
        }

        $syncAccounts = array_key_exists('bank_accounts', $input);
        DB::transaction(function () use ($d, $methods, $accounts, $admin, $syncAccounts) {
            $before = self::admin();
            $row = [
                'legal_name'            => $d['legal_name'] ?: null,
                'registered_name'       => $d['registered_name'] ?: null,
                'registration_number'   => $d['registration_number'] ?: null,
                'address'               => $d['address'] ?: null,
                'official_email'        => $d['official_email'] ?: null,
                'contact_number'        => $d['contact_number'] ?: null,
                'accepted_methods'      => json_encode($methods, JSON_UNESCAPED_UNICODE),
                'donation_instructions' => $d['donation_instructions'] ?: null,
                'is_published'          => (bool) $d['is_published'],
                'updated_by'            => (int) $admin['id'],
            ];
            $org = DB::first('SELECT id FROM organization_details WHERE singleton = TRUE FOR UPDATE');
            $orgId = $org ? (int) DB::update('organization_details', $row, (int) $org['id'])['id'] : (int) DB::insert('organization_details', $row)['id'];

            if ($syncAccounts) {
            $keep = [];
            foreach ($accounts as $a) {
                $data = [
                    'bank_name'      => $a['bank_name'],
                    'branch'         => $a['branch'] ?: null,
                    'account_holder' => $a['account_holder'],
                    'account_number' => $a['account_number'],
                    'swift_code'     => $a['swift_code'] ?: null,
                    'currency'       => $a['currency'] ?: 'LKR',
                    'is_active'      => $a['is_active'] ?? true,
                    'show_publicly'  => $a['show_publicly'] ?? false,
                    'sort_order'     => $a['sort_order'],
                ];
                $existing = !empty($a['id']) ? DB::first(
                    'SELECT id FROM organization_bank_accounts WHERE id = :id AND organization_details_id = :org',
                    ['id' => (int) $a['id'], 'org' => $orgId]
                ) : null;
                $keep[] = $existing
                    ? (int) DB::update('organization_bank_accounts', $data, (int) $existing['id'])['id']
                    : (int) DB::insert('organization_bank_accounts', $data + ['organization_details_id' => $orgId])['id'];
            }
            $params = ['org' => $orgId];
            $notIn = '';
            if ($keep) {
                $notIn = ' AND id NOT IN (' . implode(',', array_map('intval', $keep)) . ')';
            }
            DB::run("DELETE FROM organization_bank_accounts WHERE organization_details_id = :org{$notIn}", $params);
            }

            $after = self::admin();
            Audit::log('update', 'organization_details', $orgId, self::auditView($before), self::auditView($after));
        });

        return self::admin();
    }

    /** Audit copy with account numbers masked. */
    private static function auditView(array $state): array
    {
        $accounts = array_map(static function (array $a): array {
            $n = (string) $a['account_number'];
            $a['account_number'] = str_repeat('•', max(0, mb_strlen($n) - 4)) . mb_substr($n, -4);
            return array_intersect_key($a, array_flip(['id', 'bank_name', 'branch', 'account_holder', 'account_number', 'swift_code', 'currency', 'is_active', 'show_publicly']));
        }, $state['bank_accounts']);
        $details = $state['details'] ? array_diff_key($state['details'], array_flip(['created_at', 'updated_at', 'singleton'])) : null;
        return ['details' => $details, 'bank_accounts' => $accounts];
    }
}
