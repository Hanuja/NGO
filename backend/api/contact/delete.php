<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// DELETE /contact/delete?id=1 (admin)
Request::requireMethod('DELETE');
Auth::require('people');
$id = Request::requireId();
$existing = DB::first('SELECT * FROM contact_messages WHERE id = :id', ['id' => $id]);
if (!$existing) {
    throw new ApiException('Message not found.', 404);
}
DB::delete('contact_messages', $id);
Audit::log('delete', 'contact_message', $id, $existing);
Response::success(['id' => $id], 'Message deleted successfully');
