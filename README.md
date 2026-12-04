# OUR PEOPLE

**Together We Build a Better Tomorrow.** — NGO website and management platform.

| Folder | What it is | URL (development) |
|---|---|---|
| `frontend/` | Public website (React, Vite, Tailwind) | http://localhost:5173 |
| `admin-frontend/` | Admin dashboard (React, Vite, Tailwind, Recharts) | http://localhost:5174/admin/login |
| `backend/` | PHP 8 REST API (PDO) | http://localhost/ngo/backend/api |
| `documentation/` | Guides | — |

Database: PostgreSQL `care_protect_db` on `localhost:5432`. No MySQL is used.

## Quick start

Full steps: [Installation guide](documentation/INSTALLATION.md).

1. Enable `pdo_pgsql` and `pgsql` in WAMP's PHP and restart.
2. Create the `care_protect_db` database.
3. In `backend/`: copy `.env.example` to `.env`, fill it in, then run `php database/migrate.php --seed` (existing installs: `php database/migrate.php` applies new migrations) and `php database/create-admin.php`.
4. In `frontend/` and `admin-frontend/`: copy `.env.example` to `.env`, run `npm install`, then `npm run dev`.

## Features

- Public site: home, about, programs, campaigns, donate, volunteer, impact, news, contact, legal pages.
- Donations: multi-currency, hosted checkout, signed and idempotent webhooks, PDF receipts, email, refunds.
- Admin: dashboard and charts, content CRUD, volunteers, messages, newsletter, CSV and PDF reports, settings, role-based users, audit log.
- Campaign management: create, publish, pause, complete and archive campaigns with images; published campaigns appear on the donation page automatically, with raised amounts calculated from verified donations only.
- PayHere (Sri Lanka) checkout for LKR donations with server-side hash and notification (`md5sig`) verification. See [Payment integration](documentation/PAYMENT_INTEGRATION.md).
- Organization payment details (Admin → Payment Details), shown on the donation page only after an administrator publishes them.
- Security: prepared statements, `password_hash`, revocable JWTs, roles, CORS allowlist, origin checks, rate limiting, safe image uploads.

## Before launch

- Payments run in **sandbox mode**. Add your PayHere sandbox credentials to `backend/.env` to test, and live credentials only for production. No live gateway has been connected; see [Payment integration](documentation/PAYMENT_INTEGRATION.md), including the note on monthly renewals.
- Seeded campaigns, programs and news are **starter text that is publicly visible**: check every claim in them before launch. Seeded impact stories and testimonials are **placeholders kept as hidden drafts**; publish only real, consented content.
- Update organisation contact details and exchange rates in Admin → Settings.
- Have the privacy policy and terms legally reviewed.

## Documentation

- [Installation](documentation/INSTALLATION.md)
- [API](documentation/API_DOCUMENTATION.md)
- [Database](documentation/DATABASE_DOCUMENTATION.md)
- [Payment integration](documentation/PAYMENT_INTEGRATION.md)
