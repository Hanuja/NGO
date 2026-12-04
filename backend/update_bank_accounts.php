<?php
// Update demo bank accounts to match specific sample data
// Access via: http://localhost/ngo/backend/update_bank_accounts.php

require_once __DIR__ . '/bootstrap.php';

try {
    // Delete existing demo accounts
    DB::run("DELETE FROM bank_accounts WHERE is_demo = true");
    echo "✓ Deleted existing demo accounts\n";

    // Insert specific demo accounts for LKR
    DB::run("INSERT INTO bank_accounts (bank_name, account_holder_name, account_number, branch_name, account_type, currency, is_demo, is_active) VALUES
        ('Commercial Bank', 'Demo Donation Organization', '0000000003', 'Colombo', 'Savings', 'LKR', true, true),
        ('Bank of Ceylon', 'Demo Donation Organization', '0000000001', 'Colombo', 'Savings', 'LKR', true, true),
        ('People''s Bank', 'Demo Donation Organization', '0000000002', 'Colombo', 'Savings', 'LKR', true, true)
        ON CONFLICT DO NOTHING");
    echo "✓ Inserted LKR demo accounts\n";

    // Insert demo accounts for other currencies (USD, EUR, GBP)
    DB::run("INSERT INTO bank_accounts (bank_name, account_holder_name, account_number, branch_name, account_type, currency, is_demo, is_active) VALUES
        ('Commercial Bank International', 'Demo Donation Organization', '0000000010', 'Colombo International (DEMO)', 'Current', 'USD', true, true),
        ('Bank of Ceylon International', 'Demo Donation Organization', '0000000011', 'Colombo International (DEMO)', 'Current', 'USD', true, true),
        ('People''s Bank International', 'Demo Donation Organization', '0000000012', 'Colombo International (DEMO)', 'Current', 'USD', true, true),
        ('Commercial Bank Europe', 'Demo Donation Organization', '0000000020', 'London Branch (DEMO)', 'Current', 'EUR', true, true),
        ('Bank of Ceylon Europe', 'Demo Donation Organization', '0000000021', 'London Branch (DEMO)', 'Current', 'EUR', true, true),
        ('Commercial Bank UK', 'Demo Donation Organization', '0000000030', 'London Branch (DEMO)', 'Current', 'GBP', true, true),
        ('Bank of Ceylon UK', 'Demo Donation Organization', '0000000031', 'London Branch (DEMO)', 'Current', 'GBP', true, true)
        ON CONFLICT DO NOTHING");
    echo "✓ Inserted international demo accounts\n";

    // Verify accounts
    $accounts = DB::all("SELECT bank_name, account_number, currency, is_demo FROM bank_accounts ORDER BY currency, bank_name");
    echo "\nCurrent bank accounts:\n";
    foreach ($accounts as $account) {
        echo "  {$account['bank_name']} ({$account['currency']}) - {$account['account_number']} [" . ($account['is_demo'] ? 'DEMO' : 'REAL') . "]\n";
    }

    echo "\n✅ Bank accounts updated successfully!\n";
    echo "You can now test the bank transfer feature with multiple currencies.\n";
    
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
