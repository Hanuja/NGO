<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// DELETE /newsletter/delete?id=1 (admin)
Request::requireMethod('DELETE');
Auth::require('people');
$id = Request::requireId();
$existing = DB::first('SELECT * FROM newsletter_subscribers WHERE id = :id', ['id' => $id]);
if (!$existing) {
    throw new ApiException('Subscriber not found.', 404);
}
DB::delete('newsletter_subscribers', $id);
Audit::log('delete', 'newsletter_subscriber', $id, $existing);
Response::success(['id' => $id], 'Subscriber deleted successfully');
