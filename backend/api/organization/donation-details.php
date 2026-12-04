<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /organization/donation-details — published donation details for the public donation page.
// Returns null until an administrator publishes verified details.
Request::requireMethod('GET');
Response::success(OrganizationService::public(), 'Donation details retrieved successfully');
