<?php
declare(strict_types=1);

/**
 * Server-side validation.
 *
 *   $clean = Validator::validate($input, [
 *       'email'  => 'required|email|max:190',
 *       'amount' => 'required|money|min:1',
 *       'status' => 'nullable|in:draft,active',
 *   ]);
 *
 * Returns only the declared fields (trimmed and cast). Throws ApiException (422) on failure.
 * Use 'sometimes' to skip a rule set when the key is absent (partial updates).
 */
final class Validator
{
    public static function validate(array $data, array $rules, bool $partial = false): array
    {
        $clean = [];
        $errors = [];

        foreach ($rules as $field => $ruleString) {
            $rules_ = is_array($ruleString) ? $ruleString : explode('|', $ruleString);
            $present = array_key_exists($field, $data);
            if (($partial || in_array('sometimes', $rules_, true)) && !$present) {
                continue;
            }
            $value = $data[$field] ?? null;
            if (is_string($value)) {
                $value = trim($value);
            }
            $isEmpty = $value === null || $value === '' || (is_array($value) && !$value);

            if (in_array('required', $rules_, true) && $isEmpty) {
                $errors[$field] = self::label($field) . ' is required.';
                continue;
            }
            if ($isEmpty) {
                if (in_array('boolean', $rules_, true) && $present) {
                    $clean[$field] = false;
                } else {
                    $clean[$field] = in_array('array', $rules_, true) ? [] : null;
                }
                continue;
            }

            foreach ($rules_ as $rule) {
                [$name, $arg] = array_pad(explode(':', $rule, 2), 2, null);
                $err = self::check($name, $arg, $value, $field);
                if ($err !== null) {
                    $errors[$field] = $err;
                    break;
                }
            }
            if (!isset($errors[$field])) {
                $clean[$field] = $value;
            }
        }

        if ($errors) {
            throw new ApiException('Please correct the highlighted fields.', 422, $errors);
        }
        return $clean;
    }

    private static function check(string $rule, ?string $arg, mixed &$value, string $field): ?string
    {
        $label = self::label($field);
        switch ($rule) {
            case 'required':
            case 'nullable':
            case 'sometimes':
                return null;
            case 'string':
                if (!is_scalar($value)) {
                    return "{$label} must be text.";
                }
                $value = (string) $value;
                return null;
            case 'html':
                // Plain text with paragraphs only: strip tags to prevent stored XSS.
                $value = trim(strip_tags((string) $value));
                return null;
            case 'email':
                $value = strtolower((string) $value);
                return filter_var($value, FILTER_VALIDATE_EMAIL) ? null : "{$label} must be a valid email address.";
            case 'url':
                if (!filter_var($value, FILTER_VALIDATE_URL) || !preg_match('#^https?://#i', (string) $value)) {
                    return "{$label} must be a valid http(s) URL.";
                }
                return null;
            case 'integer':
                if (filter_var($value, FILTER_VALIDATE_INT) === false) {
                    return "{$label} must be a whole number.";
                }
                $value = (int) $value;
                return null;
            case 'numeric':
                if (!is_numeric($value)) {
                    return "{$label} must be a number.";
                }
                return null;
            case 'money':
                $s = is_float($value) ? number_format($value, 2, '.', '') : trim((string) $value);
                if (!preg_match('/^\d{1,12}(\.\d{1,2})?$/', $s)) {
                    return "{$label} must be a valid amount with up to 2 decimals.";
                }
                $value = $s; // keep as string: never use floats for money
                return null;
            case 'boolean':
                $b = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                if ($b === null) {
                    return "{$label} must be true or false.";
                }
                $value = $b;
                return null;
            case 'date':
                $d = DateTime::createFromFormat('Y-m-d', substr((string) $value, 0, 10));
                if (!$d || $d->format('Y-m-d') !== substr((string) $value, 0, 10)) {
                    return "{$label} must be a date (YYYY-MM-DD).";
                }
                $value = substr((string) $value, 0, 10);
                return null;
            case 'datetime':
                try {
                    $value = (new DateTimeImmutable((string) $value))->format(DATE_ATOM);
                } catch (Throwable) {
                    return "{$label} must be a valid date and time.";
                }
                return null;
            case 'in':
                $allowed = explode(',', (string) $arg);
                return in_array((string) $value, $allowed, true) ? null : "{$label} must be one of: " . implode(', ', $allowed) . '.';
            case 'max':
                // String length limit. Use 'maxval' for numeric limits.
                return mb_strlen((string) $value) > (int) $arg ? "{$label} must not exceed {$arg} characters." : null;
            case 'min':
                if (is_numeric($value)) {
                    return (float) $value < (float) $arg ? "{$label} must be at least {$arg}." : null;
                }
                return mb_strlen((string) $value) < (int) $arg ? "{$label} must be at least {$arg} characters." : null;
            case 'minlen':
                return mb_strlen((string) $value) < (int) $arg ? "{$label} must be at least {$arg} characters." : null;
            case 'maxval':
                return (float) $value > (float) $arg ? "{$label} must not exceed {$arg}." : null;
            case 'country':
                $value = strtoupper((string) $value);
                return preg_match('/^[A-Z]{2}$/', $value) ? null : "{$label} must be a 2-letter country code.";
            case 'currency':
                $value = strtoupper((string) $value);
                return preg_match('/^[A-Z]{3}$/', $value) ? null : "{$label} must be a 3-letter currency code.";
            case 'phone':
                return preg_match('/^[0-9+()\-\s.]{6,30}$/', (string) $value) ? null : "{$label} must be a valid phone number.";
            case 'array':
                if (!is_array($value)) {
                    return "{$label} must be a list.";
                }
                $value = array_values(array_map(fn($v) => is_string($v) ? mb_substr(trim(strip_tags($v)), 0, 100) : $v, $value));
                return null;
            case 'password':
                $v = (string) $value;
                if (strlen($v) < 10 || !preg_match('/[A-Z]/', $v) || !preg_match('/[a-z]/', $v) || !preg_match('/\d/', $v)) {
                    return "{$label} must be at least 10 characters and include upper-case, lower-case letters and a number.";
                }
                return null;
            case 'slug':
                $value = strtolower((string) $value);
                return preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $value) ? null : "{$label} may contain only lowercase letters, numbers and hyphens.";
            case 'media':
                // Uploaded file URL (from /uploads/image) or an external https image URL.
                $v = (string) $value;
                if (str_starts_with($v, '/') || filter_var($v, FILTER_VALIDATE_URL)) {
                    return preg_match('#^(https?://|/)#i', $v) ? null : "{$label} must be an http(s) URL.";
                }
                return "{$label} must be a valid image URL.";
            default:
                throw new LogicException("Unknown validation rule: {$rule}");
        }
    }

    private static function label(string $field): string
    {
        return ucfirst(str_replace('_', ' ', $field));
    }
}
