<?php
declare(strict_types=1);

/**
 * Manual Monthly Subscription Service
 * Manual payments: customers pay each month manually after reminders
 */
final class MonthlySubscriptionService
{
    public static function create(array $data): array
    {
        $in = Validator::validate($data, [
            'first_name'        => 'required|string|max:150',
            'last_name'         => 'required|string|max:150',
            'email'             => 'required|email|max:190',
            'phone'             => 'nullable|string|max:40',
            'country'           => 'required|country',
            'currency'          => 'required|currency',
            'monthly_amount'    => 'required|numeric|minval:1',
            'start_date'        => 'required|date',
            'payment_method'    => 'nullable|string|max:50',
        ]);

        $startDate = $in['start_date'];
        $nextPaymentDate = date('Y-m-d', strtotime($startDate . ' +1 month'));

        $id = DB::insert('monthly_subscriptions', [
            'donor_id'           => Auth::user()['id'] ?? null,
            'first_name'          => $in['first_name'],
            'last_name'           => $in['last_name'],
            'email'               => $in['email'],
            'phone'               => $in['phone'] ?? null,
            'country'             => $in['country'],
            'currency'            => $in['currency'],
            'monthly_amount'      => $in['monthly_amount'],
            'start_date'          => $startDate,
            'next_payment_date'   => $nextPaymentDate,
            'payment_frequency'   => 'monthly',
            'payment_method'      => $in['payment_method'] ?? null,
            'subscription_status' => 'active',
        ]);

        Audit::log('monthly_subscription_created', 'subscription', (int) $id, null, null, Auth::user()['id'] ?? null);

        return [
            'id' => (int) $id,
            'next_payment_date' => $nextPaymentDate,
            'annual_total' => bcmul((string) $in['monthly_amount'], '12', 2),
        ];
    }

    public static function getSubscription(int $id): ?array
    {
        return DB::first('SELECT * FROM monthly_subscriptions WHERE id = :id', ['id' => $id]);
    }

    public static function getByEmail(string $email): array
    {
        return DB::run('SELECT * FROM monthly_subscriptions WHERE email = :e AND subscription_status = :s ORDER BY created_at DESC', ['e' => $email, 's' => 'active'])->fetchAll();
    }

    public static function updatePayment(int $id, string $amount): void
    {
        DB::run(
            'UPDATE monthly_subscriptions SET
                last_payment_date = CURRENT_DATE,
                next_payment_date = CURRENT_DATE + INTERVAL \'1 month\',
                total_paid = total_paid + :amt,
                payment_count = payment_count + 1,
                reminder_sent = false,
                updated_at = NOW()
            WHERE id = :id',
            ['amt' => $amount, 'id' => $id]
        );
    }

    public static function cancel(int $id): void
    {
        DB::run('UPDATE monthly_subscriptions SET subscription_status = :s, updated_at = NOW() WHERE id = :id', ['s' => 'cancelled', 'id' => $id]);
    }
}
