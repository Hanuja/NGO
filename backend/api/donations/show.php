<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /donations/show?id=1 (admin) — donation, donor, payment ledger, webhooks, emails, recurring plan
Request::requireMethod('GET');
Auth::require('donations');
$id = Request::requireId();

$d = DonationService::full($id);
if (!$d) {
    throw new ApiException('Donation not found.', 404);
}
$d['transactions'] = array_map(fn($r) => decode_json_fields($r, ['raw_response']), DB::all(
    'SELECT pt.*, a.name AS admin_name FROM payment_transactions pt LEFT JOIN admins a ON a.id = pt.created_by
     WHERE pt.donation_id = :id ORDER BY pt.created_at, pt.id',
    ['id' => $id]
));
$d['webhooks'] = DB::all(
    'SELECT id, event_id, event_type, signature_valid, processed, processed_at, error, received_at
     FROM payment_webhooks WHERE donation_reference = :r ORDER BY received_at',
    ['r' => $d['reference']]
);
$d['emails'] = DB::all(
    "SELECT id, to_email, subject, status, error, created_at FROM email_logs WHERE related_type = 'donation' AND related_id = :id ORDER BY created_at DESC",
    ['id' => $id]
);
$d['recurring'] = DB::first('SELECT * FROM recurring_donations WHERE initial_donation_id = :id', ['id' => $id]);
$d['donor_history'] = DB::all(
    'SELECT id, reference, amount, currency, status, created_at FROM donations WHERE donor_id = :did AND id <> :id ORDER BY created_at DESC LIMIT 10',
    ['did' => $d['donor_id'], 'id' => $id]
);
unset($d['user_agent']);

Response::success($d, 'Donation retrieved successfully');
