<?php
declare(strict_types=1);

/** Secure image upload: size limit, real MIME detection, image decode check, random file names. */
final class Upload
{
    public const DIRECTORIES = ['campaigns', 'programs', 'news', 'impact', 'testimonials', 'avatars'];

    public static function image(array $file, string $directory): array
    {
        if (!in_array($directory, self::DIRECTORIES, true)) {
            throw new ApiException('Invalid upload directory.', 422);
        }
        if (!isset($file['error']) || is_array($file['error'])) {
            throw new ApiException('Invalid upload.', 400);
        }
        if ($file['error'] !== UPLOAD_ERR_OK) {
            $msg = match ($file['error']) {
                UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'The file is too large.',
                UPLOAD_ERR_NO_FILE => 'No file was uploaded.',
                default => 'The upload failed. Please try again.',
            };
            throw new ApiException($msg, 422);
        }
        $max = (int) config('uploads.max_bytes');
        if ($file['size'] <= 0 || $file['size'] > $max) {
            throw new ApiException('Images must be smaller than ' . round($max / 1048576, 1) . ' MB.', 422);
        }
        if (!is_uploaded_file($file['tmp_name'])) {
            throw new ApiException('Invalid upload.', 400);
        }
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['tmp_name']);
        $allowed = config('uploads.allowed_mime');
        if (!isset($allowed[$mime])) {
            throw new ApiException('Only JPG, PNG, WEBP or GIF images are allowed.', 422);
        }
        $info = @getimagesize($file['tmp_name']);
        if ($info === false || $info[0] < 1 || $info[1] < 1 || $info[0] > 8000 || $info[1] > 8000) {
            throw new ApiException('The file is not a valid image.', 422);
        }

        $name = gmdate('Ymd') . '-' . bin2hex(random_bytes(12)) . '.' . $allowed[$mime];
        $targetDir = BASE_PATH . '/uploads/' . $directory;
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0775, true);
        }
        $target = $targetDir . '/' . $name;
        if (!move_uploaded_file($file['tmp_name'], $target)) {
            throw new ApiException('Could not save the uploaded file.', 500);
        }
        @chmod($target, 0644);

        return [
            'url'      => config('uploads_url') . '/' . $directory . '/' . $name,
            'path'     => 'uploads/' . $directory . '/' . $name,
            'mime'     => $mime,
            'size'     => (int) $file['size'],
            'width'    => $info[0],
            'height'   => $info[1],
        ];
    }
}
