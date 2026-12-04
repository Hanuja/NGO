<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /contact/create (public)
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('forms');

if (trim((string) Request::input('website', '')) !== '') {
    Response::success(null, 'Thank you! Your message has been sent.', 201); // honeypot
}

$in = Validator::validate(Request::body(), [
    'name'    => 'required|string|max:150',
    'email'   => 'required|email|max:190',
    'phone'   => 'nullable|phone',
    'subject' => 'required|string|max:200',
    'message' => 'required|html|minlen:10|max:5000',
]);
$in['ip_address'] = Request::ip();
$row = DB::insert('contact_messages', $in);

$ack = '<p>Dear ' . e($row['name']) . ',</p><p>Thank you for contacting OUR PEOPLE. We have received your message about <strong>' . e($row['subject']) . '</strong> and will respond as soon as possible.</p><p>Kind regards,<br><strong>The OUR PEOPLE Team</strong></p>';
EmailService::send($row['email'], 'We received your message', EmailService::layout('Thank you for getting in touch', $ack), [], ['template' => 'contact_ack', 'related_type' => 'contact_message', 'related_id' => (int) $row['id']]);

$notify = config('mail.admin_notify');
if ($notify) {
    $body = '<p><strong>From:</strong> ' . e($row['name']) . ' &lt;' . e($row['email']) . '&gt;</p><p><strong>Subject:</strong> ' . e($row['subject']) . '</p><p>' . nl2br(e($row['message'])) . '</p>';
    EmailService::send($notify, 'New contact message: ' . $row['subject'], EmailService::layout('New contact message', $body), [], ['template' => 'contact_notify', 'related_type' => 'contact_message', 'related_id' => (int) $row['id']]);
}

Response::success(['id' => (int) $row['id']], 'Thank you! Your message has been sent.', 201);
