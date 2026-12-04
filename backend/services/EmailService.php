<?php
declare(strict_types=1);

/**
 * Sends transactional email through PHPMailer (SMTP) or, in development, writes the
 * message to backend/storage/mail. Every attempt is recorded in email_logs.
 */
final class EmailService
{
    /**
     * @param array $attachments [['name' => 'receipt.pdf', 'content' => '...', 'mime' => 'application/pdf']]
     * @param array $meta ['template' => ?, 'related_type' => ?, 'related_id' => ?]
     */
    public static function send(string $to, string $subject, string $html, array $attachments = [], array $meta = []): bool
    {
        $cfg = config('mail');
        $status = 'logged';
        $error = null;

        try {
            if ($cfg['driver'] === 'smtp') {
                if (!class_exists(\PHPMailer\PHPMailer\PHPMailer::class)) {
                    throw new RuntimeException('PHPMailer is not installed. Run "composer install" in the backend folder.');
                }
                $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
                $mail->isSMTP();
                $mail->Host = $cfg['host'];
                $mail->Port = $cfg['port'];
                $mail->SMTPAuth = $cfg['username'] !== '';
                $mail->Username = $cfg['username'];
                $mail->Password = $cfg['password'];
                if ($cfg['encryption'] === 'ssl') {
                    $mail->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS;
                } elseif ($cfg['encryption'] === 'tls') {
                    $mail->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
                }
                $mail->CharSet = 'UTF-8';
                $mail->setFrom($cfg['from'], $cfg['from_name']);
                $mail->addAddress($to);
                $mail->isHTML(true);
                $mail->Subject = $subject;
                $mail->Body = $html;
                $mail->AltBody = trim(html_entity_decode(strip_tags(preg_replace('/<(br|\/p|\/h\d|\/tr)>/i', "\n", $html))));
                foreach ($attachments as $a) {
                    $mail->addStringAttachment($a['content'], $a['name'], 'base64', $a['mime']);
                }
                $mail->send();
                $status = 'sent';
            } else {
                self::writeToDisk($to, $subject, $html, $attachments);
            }
        } catch (Throwable $e) {
            $status = 'failed';
            $error = mb_substr($e->getMessage(), 0, 1000);
            log_error('Email failed', ['to' => $to, 'subject' => $subject, 'error' => $error]);
            try {
                self::writeToDisk($to, $subject, $html, $attachments);
            } catch (Throwable) {
            }
        }

        try {
            DB::insert('email_logs', [
                'to_email'     => $to,
                'subject'      => mb_substr($subject, 0, 300),
                'template'     => $meta['template'] ?? null,
                'status'       => $status,
                'error'        => $error,
                'related_type' => $meta['related_type'] ?? null,
                'related_id'   => $meta['related_id'] ?? null,
            ]);
        } catch (Throwable $e) {
            log_error('Email log insert failed: ' . $e->getMessage());
        }
        return $status !== 'failed';
    }

    private static function writeToDisk(string $to, string $subject, string $html, array $attachments): void
    {
        $dir = storage_path('mail');
        $base = gmdate('Ymd-His') . '-' . substr(slugify($subject), 0, 40) . '-' . bin2hex(random_bytes(3));
        file_put_contents("{$dir}/{$base}.html", "<!-- To: " . e($to) . " | Subject: " . e($subject) . " -->\n" . $html);
        foreach ($attachments as $a) {
            file_put_contents("{$dir}/{$base}-" . preg_replace('/[^A-Za-z0-9._-]/', '_', $a['name']), $a['content']);
        }
    }

    /** Branded HTML email layout. $body is trusted HTML built by the caller with e() escaping. */
    public static function layout(string $title, string $body): string
    {
        $org = Settings::get('org_profile', []);
        $name = e($org['name'] ?? 'OUR PEOPLE');
        $tagline = e($org['tagline'] ?? 'Together We Build a Better Tomorrow.');
        $contact = e(trim(($org['email'] ?? '') . '  ·  ' . ($org['phone'] ?? ''), ' ·'));
        $title = e($title);
        return <<<HTML
<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{$title}</title></head>
<body style="margin:0;background:#F2F7FF;font-family:Arial,Helvetica,sans-serif;color:#0A2540;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F7FF;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(11,61,145,.08);">
<tr><td style="background:#0B3D91;padding:28px 32px;">
  <div style="font-family:Georgia,serif;font-size:24px;font-weight:bold;color:#ffffff;letter-spacing:1px;">{$name}</div>
  <div style="font-size:13px;color:#cfe0ff;margin-top:4px;">{$tagline}</div>
</td></tr>
<tr><td style="height:4px;background:#FFC72C;"></td></tr>
<tr><td style="padding:32px;font-size:15px;line-height:1.65;color:#0A2540;">
  <h1 style="font-family:Georgia,serif;font-size:22px;margin:0 0 16px;color:#0B3D91;">{$title}</h1>
  {$body}
</td></tr>
<tr><td style="padding:20px 32px;background:#F2F7FF;font-size:12px;color:#5A6C7D;">{$name} · {$contact}</td></tr>
</table></td></tr></table></body></html>
HTML;
    }
}
