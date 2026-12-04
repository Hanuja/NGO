<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// PUT /volunteers/update?id=1 (admin) { status, admin_notes }
Request::requireMethod('PUT', 'PATCH');
Auth::require('people');
$id = Request::requireId();
$existing = DB::first('SELECT * FROM volunteers WHERE id = :id', ['id' => $id]);
if (!$existing) {
    throw new ApiException('Volunteer not found.', 404);
}
$in = Validator::validate(Request::body(), [
    'status'      => 'sometimes|required|in:pending,contacted,approved,rejected',
    'admin_notes' => 'sometimes|nullable|html|max:5000',
]);
$row = DB::update('volunteers', $in, $id);
[$old, $new] = Audit::diff($existing, $row);
Audit::log('update', 'volunteer', $id, $old, $new);
Response::success(decode_json_fields($row, ['interests']), 'Volunteer updated successfully');
