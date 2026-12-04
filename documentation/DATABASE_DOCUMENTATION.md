# CARE PROTECT — Database Documentation

PostgreSQL database `care_protect_db`.

- Schema: `backend/database/migrations/001_initial_schema.sql`
- Reference and starter data: `backend/database/seeds/001_seed_data.sql`
- Combined setup file: `backend/database/care_protect.sql` (regenerate with `php database/migrate.php --build`)

## Conventions

- `BIGSERIAL` primary keys.
- Money is `NUMERIC(14,2)`; rates `NUMERIC(18,8)`. No floating-point money columns. PHP passes amounts to the database as strings.
- Timestamps are `TIMESTAMPTZ`; the API connection uses UTC.
- `updated_at` is maintained by the `set_updated_at()` trigger.
- Flexible data uses `JSONB`.

## Tables

| Table | Purpose | Key constraints |
|---|---|---|
| `admins` | Staff accounts | unique `LOWER(email)`; role and status checks; `token_version` revokes tokens |
| `donors` | One row per email | unique `LOWER(email)`. Updated with the latest details; each donation keeps a snapshot in `metadata` |
| `campaign_categories` | Causes | unique slug |
| `campaigns` | Fundraising campaigns | unique slug; `goal_amount >= 0`; end ≥ start; status draft/active/completed/archived |
| `programs` | Programmes | unique slug; status active/inactive |
| `donations` | One donation attempt | unique `reference`, `receipt_number`; unique `(gateway, gateway_session_id)`; `amount > 0`; `refunded_amount <= amount` |
| `payment_transactions` | Append-only gateway ledger | FK donation (cascade) |
| `payment_webhooks` | Received webhooks | unique `(gateway, event_id)` gives idempotency |
| `recurring_donations` | Monthly plans | unique `initial_donation_id` |
| `volunteers` | Applications | `interests` JSONB; status check |
| `contact_messages` | Contact form | status new/read/replied/archived |
| `news` | Articles | unique slug; draft/published; future `published_at` stays hidden |
| `impact_stories` | Stories | FK program (set null) |
| `testimonials` | Quotes | rating 1–5 |
| `newsletter_subscribers` | Subscribers | unique `LOWER(email)` |
| `organization_settings` | Key → JSONB | `is_public` controls website visibility |
| `email_logs` | Each email attempt | sent / failed / logged |
| `audit_logs` | Admin and security actions | old/new values as JSONB, secrets redacted |
| `rate_limits` | API rate-limit counters (support table) | primary key bucket |
| `schema_migrations` | Created by `migrate.php` | unique filename |

## Donation statuses

`pending`, `processing`, `successful`, `failed`, `cancelled`, `refunded`, `partially_refunded`.

"Verified" means `successful` or `partially_refunded`. Only verified donations count in totals, net of refunds.

## Relationships

```
campaign_categories ─┬─< campaigns ──< donations >── donors
                     ├─< programs  ──< impact_stories
                     └─< donations
donations ─< payment_transactions
donations ─< recurring_donations >─ donors
admins ─< audit_logs, campaigns.created_by, payment_transactions.created_by
```

## View

`v_campaign_totals(campaign_id, raised_base, donation_count, donor_count)`: verified net totals per campaign in the reporting currency, using each donation's captured rate. Campaign progress compares this with `goal_amount`, so set campaign goals in the reporting currency.

## Foreign-key behaviour

- A donor with donations cannot be deleted (`RESTRICT`).
- Deleting a campaign keeps its donations (`campaign_id` becomes NULL).

## Adding a migration

Create `migrations/002_description.sql` and run `php database/migrate.php`. Never edit an applied migration. Each file runs inside a transaction.

## Backup

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -h 127.0.0.1 -U postgres -F c -f care_protect_backup.dump care_protect_db
```

Backups contain personal data: store them securely and never commit them.


## Migration 003: campaign management, PayHere, organization details

- `campaigns.status` adds `paused`; `campaigns.deleted_at` marks soft-deleted campaigns (any campaign with donation records is archived this way instead of being deleted). New campaigns default to `LKR`.
- `donations.verified_at` is set only when the gateway confirms the payment; unique `(gateway, gateway_transaction_id)`.
- `v_campaign_totals.raised_amount` = `SUM(amount - refunded_amount)` of donations with status `successful`/`partially_refunded`, `verified_at IS NOT NULL` and the campaign's currency. No running total is stored.
- `organization_details` (single row, shown publicly only when `is_published`) and `organization_bank_accounts` (shown publicly only when `is_active` and `show_publicly`). Nothing is seeded into these tables.
- `payment_webhooks` is the payment-notification log (gateway, event id, payload, `signature_valid`, `processed_at`).
- Adds the categories Clean Water, Food & Nutrition, Child Protection, Community Development, Emergency Support and Other, and switches untouched donation presets to LKR 500 / 1,000 / 2,500 / 5,000.
