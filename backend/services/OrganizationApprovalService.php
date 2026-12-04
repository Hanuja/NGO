<?php
declare(strict_types=1);

/**
 * Organization donor registration & admin approval workflow.
 *
 * Registration applications are tracked separately from donations. Successful
 * organization donations still require admin approval before payout.
 */
final class OrganizationApprovalService
{
    public const REVIEW_WINDOW_SECONDS = 86400; // 24 hours
    public const LOCK_MESSAGE = 'Your organization application is under admin review. You may continue to checkout; successful organization payments require separate admin approval before payout.';

    // ------------------------------------------------------------- submit

    public static function submit(array $input): array
    {
        $d = Validator::validate($input, [
            'organization_name'       => 'required|string|max:200',
            'registration_number'     => 'nullable|string|max:100',
            'contact_name'            => 'required|string|max:200',
            'email'                   => 'required|email|max:190',
            'phone'                   => 'required|phone|max:40',
            'address_line1'           => 'required|string|max:200',
            'address_line2'           => 'nullable|string|max:200',
            'city'                    => 'required|string|max:100',
            'state_province'          => 'nullable|string|max:120',
            'postal_code'             => 'nullable|string|max:20',
            'country'                 => 'required|country',
            'documents'               => 'nullable|array',
        ]);

        $d['email'] = strtolower(trim($d['email']));
        $existing = self::latestForEmail($d['email']);
        if ($existing && in_array($existing['status'], ['pending', 'approved'], true)) {
            throw new ApiException(
                $existing['status'] === 'approved'
                    ? 'An approved organization application already exists for this email.'
                    : 'An application for this email is already under review.',
                409,
                ['application_ref' => $existing['application_ref'], 'status' => $existing['status']]
            );
        }

        $ref = self::generateRef();
        $row = DB::insert('org_registrations', [
            'application_ref'     => $ref,
            'organization_name'   => trim($d['organization_name']),
            'registration_number' => $d['registration_number'] ?? null,
            'contact_name'        => trim($d['contact_name']),
            'email'               => $d['email'],
            'phone'               => $d['phone'],
            'address_line1'       => trim($d['address_line1']),
            'address_line2'       => $d['address_line2'] ?? null,
            'city'                => trim($d['city']),
            'state_province'      => $d['state_province'] ?? null,
            'postal_code'         => $d['postal_code'] ?? null,
            'country'             => strtoupper($d['country']),
            'documents'           => json_encode(array_values(array_filter($d['documents'] ?? [], 'is_string'))),
            'status'              => 'pending',
            'submitted_at'        => gmdate('c'),
            'review_due_at'       => gmdate('c', time() + self::REVIEW_WINDOW_SECONDS),
        ]);

        self::notify((int) $row['id'], $d['email'], 'submitted',
            'Application Submitted Successfully',
            'Your organization details are awaiting admin approval. You will be notified within 24 hours.');

        Audit::log('org_application.submitted', 'org_registration', (int) $row['id'], null, [
            'application_ref' => $ref, 'organization_name' => $d['organization_name'], 'email' => $d['email'],
        ]);

        return self::publicStatus($row['id']);
    }

    // ------------------------------------------------------------- public status

    public static function statusFor(string $email, ?string $applicationRef = null): ?array
    {
        $email = strtolower(trim($email));
        if ($applicationRef) {
            $row = DB::first('SELECT * FROM org_registrations WHERE application_ref = :r', ['r' => $applicationRef]);
        } else {
            $row = self::latestForEmail($email);
        }
        if (!$row) {
            return null;
        }
        return self::publicStatus((int) $row['id']);
    }

    /** Latest application for an email regardless of status (for resubmission checks). */
    private static function latestForEmail(string $email): ?array
    {
        return DB::first(
            'SELECT * FROM org_registrations WHERE LOWER(email) = :e ORDER BY submitted_at DESC LIMIT 1',
            ['e' => $email]
        );
    }

    public static function publicStatus(int $id): array
    {
        $row = DB::first('SELECT * FROM org_registrations WHERE id = :id', ['id' => $id]);
        if (!$row) {
            throw new ApiException('Application not found.', 404);
        }
        $due = $row['review_due_at'] ? strtotime((string) $row['review_due_at']) : strtotime((string) $row['submitted_at']) + self::REVIEW_WINDOW_SECONDS;
        $now = time();
        $effective = $row['status'];
        $overdue = $effective === 'pending' && $now > $due;

        return [
            'application_ref'   => $row['application_ref'],
            'organization_name' => $row['organization_name'],
            'status'            => $effective,
            'payment_enabled'   => true,
            'submitted_at'      => $row['submitted_at'],
            'review_due_at'     => gmdate('c', $due),
            'review_overdue'    => $overdue,
            'seconds_remaining' => max(0, $due - $now),
            'rejection_reason'  => $row['rejection_reason'],
            'approved_at'       => $row['approved_at'],
            'message'           => match ($effective) {
                'approved' => 'Your organization application has been approved. Successful organization payments still require admin approval before payout.',
                'rejected' => 'Your organization application was not approved. You may continue with checkout; successful payments remain subject to admin payout review.',
                default    => self::LOCK_MESSAGE,
            },
        ];
    }

    // ------------------------------------------------------------- admin list

    public static function listForAdmin(string $status = 'all', int $page = 1, int $perPage = 20): array
    {
        $where = 'WHERE 1=1';
        $params = [];
        if ($status !== 'all' && in_array($status, ['pending', 'approved', 'rejected'], true)) {
            $where .= ' AND r.status = :s';
            $params['s'] = $status;
        }
        $total = (int) DB::value("SELECT COUNT(*) FROM org_registrations r {$where}", $params);
        $offset = ($page - 1) * $perPage;
        $rows = DB::all(
            "SELECT r.*, a.name AS reviewer_name,
                    (SELECT COUNT(*) FROM org_notifications n WHERE n.application_id = r.id) AS notification_count
             FROM org_registrations r
             LEFT JOIN admins a ON a.id = r.reviewed_by
             {$where}
             ORDER BY r.submitted_at DESC
             LIMIT :limit OFFSET :offset",
            array_merge($params, ['limit' => $perPage, 'offset' => $offset])
        );

        $now = time();
        foreach ($rows as &$row) {
            $due = $row['review_due_at'] ? strtotime((string) $row['review_due_at']) : strtotime((string) $row['submitted_at']) + self::REVIEW_WINDOW_SECONDS;
            $row['review_due_at'] = gmdate('c', $due);
            $row['seconds_remaining'] = max(0, $due - $now);
            $row['review_overdue'] = $row['status'] === 'pending' && $now > $due;
            $row['documents'] = json_decode((string) ($row['documents'] ?? '[]'), true) ?: [];
        }
        unset($row);

        return [
            'data' => $rows,
            'pagination' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'pages' => (int) ceil($total / $perPage)],
            'stats' => self::stats(),
        ];
    }

    public static function stats(): array
    {
        $row = DB::first(
            "SELECT COUNT(*) FILTER (WHERE status = 'pending') AS pending,
                    COUNT(*) FILTER (WHERE status = 'approved') AS approved,
                    COUNT(*) FILTER (WHERE status = 'rejected') AS rejected,
                    COUNT(*) FILTER (WHERE status = 'pending' AND COALESCE(review_due_at, submitted_at + INTERVAL '24 hours') < NOW()) AS overdue
             FROM org_registrations"
        ) ?: [];
        return [
            'pending'  => (int) ($row['pending'] ?? 0),
            'approved' => (int) ($row['approved'] ?? 0),
            'rejected' => (int) ($row['rejected'] ?? 0),
            'overdue'  => (int) ($row['overdue'] ?? 0),
        ];
    }

    public static function detail(int $id): array
    {
        $row = DB::first(
            'SELECT r.*, a.name AS reviewer_name, a.email AS reviewer_email
             FROM org_registrations r LEFT JOIN admins a ON a.id = r.reviewed_by
             WHERE r.id = :id',
            ['id' => $id]
        );
        if (!$row) {
            throw new ApiException('Application not found.', 404);
        }
        $row['documents'] = json_decode((string) ($row['documents'] ?? '[]'), true) ?: [];
        $row['notifications'] = DB::all(
            'SELECT id, type, title, message, read_at, created_at FROM org_notifications WHERE application_id = :id ORDER BY created_at DESC',
            ['id' => $id]
        );
        return $row;
    }

    // ------------------------------------------------------------- decisions

    public static function approve(int $id, array $admin): array
    {
        return DB::transaction(function () use ($id, $admin) {
            $row = self::lockForDecision($id);
            if ($row['status'] !== 'pending') {
                throw new ApiException('This application has already been reviewed.', 409);
            }
            DB::run(
                "UPDATE org_registrations
                 SET status = 'approved', reviewed_by = :by, reviewed_at = NOW(), approved_at = NOW(), updated_at = NOW()
                 WHERE id = :id",
                ['by' => (int) $admin['id'], 'id' => $id]
            );
            self::notify($id, $row['email'], 'approved',
                'Your Organization Has Been Approved!',
                'Your organization application has been approved. You can now proceed with your payment.');
            Audit::log('org_application.approved', 'org_registration', $id, ['status' => 'pending'], ['status' => 'approved'], (int) $admin['id']);
            return self::publicStatus($id);
        });
    }

    public static function reject(int $id, array $admin, ?string $reason): array
    {
        return DB::transaction(function () use ($id, $admin, $reason) {
            $row = self::lockForDecision($id);
            if ($row['status'] !== 'pending') {
                throw new ApiException('This application has already been reviewed.', 409);
            }
            DB::run(
                "UPDATE org_registrations
                 SET status = 'rejected', reviewed_by = :by, reviewed_at = NOW(), rejection_reason = :reason, updated_at = NOW()
                 WHERE id = :id",
                ['by' => (int) $admin['id'], 'reason' => $reason ?: null, 'id' => $id]
            );
            self::notify($id, $row['email'], 'rejected',
                'Organization Application Not Approved',
                'Your organization application was not approved.' . ($reason ? " Reason: {$reason}" : ' Please review the feedback and contact support if necessary.'));
            Audit::log('org_application.rejected', 'org_registration', $id, ['status' => 'pending'], ['status' => 'rejected', 'reason' => $reason], (int) $admin['id']);
            return self::publicStatus($id);
        });
    }

    private static function lockForDecision(int $id): array
    {
        $row = DB::first('SELECT * FROM org_registrations WHERE id = :id FOR UPDATE', ['id' => $id]);
        if (!$row) {
            throw new ApiException('Application not found.', 404);
        }
        return $row;
    }

    // ------------------------------------------------------------- internals

    private static function notify(int $applicationId, string $email, string $type, string $title, string $message): void
    {
        DB::run(
            'INSERT INTO org_notifications (application_id, email, type, title, message) VALUES (:a, :e, :t, :ti, :m)',
            ['a' => $applicationId, 'e' => strtolower($email), 't' => $type, 'ti' => $title, 'm' => $message]
        );
        try {
            EmailService::send(
                $email,
                "[MY PEOPLE] {$title}",
                EmailService::layout($title, '<p>' . htmlspecialchars($message, ENT_QUOTES) . '</p>')
            );
        } catch (Throwable $e) {
            log_error('Org notification email failed: ' . $e->getMessage());
        }
    }

    private static function generateRef(): string
    {
        do {
            $ref = 'ORG-' . strtoupper(bin2hex(random_bytes(4)));
        } while (DB::value('SELECT 1 FROM org_registrations WHERE application_ref = :r', ['r' => $ref]));
        return $ref;
    }
}
