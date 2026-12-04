<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /admins (super_admin) — list admin accounts
Request::requireMethod('GET');
Auth::require('users');
Response::success(DB::all(
    'SELECT id, name, email, role, status, phone, avatar_url, last_login_at, last_login_ip, created_at, updated_at
     FROM admins ORDER BY created_at'
), 'Admins retrieved successfully', 200, ['roles' => Permissions::ROLES]);
