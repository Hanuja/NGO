<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// PUT /contact/update?id=1 (admin) { status, admin_notes }
Request::requireMethod('PUT', 'PATCH');
Auth::require('people');
$id = Request::requireId();
$existing = DB::first('SELECT * FROM contact_messages WHERE id = :id', ['id' => $id]);
if (!$existing) {
    throw new ApiException('Message not found.', 404);
}
$in = Validator::validate(Request::body(), [
    'status'      => 'sometimes|required|in:new,read,replied,archived',
    'admin_notes' => 'sometimes|nullable|html|max:5000',
]);
$row = DB::update('contact_messages', $in, $id);
[$old, $new] = Audit::diff($existing, $row);
Audit::log('update', 'contact_message', $id, $old, $new);
Response::success($row, 'Message updated successfully');
