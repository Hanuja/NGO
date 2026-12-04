<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// Delete ?id= (admin)
Resources::testimonials()->delete();
