<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// Admin demo-donation approval endpoints + simulated SMS notifications (demo only — never actually sent).
$action = (string) Request::query('action', '');

function demo_sms_message(string $type, ?string $contactName): string
{
    $name = trim((string) $contactName) !== '' ? trim((string) $contactName) : 'Donor';
    return $type === 'approved'
        ? "Dear {$name}, thank you for supporting our NGO! Your donation request has been approved successfully. We truly appreciate your support."
        : "Dear {$name}, your NGO donation request has not been approved. Please contact our administration for further information. Thank you for your understanding.";
}

function record_demo_sms(string $demoDonationId, array $row, string $type): array
{
    $message = demo_sms_message($type, $row['contact_name'] ?? null);
    DB::run(
        "INSERT INTO demo_sms_notifications (demo_donation_id, mobile, contact_name, message, notification_type, status)
         VALUES (:did, :mob, :cn, :msg, :type, 'simulated')
         ON CONFLICT (demo_donation_id, notification_type) DO NOTHING",
        ['did' => $demoDonationId, 'mob' => $row['phone'] ?? null, 'cn' => $row['contact_name'] ?? null, 'msg' => $message, 'type' => $type]
    );
    return ['mobile' => $row['phone'] ?? null, 'message' => $message, 'type' => $type, 'status' => 'simulated'];
}

if ($action === 'list' && Request::method() === 'GET') {
    Auth::require('donations');
    $rows = DB::all(
        "SELECT d.*, s.message AS sms_message, s.mobile AS sms_mobile, s.notification_type AS sms_type, s.status AS sms_status, s.created_at AS sms_sent_at
         FROM demo_donations d
         LEFT JOIN demo_sms_notifications s ON s.demo_donation_id = d.demo_donation_id
         ORDER BY d.created_at DESC LIMIT 200"
    );
    Response::success(['data' => $rows], 'Demo donations retrieved');
}

if (in_array($action, ['approve', 'reject'], true) && Request::method() === 'POST') {
    Csrf::verifyOrigin();
    $admin = Auth::require('donations');
    $id = (int) Request::requireId();
    $b = Request::body();
    $row = DB::first('SELECT * FROM demo_donations WHERE id = :id FOR UPDATE', ['id' => $id]);
    if (!$row) Response::error('Demo donation not found.', 404);
    if ($row['status'] !== 'pending_admin_approval') Response::error('Already reviewed.', 409);

    if ($action === 'approve') {
        DB::run("UPDATE demo_donations SET status='approved_demo', reviewed_by=:by, reviewed_at=NOW() WHERE id=:id", ['by' => (int) $admin['id'], 'id' => $id]);
        Audit::log('demo_donation.approved', 'demo_donation', $id, ['status' => 'pending_admin_approval'], ['status' => 'approved_demo'], (int) $admin['id']);
        $sms = record_demo_sms($row['demo_donation_id'], $row, 'approved');
        Response::success(['status' => 'approved_demo', 'sms' => $sms], 'Demo donation approved');
    }
    $reason = mb_substr(trim((string) ($b['reason'] ?? '')), 0, 1000) ?: null;
    DB::run("UPDATE demo_donations SET status='rejected_demo', rejection_reason=:r, reviewed_by=:by, reviewed_at=NOW() WHERE id=:id", ['r' => $reason, 'by' => (int) $admin['id'], 'id' => $id]);
    Audit::log('demo_donation.rejected', 'demo_donation', $id, ['status' => 'pending_admin_approval'], ['status' => 'rejected_demo', 'reason' => $reason], (int) $admin['id']);
    $sms = record_demo_sms($row['demo_donation_id'], $row, 'rejected');
    Response::success(['status' => 'rejected_demo', 'rejection_reason' => $reason, 'sms' => $sms], 'Demo donation rejected');
}

Response::error('Not found', 404);
