<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// DELETE /volunteers/delete?id=1 (admin)
Request::requireMethod('DELETE');
Auth::require('people');
$id = Request::requireId();
$existing = DB::first('SELECT * FROM volunteers WHERE id = :id', ['id' => $id]);
if (!$existing) {
    throw new ApiException('Volunteer not found.', 404);
}
DB::delete('volunteers', $id);
Audit::log('delete', 'volunteer', $id, $existing);
Response::success(['id' => $id], 'Volunteer deleted successfully');
