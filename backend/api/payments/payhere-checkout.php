<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

throw new ApiException('Online card payments are temporarily unavailable. Please use bank transfer and upload your receipt.', 404);
