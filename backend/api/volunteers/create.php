<?php
declare(strict_types=1);

require_once __DIR__ . '/../../bootstrap.php';

// POST /volunteers/create (public volunteer application)
Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('forms');

if (trim((string) Request::input('website', '')) !== '') {
    Response::success(null, 'Thank you for applying!', 201); // honeypot: silently drop bots
}

const VOLUNTEER_INTERESTS = ['education', 'healthcare', 'food', 'disaster-relief', 'sustainable-living', 'child-protection', 'fundraising', 'events', 'communications', 'technology', 'administration'];

$in = Validator::validate(Request::body(), [
    'first_name'   => 'required|string|max:100',
    'last_name'    => 'required|string|max:100',
    'email'        => 'required|email|max:190',
    'phone'        => 'nullable|phone',
    'country'      => 'nullable|country',
    'city'         => 'nullable|string|max:120',
    'interests'    => 'nullable|array',
    'skills'       => 'nullable|html|max:2000',
    'availability' => 'required|in:weekdays,weekends,flexible,remote,full_time',
    'experience'   => 'nullable|html|max:3000',
    'motivation'   => 'required|html|minlen:20|max:3000',
    'consent'      => 'required|boolean',
]);
if ($in['consent'] !== true) {
    throw new ApiException('Please correct the highlighted fields.', 422, ['consent' => 'Please agree to be contacted about volunteering.']);
}
$interests = array_values(array_intersect($in['interests'] ?? [], VOLUNTEER_INTERESTS));

$dup = DB::value(
    "SELECT 1 FROM volunteers WHERE LOWER(email) = LOWER(:e) AND status IN ('pending', 'contacted') AND created_at > NOW() - INTERVAL '30 days'",
    ['e' => $in['email']]
);
if ($dup) {
    throw new ApiException('We already have a recent application from this email. Our team will be in touch soon.', 409);
}

unset($in['consent']);
$in['interests'] = json_encode($interests);
$in['ip_address'] = Request::ip();
$row = DB::insert('volunteers', $in);

$body = '<p>Dear ' . e($row['first_name']) . ',</p><p>Thank you for offering your time to OUR PEOPLE. We have received your volunteer application and our team will review it and contact you within a few working days.</p><p>With gratitude,<br><strong>The OUR PEOPLE Team</strong></p>';
EmailService::send($row['email'], 'We received your volunteer application', EmailService::layout('Thank you for volunteering', $body), [], ['template' => 'volunteer_ack', 'related_type' => 'volunteer', 'related_id' => (int) $row['id']]);

Response::success(['id' => (int) $row['id']], 'Thank you for applying! We will be in touch soon.', 201);
