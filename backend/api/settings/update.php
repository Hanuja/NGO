<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// PUT /settings/update { settings: { org_profile: {...}, exchange_rates: {...}, ... } } (admin)
Request::requireMethod('PUT', 'PATCH');
$admin = Auth::require('settings');
$settings = Request::input('settings');
if (!is_array($settings) || !$settings) {
    throw new ApiException("Provide a 'settings' object.", 422);
}

$validators = [
    'org_profile' => fn(array $v) => Validator::validate($v, [
        'name' => 'required|string|max:150', 'tagline' => 'nullable|string|max:200', 'email' => 'nullable|email|max:190',
        'phone' => 'nullable|string|max:60', 'address' => 'nullable|string|max:300', 'registration_number' => 'nullable|string|max:100',
        'mission' => 'nullable|html|max:1500', 'vision' => 'nullable|html|max:1500',
    ]),
    'social_links' => fn(array $v) => Validator::validate($v, [
        'facebook' => 'nullable|url|max:300', 'instagram' => 'nullable|url|max:300', 'linkedin' => 'nullable|url|max:300',
        'youtube' => 'nullable|url|max:300', 'x' => 'nullable|url|max:300',
    ]),
    'impact_metrics' => function (array $v): array {
        $out = [];
        foreach (array_slice(array_values($v), 0, 8) as $i => $m) {
            if (!is_array($m)) {
                throw new ApiException('Each impact metric must be an object.', 422);
            }
            $out[] = Validator::validate($m, ['label' => 'required|string|max:80', 'value' => 'required|integer|min:0', 'suffix' => 'nullable|string|max:5']);
        }
        return $out;
    },
    'donation_settings' => function (array $v): array {
        $c = Validator::validate($v, ['preset_amounts' => 'required|array', 'default_currency' => 'required|currency', 'min_amount' => 'required|money', 'max_amount' => 'required|money']);
        $c['preset_amounts'] = array_values(array_unique(array_map('intval', array_filter($c['preset_amounts'], fn($x) => is_numeric($x) && $x > 0))));
        sort($c['preset_amounts']);
        if (count($c['preset_amounts']) < 1 || count($c['preset_amounts']) > 8) {
            throw new ApiException('Please correct the highlighted fields.', 422, ['preset_amounts' => 'Provide between 1 and 8 preset amounts.']);
        }
        $c['min_amount'] = (float) $c['min_amount'];
        $c['max_amount'] = (float) $c['max_amount'];
        if ($c['max_amount'] <= $c['min_amount']) {
            throw new ApiException('Please correct the highlighted fields.', 422, ['max_amount' => 'Maximum must be greater than minimum.']);
        }
        return $c;
    },
    'exchange_rates' => function (array $v): array {
        $rates = [];
        foreach (($v['rates'] ?? []) as $code => $rate) {
            if (!preg_match('/^[A-Z]{3}$/', (string) $code) || !is_numeric($rate) || (float) $rate <= 0 || (float) $rate > 100000) {
                throw new ApiException('Please correct the highlighted fields.', 422, ['rates' => "Invalid rate for {$code}."]);
            }
            $rates[$code] = (float) $rate;
        }
        $rates[config('base_currency')] = 1;
        return ['base' => config('base_currency'), 'note' => mb_substr(strip_tags((string) ($v['note'] ?? '')), 0, 300), 'rates' => $rates, 'updated_at' => now_iso()];
    },
    'receipt_settings' => fn(array $v) => Validator::validate($v, ['signatory' => 'nullable|string|max:150', 'footer_note' => 'nullable|html|max:600', 'tax_note' => 'nullable|html|max:600']),
];

$updated = DB::transaction(function () use ($settings, $validators, $admin) {
    $out = [];
    foreach ($settings as $key => $value) {
        if (!isset($validators[$key])) {
            throw new ApiException("Unknown setting '{$key}'.", 422);
        }
        if (!is_array($value)) {
            throw new ApiException("Setting '{$key}' must be an object.", 422);
        }
        $clean = $validators[$key]($value);
        $old = DB::value('SELECT value FROM organization_settings WHERE key = :k', ['k' => $key]);
        DB::run(
            'UPDATE organization_settings SET value = CAST(:v AS JSONB), updated_by = :a WHERE key = :k',
            ['v' => json_encode($clean, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 'a' => $admin['id'], 'k' => $key]
        );
        Audit::log('settings_update', 'organization_setting', null, ['key' => $key, 'value' => json_decode((string) $old, true)], ['key' => $key, 'value' => $clean]);
        $out[$key] = $clean;
    }
    return $out;
});
Settings::forget();
Response::success($updated, 'Settings saved successfully');
