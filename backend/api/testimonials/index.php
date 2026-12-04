<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// List (public: published/active only; admin token: all, with search/filter/pagination)
Resources::testimonials()->index();
