<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /admin/receipt-submissions — list bank receipt submissions for admin.
Request::requireMethod('GET');
Auth::require('donations');

$status = Request::query('status', 'pending_verification');
$page = max(1, (int) Request::query('page', 1));
$perPage = min(50, max(10, (int) Request::query('per_page', 20)));
$offset = ($page - 1) * $perPage;

$where = 'WHERE 1=1';
$params = [];

if ($status !== 'all') {
    $where .= ' AND rs.payment_status = :status';
    $params['status'] = $status;
}

// Get total count
$total = DB::value(
    "SELECT COUNT(*) FROM receipt_submissions rs {$where}",
    $params
);

// Get submissions with donor and donation info
$submissions = DB::all(
    "SELECT 
        rs.id,
        rs.donation_id,
        rs.bank_account_id,
        rs.transaction_reference,
        rs.transfer_date,
        rs.transfer_amount,
        rs.receipt_file_name,
        rs.receipt_file_size,
        rs.receipt_mime_type,
        rs.payment_status,
        rs.admin_notes,
        rs.reviewed_by,
        rs.reviewed_at,
        rs.rejection_reason,
        rs.created_at,
        rs.updated_at,
        d.reference as donation_reference,
        d.amount as donation_amount,
        d.currency as donation_currency,
        d.donor_first_name,
        d.donor_last_name,
        d.donor_email,
        d.donor_phone,
        d.donor_country,
        d.donor_address_line1,
        d.donor_address_line2,
        d.donor_city,
        d.donor_state_province,
        d.donor_postal_code,
        d.organization_name,
        d.organization_registration_number,
        d.donor_type,
        d.gateway_transaction_id,
        c.title AS campaign_name,
        cc.name AS cause_name,
        ba.bank_name,
        ba.account_number,
        ba.branch_name,
        ba.account_type,
        CONCAT(d.donor_first_name, ' ', d.donor_last_name) as donor_name
     FROM receipt_submissions rs
     JOIN donations d ON d.id = rs.donation_id
     JOIN bank_accounts ba ON ba.id = rs.bank_account_id
     LEFT JOIN campaigns c ON c.id = d.campaign_id
     LEFT JOIN campaign_categories cc ON cc.id = d.category_id
     {$where}
     ORDER BY rs.created_at DESC
     LIMIT :limit OFFSET :offset",
    array_merge($params, ['limit' => $perPage, 'offset' => $offset])
);

Response::success([
    'data' => $submissions,
    'pagination' => [
        'page' => $page,
        'per_page' => $perPage,
        'total' => (int) $total,
        'pages' => ceil($total / $perPage),
    ],
], 'Receipt submissions retrieved');
