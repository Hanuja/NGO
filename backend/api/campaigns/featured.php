<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// GET /campaigns/featured — featured campaigns that are currently visible to the public
$_GET['featured'] = '1';
Resources::campaigns()->index();
