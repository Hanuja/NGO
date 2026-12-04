# CARE PROTECT — Installation Guide (Windows + WAMP + PostgreSQL)

This guide assumes the project folder is `C:\wamp64\www\ngo`. If you rename it (for example to `CARE-PROTECT`), update `APP_URL` in `backend/.env` and `VITE_API_BASE_URL` in both frontend `.env` files.

## 1. Requirements

| Tool | Version | Notes |
|---|---|---|
| WAMP (Apache) | 3.3+ | `rewrite_module` enabled (default) |
| PHP | 8.1 or newer | Extensions: `pdo_pgsql`, `pgsql`, `curl`, `fileinfo`, `mbstring`, `openssl`; `bcmath` recommended |
| PostgreSQL | 13 or newer | pgAdmin optional |
| Node.js | 18 or newer | includes npm |
| Composer | 2.x | only needed to send real email (PHPMailer) |
| Git | any | optional |

## 2. Enable PostgreSQL in PHP (required)

WAMP ships the PostgreSQL drivers **disabled**. WAMP uses one ini file for Apache and another for the command line, so enable them in both.

1. Check which PHP version Apache is using: WAMP tray icon → **PHP** → **Version**.
2. WAMP tray icon → **PHP** → **PHP extensions** → tick `pdo_pgsql` and `pgsql`.
   - Or edit `C:\wamp64\bin\php\php<version>\phpForApache.ini` (Apache) and `php.ini` (CLI) and remove the `;` before `extension=pdo_pgsql` and `extension=pgsql`.
3. **Restart all services** from the WAMP tray icon.
4. Verify the command line:

```powershell
php -m | Select-String pgsql
```

You should see `pdo_pgsql` and `pgsql`. The command-line PHP may be a different version from Apache's, so enable the extensions in each.

If Apache reports it cannot load `pdo_pgsql`, copy `libpq.dll` from the PHP version folder into the Apache `bin` folder, or add the PHP version folder to the system `PATH`, then restart.

## 3. Create the database

Using PowerShell (adjust the PostgreSQL version in the path), you will be asked for the `postgres` password:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\createdb.exe" -h 127.0.0.1 -U postgres care_protect_db
```

Or in pgAdmin: right-click **Databases** → **Create** → name it `care_protect_db`.

## 4. Configure the backend

```powershell
cd C:\wamp64\www\ngo\backend
```

```powershell
Copy-Item .env.example .env
```

Edit `backend/.env`:

- `DB_PASSWORD` — your PostgreSQL password.
- `JWT_SECRET` — a long random value. Generate one with:

```powershell
php -r "echo bin2hex(random_bytes(32));"
```

- `PAYMENT_WEBHOOK_SECRET` and `PAYMENT_SECRET` — generate two more random values the same way.
- Keep `PAYMENT_MODE=sandbox` until the NGO has an approved merchant account.

Never commit `backend/.env`.

## 5. Create tables and starter content

```powershell
php database/migrate.php --seed
```

This runs `database/migrations/*.sql` and `database/seeds/*.sql`, each exactly once. Check progress with `php database/migrate.php --status`.

**Alternative (single SQL file):** run `backend/database/care_protect.sql` on an **empty** database with pgAdmin's Query Tool or `psql -d care_protect_db -f care_protect.sql`. Use one method or the other, not both.

## 6. Create the first administrator

No default admin account or password is shipped.

```powershell
php database/create-admin.php
```

Choose a strong password (10+ characters with upper-case, lower-case and a number). The same command resets the password of an existing email address. On Windows the password is visible while you type, so run it somewhere private.

## 7. PHPMailer (needed only to send real email)

By default `MAIL_DRIVER=log`: emails and PDF attachments are saved to `backend/storage/mail/` and nothing is sent.

To send real email, install [Composer](https://getcomposer.org/download/), then:

```powershell
composer install
```

Set `MAIL_DRIVER=smtp` and fill in `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_ENCRYPTION` and `MAIL_FROM`.

## 8. Test the API

Start Apache in WAMP, then open <http://localhost/ngo/backend/api/>. You should see `"CARE PROTECT API is running"`. Then try <http://localhost/ngo/backend/api/campaigns>.

If you get an Apache 404 for `/campaigns`, make sure `rewrite_module` is enabled and `AllowOverride All` applies to `C:/wamp64/www` in `httpd.conf` (WAMP's default).

## 9. Run the public website (Terminal 1)

```powershell
cd C:\wamp64\www\ngo\frontend
```

```powershell
Copy-Item .env.example .env
```

```powershell
npm install
```

```powershell
npm run dev
```

Open <http://localhost:5173>.

## 10. Run the admin dashboard (Terminal 2)

```powershell
cd C:\wamp64\www\ngo\admin-frontend
```

```powershell
Copy-Item .env.example .env
```

```powershell
npm install
```

```powershell
npm run dev
```

Open <http://localhost:5174/admin/login>. (The dev script already uses port 5174.)

PHP is **never** run through Vite; it is served by Apache.

## 11. Branding assets

- Official logo: `frontend/public/logo.png` and `admin-frontend/public/logo.png` (the bundled SVG mark is used until then).
- Photography: `frontend/public/images/hero.jpg` and `about.jpg` (optional).
- Campaign, program, news and story images: upload them in the admin dashboard.

## 12. Testing instructions

**API smoke tests (PowerShell):**

```powershell
Invoke-RestMethod http://localhost/ngo/backend/api/stats
```

**Donation flow (sandbox):**

1. Open <http://localhost:5173/donate>, fill in the form and continue.
2. On the Sandbox Pay page choose **Simulate successful payment**.
3. The success page shows the verified status and a PDF receipt link.
4. In the admin dashboard, open the donation: the ledger, webhook event and email log appear.
5. Repeat with **Simulate declined card** to check the failed path.

**Admin:** sign in, create/edit/delete a campaign, upload an image, export CSVs, and download PDF reports.

**Production builds:** run `npm run build` in each frontend.

## 13. Deploying to production

- Use HTTPS everywhere; set `APP_ENV=production`, `APP_DEBUG=false` and the real `APP_URL`, `FRONTEND_URL`, `ADMIN_URL`.
- Restrict `CORS_ALLOWED_ORIGINS` to your two real domains.
- Point the web server only at `backend/api` and `backend/uploads` where possible. On Apache the included `.htaccess` files block other folders; on Nginx you must add equivalent rules and disable script execution in `uploads/`.
- Make `backend/storage` and `backend/uploads` writable by PHP, and back up the database and uploads.
- Configure your web host to serve `index.html` for unknown paths in both React builds (single-page app routing).
- Have the privacy policy and terms reviewed by a legal adviser.
- Check and edit the starter campaigns, programs and news. The placeholder stories and testimonials are hidden drafts: publish only real, consented content.
