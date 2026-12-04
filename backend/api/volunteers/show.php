<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /volunteers/show?id=1 (admin)
Request::requireMethod('GET');
Auth::require('people');
$row = DB::first('SELECT * FROM volunteers WHERE id = :id', ['id' => Request::requireId()]);
if (!$row) {
    throw new ApiException('Volunteer not found.', 404);
}
Response::success(decode_json_fields($row, ['interests']), 'Volunteer retrieved successfully');
