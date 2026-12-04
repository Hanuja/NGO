<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// DELETE /campaigns/delete?id= (admin)
// Campaigns with donation records are archived and soft-deleted, never removed.
Request::requireMethod('DELETE', 'POST');
Auth::require('content');
$result = CampaignService::delete(Request::requireId());
Response::success(['id' => $result['id'], 'mode' => $result['mode']], $result['message']);
