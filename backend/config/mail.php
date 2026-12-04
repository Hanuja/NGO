<?php
declare(strict_types=1);

return [
    // smtp = send through PHPMailer (composer install required)
    // log  = write emails to backend/storage/mail (development; nothing is sent)
    'driver'     => strtolower((string) Env::get('MAIL_DRIVER', 'log')),
    'host'       => (string) Env::get('MAIL_HOST', ''),
    'port'       => Env::int('MAIL_PORT', 587),
    'username'   => (string) Env::get('MAIL_USERNAME', ''),
    'password'   => (string) Env::get('MAIL_PASSWORD', ''),
    'encryption' => (string) Env::get('MAIL_ENCRYPTION', 'tls'),
    'from'       => (string) Env::get('MAIL_FROM', 'info@example.org'),
    'from_name'  => (string) Env::get('MAIL_FROM_NAME', 'OUR PEOPLE'),
    'admin_notify' => (string) Env::get('MAIL_ADMIN_NOTIFY', ''),
];
