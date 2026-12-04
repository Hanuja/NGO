<?php
require 'bootstrap.php';

try {
    DB::run('DELETE FROM rate_limits WHERE bucket LIKE :bucket', ['bucket' => '%donations%']);
    echo 'Rate limits cleared successfully';
} catch (Exception $e) {
    echo 'Error: ' . $e->getMessage();
}
