<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /campaigns/restore?id= (admin) — restores a soft-deleted campaign as a draft
Request::requireMethod('POST');
Auth::require('content');
Response::success(CampaignService::restore(Request::requireId()), 'Campaign restored as a draft.');
