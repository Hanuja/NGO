# CARE PROTECT — REST API

Base URL: `http://localhost/ngo/backend/api`

## Conventions

Every JSON response:

```json
{ "success": true, "message": "Data retrieved successfully", "data": [], "meta": { "total": 0, "page": 1, "per_page": 12, "total_pages": 1 } }
```

Errors have `success: false`; validation errors add `errors: { field: message }`.

| Code | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 400 | Bad request or invalid webhook signature |
| 401 / 403 | Not signed in / not permitted or origin not allowed |
| 404 / 405 | Not found / wrong method |
| 409 / 410 | Conflict / expired |
| 422 | Validation failed |
| 429 | Rate limited (`Retry-After` header) |
| 500 / 502 / 503 | Server / payment provider / not configured |

**Auth:** send `Authorization: Bearer <token>` (from login). Logout or a password change revokes tokens.

**Permissions**

| Permission | super_admin | admin | finance | editor |
|---|:-:|:-:|:-:|:-:|
| dashboard | ✓ | ✓ | ✓ | ✓ |
| content | ✓ | ✓ | | ✓ |
| people (volunteers, messages, newsletter) | ✓ | ✓ | | ✓ |
| donations, refunds, reports | ✓ | ✓ | ✓ | |
| settings, audit | ✓ | ✓ | | |
| users | ✓ | | | |

`PUT` and `DELETE` may be sent as `POST` with `X-HTTP-Method-Override` if a proxy blocks them.

## Authentication

| Method | Path | Body |
|---|---|---|
| POST | `/auth/login` | `email, password` → `token, expires_at, admin, permissions` |
| POST | `/auth/logout` | — |
| GET | `/auth/profile` | — |
| PUT | `/auth/profile` | `name, email, phone?, avatar_url?, current_password?` (required to change email) |
| PUT | `/auth/profile?action=password` | `current_password, new_password, new_password_confirmation` |
| POST | `/auth/forgot-password` | `email` (same reply whether or not it exists) |
| POST | `/auth/reset-password` | `email, token, password, password_confirmation` |

## Content resources

`campaigns`, `programs`, `news`, `impact`, `testimonials`, `categories` share:

| Method | Path | Access |
|---|---|---|
| GET | `/{resource}` | Public sees published/active only. An admin token with `content` sees all |
| GET | `/{resource}/show?id=1` or `?slug=x` | Same visibility |
| POST | `/{resource}/create` | content |
| PUT | `/{resource}/update?id=1` | content (partial updates allowed) |
| DELETE | `/{resource}/delete?id=1` | content |

List parameters: `page`, `per_page` (max 100), `search`, `status`, `featured`, `sort`, `order=asc|desc`. Campaigns also accept `category` (slug) and `category_id`; impact accepts `program_id`.

**Campaign fields:** `title*`, `goal_amount*` (decimal string, must be > 0 to publish), `status*` (draft, active, paused, completed, archived), `slug` (auto-generated), `category_id`, `summary`, `description`, `image_url`, `currency` (LKR default, or USD; locked once donations exist), `location`, `start_date`, `end_date`, `is_featured`. Responses add `raised_amount` (net verified donations in the campaign currency, aggregated in SQL), `target_amount`, `percentage`, `display_percentage` (max 100), `remaining_amount`, `donation_count`, `donor_count`, `accepting_donations`.

Campaign visibility: the public sees `active`, `paused` and `completed` campaigns that are not deleted; only `active` campaigns accept donations. Extra campaign endpoints:

| Method | Path | Access |
|---|---|---|
| GET | `/campaigns/featured` | public, featured visible campaigns |
| GET | `/campaigns/summary?id=1` | public, verified fundraising summary |
| DELETE | `/campaigns/delete?id=1` | content. Campaigns with donation records are **archived and soft-deleted** (`deleted_at`), never removed |
| POST | `/campaigns/restore?id=1` | content, restores a soft-deleted campaign as a draft |
| GET | `/campaigns?deleted=1` | content, lists soft-deleted campaigns |

**Program:** `title*`, `status*` (active, inactive), `summary`, `description`, `image_url`, `icon`, `category_id`, `location`, `beneficiaries_count`, `sort_order`, `is_featured`.

**News:** `title*`, `status*` (draft, published), `excerpt`, `content`, `image_url`, `category`, `author`, `published_at`, `is_featured`.

**Impact:** `title*`, `status*`, `summary`, `content`, `image_url`, `program_id`, `beneficiary_name`, `location`, `published_at`, `is_featured`.

HTML tags are stripped from text fields.

## Donations

| Method | Path | Access |
|---|---|---|
| POST | `/donations/create` | public |
| GET | `/donations` | donations. Filters: `status, from, to, campaign_id, category_id, currency, country, frequency, search, sort, order, page`; `format=csv` |
| GET | `/donations/show?id=1` | donations (includes ledger, webhooks, emails) |
| GET | `/donations/verify?reference=CP-…` | public |
| GET | `/donations/receipt?reference=CP-…` (or `?id=` for admins) | verified donations only; PDF |
| POST | `/donations/refund?id=1` | refunds: `amount, reason` |
| POST | `/donations/resend-receipt?id=1` | donations |

**Create body:** `first_name*, last_name*, email*, country* (ISO-2), donor_type* (individual|organization), organization_name (if organization), phone, address, city (phone, address and city are required with PayHere), amount* (decimal string), currency*, frequency* (one_time|monthly), campaign_id | category (slug), message, is_anonymous, accept_terms* (true)`. Returns `reference, checkout_url, mode`.

The donor-facing `verify` response contains only a masked email and basic donation details. The reference acts as the donor's access token for status and receipt: treat it as private.

## Payments

| Method | Path | Notes |
|---|---|---|
| GET | `/payments/config` | gateway, mode, currencies, methods, recurring support, presets, `required_fields` |
| POST | `/payments/create-session` | `{ reference }`, to retry an unpaid donation (24 h) |
| GET | `/payments/verify-payment?reference=` | queries the provider if still pending |
| POST | `/payments/webhook` (`?gateway=onepay`) | signature required |
| GET | `/payments/payhere-checkout?reference=&token=` | HTML page that posts the signed form to PayHere |
| POST | `/payments/payhere-notify` | PayHere notify URL (form-encoded, `md5sig` verified) |

## Organization payment details

| Method | Path | Access |
|---|---|---|
| GET | `/organization/donation-details` | public; `null` until published. Only active bank accounts marked "show publicly" |
| GET | `/organization` | settings |
| PUT | `/organization/update` | settings. Body: details, `is_published`, `accepted_methods[]`, `bank_accounts[]` (full list; omitted accounts are removed). Audit log masks account numbers |

## How the requested REST paths map to this API

The project routes `/api/{group}/{action}` with query parameters, so the requested paths are served as:

| Requested | Implemented as |
|---|---|
| `GET /api/campaigns`, `/campaigns/{id}`, `/campaigns/featured` | `/campaigns`, `/campaigns/show?id=`, `/campaigns/featured` |
| `GET /api/campaigns/{id}/donations/summary` | `/campaigns/summary?id=` |
| `POST /api/donations`, `GET /api/donations/{id}/status` | `/donations/create`, `/payments/verify-payment?reference=` |
| `POST /api/payments/payhere/create`, `/payhere/notify` | `/donations/create` (returns the PayHere checkout link), `/payments/payhere-notify` |
| `GET /api/organization/donation-details` | `/organization/donation-details` |
| `POST /api/admin/login`, `GET /api/admin/dashboard` | `/auth/login`, `/dashboard/statistics` and `/dashboard/campaigns` |
| `/api/admin/campaigns` (GET/POST/PUT/DELETE) | `/campaigns`, `/campaigns/create`, `/campaigns/update?id=`, `/campaigns/delete?id=` with an admin token |
| `/api/admin/donations`, `/admin/donations/{id}` | `/donations`, `/donations/show?id=` |
| `/api/admin/organization` (GET/PUT) | `/organization`, `/organization/update` |
| `GET /api/admin/reports/donations` | `/reports/donations`, or `/donations?format=csv` |
| GET/POST | `/payments/sandbox-checkout` | sandbox mode only (HTML) |

## Volunteers

| Method | Path | Access |
|---|---|---|
| POST | `/volunteers/create` | public: `first_name*, last_name*, email*, availability* (weekdays, weekends, flexible, remote, full_time), motivation* (20+ chars), consent*, phone, country, city, interests[], skills, experience` |
| GET | `/volunteers` (`status, availability, search, format=csv`) | people |
| GET | `/volunteers/show?id=` | people |
| PUT | `/volunteers/update?id=` | `status, admin_notes` |
| DELETE | `/volunteers/delete?id=` | people |

## Contact and newsletter

| Method | Path | Access |
|---|---|---|
| POST | `/contact/create` | public: `name, email, subject, message, phone?` |
| GET | `/contact/messages` (`status, search, format=csv`) | people |
| PUT / DELETE | `/contact/update?id=`, `/contact/delete?id=` | people |
| POST | `/newsletter/subscribe` | public: `email, name?` |
| GET, PUT, DELETE | `/newsletter`, `/newsletter/update?id=`, `/newsletter/delete?id=` | people |

## Dashboard and reports

| Method | Path | Notes |
|---|---|---|
| GET | `/dashboard/statistics` | cards |
| GET | `/dashboard/recent-donations?limit=10` | |
| GET | `/dashboard/charts` | monthly, campaigns, countries, statuses, categories |
| GET | `/reports/donations?format=json\|csv\|pdf` | verified only unless `status` is given |
| GET | `/reports/campaigns?format=` | |
| GET | `/reports/monthly?year=2026` or `?months=12` | `format=` |
| GET | `/stats` | public live figures |

## Administration

| Method | Path | Access |
|---|---|---|
| GET | `/settings` | public keys |
| GET | `/settings?all=1` | settings |
| PUT | `/settings/update` | `{ "settings": { key: object } }`; keys: org_profile, social_links, impact_metrics, donation_settings, exchange_rates, receipt_settings |
| POST | `/uploads/image` | multipart `file`, `type` (campaigns, programs, news, impact, testimonials, avatars) |
| GET | `/audit-logs` | audit |
| GET, POST, PUT, DELETE | `/admins`, `/admins/create`, `/admins/update?id=`, `/admins/delete?id=` | users |

## Rate limits (per IP, configurable)

Login 5 per 5 min (also per email); public forms 10 per 10 min; donations 15 per 10 min; status and receipt lookups 120 per min.

## CSRF and CORS

Admin requests use a Bearer token, which browsers do not attach automatically. Public POST endpoints reject browser requests whose `Origin`/`Referer` is not in `CORS_ALLOWED_ORIGINS`.
