<?php
declare(strict_types=1);

require_once __DIR__ . '/../bootstrap.php';

Request::requireMethod('POST');
Csrf::verifyOrigin();
RateLimit::check('donations');

$donationReference = trim((string) Request::input('donation_reference', ''));
$bankAccountId = (int) Request::input('bank_account_id', 0);
$transactionReference = trim((string) Request::input('transaction_reference', ''));
$transferAmount = trim((string) Request::input('transfer_amount', ''));
$transferDate = trim((string) Request::input('transfer_date', date('Y-m-d')));

if ($donationReference === '' || $bankAccountId <= 0) {
    throw new ApiException('Donation reference and bank account ID are required.', 400);
}
if (mb_strlen($transactionReference) > 200) {
    throw new ApiException('Transfer reference is too long.', 422, ['transaction_reference' => 'Use no more than 200 characters.']);
}
if (!preg_match('/^\d{1,12}(\.\d{1,4})?$/', $transferAmount) || bccomp_safe($transferAmount, '0') <= 0) {
    throw new ApiException('A valid transfer amount is required.', 422, ['transfer_amount' => 'Enter the amount shown on your transfer receipt.']);
}
$date = DateTimeImmutable::createFromFormat('!Y-m-d', $transferDate);
if (!$date || $date->format('Y-m-d') !== $transferDate) {
    throw new ApiException('A valid transfer date is required.', 422, ['transfer_date' => 'Enter a valid date.']);
}

if (!isset($_FILES['receipt']) || $_FILES['receipt']['error'] !== UPLOAD_ERR_OK) {
    throw new ApiException('Receipt file is required.', 400);
}
$file = $_FILES['receipt'];
$allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
$allowedExtensions = ['jpg', 'jpeg', 'png', 'pdf'];
$extension = strtolower(pathinfo((string) $file['name'], PATHINFO_EXTENSION));
if ((int) $file['size'] <= 0 || (int) $file['size'] > 10 * 1024 * 1024) {
    throw new ApiException('File size must be between 1 byte and 10MB.', 400);
}
if (!in_array($extension, $allowedExtensions, true)) {
    throw new ApiException('Invalid receipt file extension.', 400);
}
$finfo = finfo_open(FILEINFO_MIME_TYPE);
if ($finfo === false) {
    throw new ApiException('Receipt file validation is unavailable.', 500);
}
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);
if (!in_array($mimeType, $allowedTypes, true)) {
    throw new ApiException('Only JPG, PNG, and PDF receipts are allowed.', 400);
}

$uploadDir = __DIR__ . '/../uploads/receipts';
if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
    throw new ApiException('Receipt storage is unavailable.', 500);
}

$filename = 'receipt_' . bin2hex(random_bytes(16)) . '.' . $extension;
$filepath = $uploadDir . DIRECTORY_SEPARATOR . $filename;
$saved = false;

try {
    $result = DB::transaction(function () use (
        $donationReference,
        $bankAccountId,
        $transactionReference,
        $transferAmount,
        $transferDate,
        $file,
        $mimeType,
        $filename,
        $filepath,
        &$saved
    ) {
        $donation = DB::first(
            "SELECT * FROM donations
             WHERE reference = :reference AND status = 'pending'
               AND gateway = 'bank_transfer' AND gateway_session_id IS NULL
             FOR UPDATE",
            ['reference' => $donationReference]
        );
        if (!$donation) {
            throw new ApiException('Donation not found or no longer awaiting a receipt.', 404);
        }

        $existing = DB::first(
            "SELECT id FROM receipt_submissions
             WHERE donation_id = :id AND payment_status IN ('pending_verification', 'verified', 'approved')",
            ['id' => $donation['id']]
        );
        if ($existing) {
            throw new ApiException('A receipt is already submitted for this donation.', 409);
        }

        $bankAccount = DB::first(
            'SELECT * FROM bank_accounts
             WHERE id = :id AND is_active = TRUE AND currency = :currency',
            ['id' => $bankAccountId, 'currency' => $donation['currency']]
        );
        if (!$bankAccount) {
            throw new ApiException('Choose an active bank account for this donation currency.', 422, ['bank_account_id' => 'Select a valid bank account.']);
        }
        if ($bankAccount['is_demo'] && config('app.env') === 'production') {
            throw new ApiException('Demo bank accounts cannot be used for real donations.', 403);
        }
        if (!move_uploaded_file($file['tmp_name'], $filepath)) {
            throw new ApiException('Failed to save receipt file.', 500);
        }
        $saved = true;

        $submission = DB::insert('receipt_submissions', [
            'donation_id' => (int) $donation['id'],
            'bank_account_id' => $bankAccountId,
            'transaction_reference' => $transactionReference ?: null,
            'transfer_date' => $transferDate,
            'transfer_amount' => $transferAmount,
            'receipt_file_path' => '/uploads/receipts/' . $filename,
            'receipt_file_name' => mb_substr((string) $file['name'], 0, 300),
            'receipt_file_size' => (int) $file['size'],
            'receipt_mime_type' => $mimeType,
            'payment_status' => 'pending_verification',
        ]);
        DB::run(
            "UPDATE donations
             SET payment_status = 'pending_verification', payment_method = 'physical_bank_transfer',
                 bank_account_id = :bank, receipt_submission_id = :submission, updated_at = NOW()
             WHERE id = :id",
            ['bank' => $bankAccountId, 'submission' => $submission['id'], 'id' => $donation['id']]
        );

        return [
            'submission_id' => (int) $submission['id'],
            'donation_reference' => $donation['reference'],
            'status' => 'pending_verification',
            'submitted_at' => $submission['created_at'] ?? gmdate('c'),
        ];
    });
} catch (Throwable $e) {
    if ($saved && is_file($filepath)) {
        unlink($filepath);
    }
    throw $e;
}

Response::success($result, 'Receipt submitted; payment is pending bank verification.', 201);
