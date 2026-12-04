<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /dashboard/charts (admin) — monthly, campaign, country, status and cause breakdowns
Request::requireMethod('GET');
Auth::require('dashboard');
Response::success([
    'base_currency' => config('base_currency'),
    'monthly'       => ReportService::monthly(Request::queryInt('months', 12)),
    'campaigns'     => ReportService::campaigns(8),
    'countries'     => ReportService::byCountry(10),
    'statuses'      => ReportService::byStatus(),
    'categories'    => ReportService::byCategory(),
], 'Chart data retrieved successfully');
