<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /dashboard/statistics (admin)
Request::requireMethod('GET');
Auth::require('dashboard');
Response::success(ReportService::statistics(), 'Statistics retrieved successfully');
