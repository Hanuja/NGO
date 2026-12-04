<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// PUT /newsletter/update?id=1 (admin) { status: subscribed|unsubscribed }
Request::requireMethod('PUT', 'PATCH');
Auth::require('people');
$id = Request::requireId();
$in = Validator::validate(Request::body(), ['status' => 'required|in:subscribed,unsubscribed']);
$row = DB::first(
    "UPDATE newsletter_subscribers SET status = :s, unsubscribed_at = CASE WHEN :s2 = 'unsubscribed' THEN NOW() ELSE NULL END WHERE id = :id RETURNING *",
    ['s' => $in['status'], 's2' => $in['status'], 'id' => $id]
);
if (!$row) {
    throw new ApiException('Subscriber not found.', 404);
}
Audit::log('update', 'newsletter_subscriber', $id, null, ['status' => $in['status']]);
Response::success($row, 'Subscriber updated successfully');
