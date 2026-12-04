<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /newsletter/subscribe (public) { email, name? }
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('forms');
if (trim((string) Request::input('website', '')) !== '') {
    Response::success(null, 'Thank you for subscribing!');
}
$in = Validator::validate(Request::body(), [
    'email' => 'required|email|max:190',
    'name'  => 'nullable|string|max:150',
]);
DB::run(
    "INSERT INTO newsletter_subscribers (email, name, status, source) VALUES (:e, :n, 'subscribed', 'website')
     ON CONFLICT ((LOWER(email))) DO UPDATE SET status = 'subscribed', unsubscribed_at = NULL,
        name = COALESCE(EXCLUDED.name, newsletter_subscribers.name)",
    ['e' => $in['email'], 'n' => $in['name']]
);
Response::success(null, 'Thank you for subscribing! You will hear from us soon.');
