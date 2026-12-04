<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /campaigns/summary?id= — verified fundraising summary for one public campaign
Request::requireMethod('GET');
$summary = CampaignService::summary(Request::requireId());
if (!$summary) {
    throw new ApiException('Campaign not found.', 404);
}
Response::success($summary, 'Campaign summary retrieved successfully');
