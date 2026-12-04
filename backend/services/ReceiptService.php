<?php
declare(strict_types=1);

final class ReceiptService
{
    private const BLUE = [0.043, 0.239, 0.569];
    private const DARK = [0.039, 0.145, 0.251];
    private const GREY = [0.353, 0.424, 0.490];
    private const GOLD = [1.0, 0.780, 0.173];
    private const LIGHT = [0.949, 0.969, 1.0];

    public static function receiptNumber(int $donationId, string $paidAt): string
    {
        return sprintf('CPR-%s-%06d', substr($paidAt, 0, 4), $donationId);
    }

    /** Build the PDF receipt for a donation row loaded with DonationService::full(). */
    public static function pdf(array $d): string
    {
        $org = Settings::get('org_profile', []);
        $rs = Settings::get('receipt_settings', []);
        $pdf = new Pdf();
        $pdf->addPage();
        $W = Pdf::W;

        // Header band
        $pdf->rect(0, 0, $W, 110, self::BLUE);
        $pdf->text(48, 52, strtoupper($org['name'] ?? 'OUR PEOPLE'), 24, true, [1, 1, 1]);
        $pdf->text(48, 74, $org['tagline'] ?? 'Together We Build a Better Tomorrow.', 11, false, [0.81, 0.88, 1]);
        $pdf->text($W - 48, 52, 'DONATION RECEIPT', 13, true, [1, 1, 1], 'right');
        $pdf->text($W - 48, 72, (string) $d['receipt_number'], 11, false, [0.81, 0.88, 1], 'right');
        $pdf->rect(0, 110, $W, 5, self::GOLD);

        if ($d['gateway_mode'] === 'sandbox') {
            $pdf->rect(48, 135, $W - 96, 30, [1, 0.95, 0.85]);
            $pdf->text($W / 2, 155, 'SANDBOX TEST RECEIPT - no funds were received. Not valid for tax purposes.', 10, true, [0.75, 0.35, 0], 'center');
        }

        $y = 200;
        $pdf->text(48, $y, 'Thank you, ' . $d['first_name'] . '.', 18, true, self::DARK);
        $y = $pdf->paragraph(48, $y + 24, $W - 96, 'Your generosity helps us care for, protect and empower vulnerable communities. This receipt confirms the donation below was received and verified against bank records or by the payment provider.', 10.5);

        // Amount panel
        $y += 10;
        $pdf->rect(48, $y, $W - 96, 70, self::LIGHT);
        $pdf->text(68, $y + 28, 'Amount received', 10, false, self::GREY);
        $pdf->text(68, $y + 54, money_format_plain($d['amount'], $d['currency']), 22, true, self::BLUE);
        $pdf->text($W - 68, $y + 28, 'Date', 10, false, self::GREY, 'right');
        $pdf->text($W - 68, $y + 54, gmdate('d M Y', strtotime((string) $d['paid_at'])), 14, true, self::DARK, 'right');
        $y += 100;

        $rows = [
            'Receipt number'   => $d['receipt_number'],
            'Donation reference' => $d['reference'],
            'Donor'            => trim($d['first_name'] . ' ' . $d['last_name']) . ($d['organization_name'] ? ' (' . $d['organization_name'] . ')' : ''),
            'Email'            => $d['email'],
            'Country'          => $d['country'],
            'Donor type'       => ucfirst($d['donor_type']),
            'Supporting'       => $d['campaign_title'] ?: ($d['category_name'] ?: 'General Fund'),
            'Frequency'        => $d['frequency'] === 'monthly' ? 'Monthly' : 'One-time',
            'Payment method'   => $d['payment_method']
                ? ucfirst((string) $d['payment_method']) . ($d['card_last4'] ? ' ending ' . $d['card_last4'] : '')
                : ($d['card_brand'] ? ucfirst($d['card_brand']) . ($d['card_last4'] ? ' ending ' . $d['card_last4'] : '') : 'Card'),
            'Payment category' => $d['payment_category'] === 'local' ? 'Local donation' : 'International donation',
            'Transaction ID'   => $d['gateway_transaction_id'] ?: '-',
        ];
        if ((float) $d['refunded_amount'] > 0) {
            $rows['Refunded'] = money_format_plain($d['refunded_amount'], $d['currency']);
        }
        foreach ($rows as $label => $value) {
            $pdf->text(48, $y, $label, 10, false, self::GREY);
            $pdf->text(220, $y, (string) $value, 10, true, self::DARK);
            $pdf->line(48, $y + 9, $W - 48, $y + 9, [0.88, 0.91, 0.95], 0.6);
            $y += 26;
        }

        $y += 16;
        if (!empty($rs['tax_note'])) {
            $y = $pdf->paragraph(48, $y, $W - 96, (string) $rs['tax_note'], 9.5) + 6;
        }
        $y = $pdf->paragraph(48, $y, $W - 96, (string) ($rs['footer_note'] ?? 'Thank you for your generosity.'), 9.5);
        $pdf->text(48, $y + 30, (string) ($rs['signatory'] ?? 'Finance Director'), 10, true, self::DARK);
        $pdf->text(48, $y + 44, $org['name'] ?? 'OUR PEOPLE', 9, false, self::GREY);

        // Footer
        $pdf->rect(0, Pdf::H - 50, $W, 50, self::LIGHT);
        $footer = trim(implode('  |  ', array_filter([$org['address'] ?? '', $org['email'] ?? '', $org['phone'] ?? '', !empty($org['registration_number']) ? 'Reg. ' . $org['registration_number'] : ''])));
        $pdf->text($W / 2, Pdf::H - 22, $footer, 8.5, false, self::GREY, 'center');

        return $pdf->output('Donation receipt ' . $d['receipt_number']);
    }

    /** Email the receipt (with PDF attached) and record receipt_sent_at. */
    public static function send(int $donationId): bool
    {
        $d = DonationService::full($donationId);
        if (!$d || !in_array($d['status'], ['successful', 'partially_refunded'], true) || !$d['receipt_number']) {
            return false;
        }
        $amount = e(money_format_plain($d['amount'], $d['currency']));
        $supporting = e($d['campaign_title'] ?: ($d['category_name'] ?: 'General Fund'));
        $sandbox = $d['gateway_mode'] === 'sandbox'
            ? '<p style="background:#FFF4E0;border-radius:12px;padding:12px 16px;color:#B25E00;font-size:13px;"><strong>Sandbox test:</strong> this payment was made in test mode and no funds were received.</p>'
            : '';
        $receiptUrl = e(config('api_url') . '/donations/receipt?reference=' . rawurlencode($d['reference']));
        $monthly = $d['frequency'] === 'monthly' ? '<p>Your monthly gift will renew automatically. You can contact us at any time to change or cancel it.</p>' : '';
        $body = $sandbox . '<p>Dear ' . e($d['first_name']) . ',</p>'
            . '<p>Thank you for your donation of <strong>' . $amount . '</strong> to support <strong>' . $supporting . '</strong>. Your payment has been verified.</p>'
            . '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:20px 0;border-collapse:collapse;font-size:14px;">'
            . self::row('Receipt number', e($d['receipt_number']))
            . self::row('Reference', e($d['reference']))
            . self::row('Date', e(gmdate('d M Y', strtotime((string) $d['paid_at']))))
            . self::row('Amount', $amount)
            . '</table>' . $monthly
            . '<p>Your PDF receipt is attached. You can also <a href="' . $receiptUrl . '" style="color:#1E5AA8;">download it here</a>.</p>'
            . '<p style="margin-top:28px;">With gratitude,<br><strong>The OUR PEOPLE Team</strong></p>';

        $ok = EmailService::send(
            $d['email'],
            'Your donation receipt ' . $d['receipt_number'],
            EmailService::layout('Thank you for your donation', $body),
            [['name' => $d['receipt_number'] . '.pdf', 'content' => self::pdf($d), 'mime' => 'application/pdf']],
            ['template' => 'donation_receipt', 'related_type' => 'donation', 'related_id' => (int) $d['id']]
        );
        if ($ok && config('mail.driver') === 'smtp') {
            DB::run('UPDATE donations SET receipt_sent_at = NOW() WHERE id = :id', ['id' => (int) $d['id']]);
        }
        return $ok;
    }

    private static function row(string $label, string $value): string
    {
        return '<tr><td style="padding:10px 0;border-bottom:1px solid #E3EAF5;color:#5A6C7D;">' . e($label)
            . '</td><td style="padding:10px 0;border-bottom:1px solid #E3EAF5;text-align:right;font-weight:bold;">' . $value . '</td></tr>';
    }
}
