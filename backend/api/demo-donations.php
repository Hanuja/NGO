<?php
declare(strict_types=1);

require_once __DIR__ . '/../bootstrap.php';

// Demo donation endpoints — prototype records only, no real payments.
$action = (string) Request::query('action', '');

if ($action === 'status' && Request::method() === 'GET') {
    // GET /demo-donations/status?id=DEMO-XXXX — donor tracking (public, read-only)
    $id = strtoupper(trim((string) Request::query('id', '')));
    $row = DB::first('SELECT demo_donation_id, org_name, campaign_title, amount, currency, card_brand, status, rejection_reason, created_at FROM demo_donations WHERE demo_donation_id = :id', ['id' => $id]);
    if (!$row) Response::error('Demo donation not found.', 404);
    Response::success($row, 'Demo donation status');
}

if ($action === 'create' && Request::method() === 'POST') {
    Csrf::verifyOrigin();
    RateLimit::check('donations');
    $b = Request::body();
    $v = Validator::validate($b, [
        'org_name' => 'required|string|max:200',
        'reg_number' => 'nullable|string|max:100',
        'contact_name' => 'nullable|string|max:200',
        'email' => 'required|email|max:190',
        'phone' => 'nullable|phone|max:40',
        'country' => 'nullable|country',
        'address_line1' => 'nullable|string|max:200',
        'address_line2' => 'nullable|string|max:200',
        'city' => 'nullable|string|max:100',
        'state_province' => 'nullable|string|max:120',
        'postal_code' => 'nullable|string|max:20',
        'campaign_title' => 'nullable|string|max:300',
        'amount' => 'required|money',
        'currency' => 'required|currency',
        'card_brand' => 'nullable|in:visa,mastercard,amex',
        'individual' => 'nullable|boolean',
        'campaign_id' => 'nullable|integer',
        'show_publicly' => 'nullable|boolean',
        'public_name' => 'nullable|string|max:120',
    ]);
    if (bccomp_safe($v['amount'], '0') <= 0) Response::error('Amount must be greater than zero.', 422);

    // Idempotency: an identical submission within 60s returns the existing record
    // instead of creating a duplicate donation.
    $existing = DB::first(
        "SELECT demo_donation_id, demo_txn_id, amount, currency, status, created_at FROM demo_donations
         WHERE email = :email AND org_name = :org AND amount = :amt AND currency = :cur
           AND COALESCE(campaign_title,'') = COALESCE(:camp,'') AND COALESCE(card_brand,'') = COALESCE(:brand,'')
           AND created_at > NOW() - INTERVAL '60 seconds'
         ORDER BY created_at DESC LIMIT 1",
        ['email' => $v['email'], 'org' => $v['org_name'], 'amt' => $v['amount'], 'cur' => $v['currency'],
         'camp' => $v['campaign_title'] ?? null, 'brand' => $v['card_brand'] ?? null]
    );
    if ($existing) {
        Response::success(['donation_id' => $existing['demo_donation_id'], 'transaction_id' => $existing['demo_txn_id'], 'status' => 'Pending Admin Approval', 'amount' => $existing['amount'], 'currency' => $existing['currency'], 'duplicate' => true], 'Demo donation already submitted.', 200);
    }

    // Backend-generated unique IDs — date-sequence donation ID + random txn ID,
    // retried on unique-constraint collision so concurrent submits never duplicate.
    $today = date('Ymd');
    $isIndividual = !empty($v['individual']);
    $initialStatus = $isIndividual ? 'approved_demo' : 'pending_admin_approval';
    $inserted = false;
    for ($attempt = 0; $attempt < 5 && !$inserted; $attempt++) {
        $seq = random_int(1, 999999);
        // Migration 016 uses 20-character demo ID columns.
        $donationId = 'DM-' . $today . '-' . str_pad((string) $seq, 6, '0', STR_PAD_LEFT);
        $txnId = 'TX-' . $today . '-' . strtoupper(bin2hex(random_bytes(4)));
        try {
            DB::run(
                "INSERT INTO demo_donations (demo_donation_id, demo_txn_id, org_name, reg_number, contact_name, email, phone, country,
                    address_line1, address_line2, city, state_province, postal_code, campaign_title, campaign_id, amount, currency, card_brand, status, reviewed_at, show_publicly, public_name)
                 VALUES (:did,:tid,:org,:reg,:contact,:email,:phone,:country,:a1,:a2,:city,:sp,:pc,:camp,:cid,:amt,:cur,:brand,:st,:ra,:pub,:pname)",
                ['did' => $donationId, 'tid' => $txnId, 'org' => $v['org_name'], 'reg' => $v['reg_number'] ?? null,
                 'contact' => $v['contact_name'] ?? null, 'email' => $v['email'], 'phone' => $v['phone'] ?? null,
                 'country' => $v['country'] ?? null, 'a1' => $v['address_line1'] ?? null, 'a2' => $v['address_line2'] ?? null,
                 'city' => $v['city'] ?? null, 'sp' => $v['state_province'] ?? null, 'pc' => $v['postal_code'] ?? null,
                 'camp' => $v['campaign_title'] ?? null, 'cid' => $v['campaign_id'] ?? null, 'amt' => $v['amount'], 'cur' => $v['currency'], 'brand' => $v['card_brand'] ?? null,
                 'st' => $initialStatus, 'ra' => $isIndividual ? date('c') : null,
                 'pub' => !empty($v['show_publicly']) ? 't' : 'f',
                 'pname' => !empty($v['show_publicly']) ? (trim((string) ($v['public_name'] ?? '')) ?: null) : null]
            );
            $inserted = true;
        } catch (PDOException $e) {
            $state = $e->errorInfo[0] ?? $e->getCode();
            if ($state !== '23505') throw $e;
            if ($attempt === 4) throw $e;
        }
    }
    Audit::log('demo_donation.created', 'demo_donation', null, null, ['demo_donation_id' => $donationId, 'amount' => $v['amount'], 'currency' => $v['currency']]);
    Response::success(['donation_id' => $donationId, 'transaction_id' => $txnId, 'status' => $isIndividual ? 'Approved – Demo' : 'Pending Admin Approval', 'amount' => $v['amount'], 'currency' => $v['currency']], $isIndividual ? 'Demo donation created.' : 'Demo donation submitted successfully. Awaiting admin approval.', 201);
}

if ($action === 'request-otp' && Request::method() === 'POST') {
    Csrf::verifyOrigin();
    RateLimit::check('donations');
    $b = Request::body();
    $id = strtoupper(trim((string) ($b['id'] ?? '')));
    $row = DB::first('SELECT * FROM demo_donations WHERE demo_donation_id = :id FOR UPDATE', ['id' => $id]);
    if (!$row) Response::error('Demo donation not found.', 404);
    if ($row['otp_verified_at']) Response::error('This donation is already verified.', 409);
    $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    DB::run("UPDATE demo_donations SET otp_hash=:h, otp_expires_at=NOW()+INTERVAL '10 minutes', otp_attempts=0 WHERE id=:id",
        ['h' => password_hash($otp, PASSWORD_DEFAULT), 'id' => $row['id']]);
    Audit::log('demo_donation.otp_requested', 'demo_donation', (int) $row['id'], null, null, null);
    // Simulated — OTP is returned for the demo UI only, never SMSed or stored in plain text.
    Response::success(['demo_otp' => $otp, 'expires_in' => 600], 'Demo OTP generated (simulated — not sent).');
}

if ($action === 'verify-otp' && Request::method() === 'POST') {
    Csrf::verifyOrigin();
    RateLimit::check('donations');
    $b = Request::body();
    $id = strtoupper(trim((string) ($b['id'] ?? '')));
    $otp = preg_replace('/\D/', '', (string) ($b['otp'] ?? ''));
    $row = DB::first('SELECT * FROM demo_donations WHERE demo_donation_id = :id FOR UPDATE', ['id' => $id]);
    if (!$row) Response::error('Demo donation not found.', 404);
    if ($row['otp_verified_at']) Response::error('This donation is already verified.', 409);
    if (!$row['otp_hash']) Response::error('Request a demo OTP first.', 422);
    if ((int) $row['otp_attempts'] >= 5) Response::error('Too many attempts. Request a new OTP.', 429);
    if (strtotime((string) $row['otp_expires_at']) < time()) Response::error('OTP expired. Request a new one.', 422);
    if (!password_verify($otp, (string) $row['otp_hash'])) {
        DB::run('UPDATE demo_donations SET otp_attempts = otp_attempts + 1 WHERE id = :id', ['id' => $row['id']]);
        Response::error('Invalid OTP. Please try again.', 422);
    }
    DB::run("UPDATE demo_donations SET otp_verified_at=NOW(), status='completed_demo', otp_hash=NULL, otp_expires_at=NULL WHERE id=:id", ['id' => $row['id']]);
    // Simulated bank-style SMS — recorded, never actually sent.
    $smsMsg = "DEMO BANK: Your donation transaction of {$row['currency']} {$row['amount']} has been successfully verified. Ref: {$row['demo_txn_id']}. Thank you.";
    DB::run(
        "INSERT INTO demo_sms_notifications (demo_donation_id, mobile, contact_name, message, notification_type, status)
         VALUES (:did, :mob, :cn, :msg, 'verified', 'simulated')
         ON CONFLICT (demo_donation_id, notification_type) DO NOTHING",
        ['did' => $row['demo_donation_id'], 'mob' => $row['phone'], 'cn' => $row['contact_name'], 'msg' => $smsMsg]
    );
    Audit::log('demo_donation.completed', 'demo_donation', (int) $row['id'], ['status' => 'approved_demo'], ['status' => 'completed_demo'], null);
    Response::success(['status' => 'completed_demo', 'demo_txn_id' => $row['demo_txn_id'], 'sms' => ['mobile' => $row['phone'], 'message' => $smsMsg, 'status' => 'simulated']], 'Donation verified successfully.');
}

if ($action === 'receipt' && Request::method() === 'GET') {
    $id = strtoupper(trim((string) Request::query('id', '')));
    if ($id === '') Response::error('Receipt ID is required.', 422);
    $row = DB::first('SELECT * FROM demo_donations WHERE demo_donation_id = :id', ['id' => $id]);
    if (!$row) Response::error('Receipt not found.', 404);
    if ($row['status'] !== 'completed_demo') Response::error('Receipts are available only for successfully verified donations.', 422);
    $settings = DB::first("SELECT value FROM organization_settings WHERE key = 'org_profile' LIMIT 1");
    $org = $settings ? (json_decode((string) $settings['value'], true) ?: []) : [];
    Response::success([
        'receipt_id' => 'RCP-' . $row['demo_donation_id'],
        'donation_id' => $row['demo_donation_id'],
        'transaction_id' => $row['demo_txn_id'],
        'verified_at' => $row['otp_verified_at'] ?: $row['created_at'],
        'created_at' => $row['created_at'],
        'donor' => [
            'name' => trim(($row['contact_name'] ?: '') . ' ' . ($row['first_name'] ?? '')) ?: $row['org_name'],
            'email' => $row['email'],
            'phone' => $row['phone'],
            'country' => $row['country'],
        ],
        'donation_type' => 'Individual Donation',
        'campaign' => $row['campaign_title'],
        'amount' => $row['amount'],
        'currency' => $row['currency'],
        'payment_method' => $row['card_brand'] ? ucfirst($row['card_brand']) : 'Card',
        'card_masked' => '•••• •••• •••• ••••',
        'status' => 'Successful (Demo)',
        'demo' => true,
        'org' => [
            'name' => $org['name'] ?? 'OUR PEOPLE',
            'reg' => $org['registration_number'] ?? null,
            'address' => $org['address'] ?? null,
            'phone' => $org['phone'] ?? null,
            'email' => $org['email'] ?? null,
        ],
    ], 'Receipt retrieved');
}

// Public donation history for one campaign — verified donations only, consent required, no PII.
if ($action === 'public-history' && Request::method() === 'GET') {
    $campaign = trim((string) Request::query('campaign', ''));
    if ($campaign === '') Response::error('Campaign is required.', 422);
    $camp = DB::first('SELECT id, title FROM campaigns WHERE slug = :s OR id::text = :s LIMIT 1', ['s' => $campaign]);
    if (!$camp) Response::error('Campaign not found.', 404);
    $rows = DB::all(
        "SELECT public_name, amount, currency, created_at FROM demo_donations
         WHERE campaign_id = :cid AND status = 'completed_demo' AND show_publicly = TRUE
         ORDER BY created_at DESC LIMIT 100",
        ['cid' => $camp['id']]
    );
    Response::success([
        'campaign' => ['id' => (int) $camp['id'], 'title' => $camp['title']],
        'donations' => array_map(fn($r) => [
            'name' => trim((string) $r['public_name']) !== '' ? $r['public_name'] : 'Anonymous',
            'amount' => $r['amount'],
            'currency' => $r['currency'],
            'at' => $r['created_at'],
        ], $rows),
    ], 'Public donation history retrieved.');
}

Response::error('Not found', 404);
