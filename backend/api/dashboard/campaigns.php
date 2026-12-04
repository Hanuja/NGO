<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /dashboard/campaigns (admin) — campaign management dashboard figures from PostgreSQL
Request::requireMethod('GET');
Auth::require('dashboard');
Response::success(CampaignService::dashboard(), 'Campaign statistics retrieved successfully');
