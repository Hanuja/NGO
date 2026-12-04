<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /auth/logout — revokes every token issued to this admin.
Request::requireMethod('POST');
$admin = Auth::requireAdmin();
DB::run('UPDATE admins SET token_version = token_version + 1 WHERE id = :id', ['id' => $admin['id']]);
Audit::log('logout', 'admin', (int) $admin['id']);
Response::success(null, 'Signed out successfully');
