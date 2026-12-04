<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /uploads/image (multipart/form-data: file, type=campaigns|programs|news|impact|testimonials|avatars)
Request::requireMethod('POST');
$admin = Auth::requireAdmin();
$type = (string) ($_POST['type'] ?? '');
if ($type === 'avatars') {
    // any signed-in admin may upload their own avatar
} elseif (!Permissions::allows($admin['role'], 'content')) {
    throw new ApiException('You do not have permission to upload images.', 403);
}
if (empty($_FILES['file'])) {
    throw new ApiException('Please choose an image to upload.', 422);
}
$result = Upload::image($_FILES['file'], $type);
Audit::log('upload', 'file', null, null, ['path' => $result['path'], 'size' => $result['size']]);
Response::success($result, 'Image uploaded successfully', 201);
