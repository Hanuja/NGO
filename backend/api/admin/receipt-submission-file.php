<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

Request::requireMethod('GET');
Auth::require('donations');
$submissionId = Request::requireId();
$submission = DB::first(
    'SELECT receipt_file_path, receipt_file_name, receipt_mime_type
     FROM receipt_submissions WHERE id = :id',
    ['id' => $submissionId]
);
if (!$submission) {
    throw new ApiException('Receipt submission not found.', 404);
}

$directory = realpath(__DIR__ . '/../../uploads/receipts');
$filename = basename((string) $submission['receipt_file_path']);
$path = $directory !== false ? realpath($directory . DIRECTORY_SEPARATOR . $filename) : false;
$allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
if ($directory === false || $path === false || dirname($path) !== $directory || !in_array($submission['receipt_mime_type'], $allowedTypes, true)) {
    throw new ApiException('Receipt file is unavailable.', 404);
}

$content = file_get_contents($path);
if ($content === false) {
    throw new ApiException('Receipt file could not be read.', 500);
}
Response::file($content, (string) $submission['receipt_file_name'], (string) $submission['receipt_mime_type'], true);
