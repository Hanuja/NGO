<?php
// Run this script to create the bank_accounts table and seed demo data
// Access via: http://localhost/ngo/backend/run_migration.php

require_once __DIR__ . '/bootstrap.php';

try {
    // Create bank_accounts table
    DB::run('CREATE TABLE IF NOT EXISTS bank_accounts (
        id BIGSERIAL PRIMARY KEY,
        bank_name VARCHAR(200) NOT NULL,
        account_holder_name VARCHAR(200) NOT NULL,
        account_number VARCHAR(100) NOT NULL,
        branch_name VARCHAR(200),
        account_type VARCHAR(50),
        currency VARCHAR(3) NOT NULL,
        is_demo BOOLEAN DEFAULT false,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )');
    echo "✓ bank_accounts table created\n";

    // Create indexes
    DB::run('CREATE INDEX IF NOT EXISTS ix_bank_currency ON bank_accounts(currency)');
    DB::run('CREATE INDEX IF NOT EXISTS ix_bank_active ON bank_accounts(is_active)');
    echo "✓ Indexes created\n";

    // Create receipt_submissions table
    DB::run('CREATE TABLE IF NOT EXISTS receipt_submissions (
        id BIGSERIAL PRIMARY KEY,
        donation_id BIGINT NOT NULL REFERENCES donations(id) ON DELETE CASCADE,
        bank_account_id BIGINT NOT NULL REFERENCES bank_accounts(id) ON DELETE CASCADE,
        transaction_reference VARCHAR(200),
        transfer_date DATE,
        transfer_amount NUMERIC(20, 4) NOT NULL,
        receipt_file_path VARCHAR(500) NOT NULL,
        receipt_file_name VARCHAR(300) NOT NULL,
        receipt_file_size INTEGER,
        receipt_mime_type VARCHAR(100),
        payment_status VARCHAR(50) NOT NULL DEFAULT \'pending_verification\' CHECK (payment_status IN (\'pending_verification\', \'approved\', \'rejected\')),
        admin_notes TEXT,
        reviewed_by BIGINT,
        reviewed_at TIMESTAMPTZ,
        rejection_reason TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )');
    echo "✓ receipt_submissions table created\n";

    // Create indexes for receipt_submissions
    DB::run('CREATE INDEX IF NOT EXISTS ix_receipt_donation ON receipt_submissions(donation_id)');
    DB::run('CREATE INDEX IF NOT EXISTS ix_receipt_status ON receipt_submissions(payment_status)');
    DB::run('CREATE INDEX IF NOT EXISTS ix_receipt_created ON receipt_submissions(created_at DESC)');
    echo "✓ receipt_submissions indexes created\n";

    // Add payment method columns to donations if not exists
    DB::run('ALTER TABLE donations 
        ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) CHECK (payment_method IN (\'physical_bank_transfer\', \'online_payment\')),
        ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT \'pending\' CHECK (payment_status IN (\'pending\', \'pending_verification\', \'paid\', \'failed\', \'cancelled\')),
        ADD COLUMN IF NOT EXISTS bank_account_id BIGINT REFERENCES bank_accounts(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS receipt_submission_id BIGINT REFERENCES receipt_submissions(id) ON DELETE SET NULL');
    echo "✓ donations table updated\n";

    // Seed demo Sri Lankan bank accounts
    DB::run("INSERT INTO bank_accounts (bank_name, account_holder_name, account_number, branch_name, account_type, currency, is_demo, is_active) VALUES
        ('Commercial Bank of Ceylon (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000000', 'Colombo Main Branch (DEMO)', 'Savings (DEMO)', 'LKR', true, true),
        ('Bank of Ceylon (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000001', 'Colombo Main Branch (DEMO)', 'Current (DEMO)', 'LKR', true, true),
        ('People''s Bank (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000002', 'Colombo (DEMO)', 'Savings (DEMO)', 'LKR', true, true),
        ('Hatton National Bank (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000003', 'Colombo (DEMO)', 'Current (DEMO)', 'LKR', true, true),
        ('Sampath Bank (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000004', 'Colombo (DEMO)', 'Savings (DEMO)', 'LKR', true, true),
        ('National Savings Bank (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000005', 'Colombo (DEMO)', 'Savings (DEMO)', 'LKR', true, true),
        ('Seylan Bank (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000006', 'Colombo (DEMO)', 'Current (DEMO)', 'LKR', true, true),
        ('DFCC Bank (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000007', 'Colombo (DEMO)', 'Savings (DEMO)', 'LKR', true, true),
        ('Nations Trust Bank (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000008', 'Colombo (DEMO)', 'Current (DEMO)', 'LKR', true, true),
        ('Pan Asia Banking Corporation (DEMO)', 'DEMO DONATION ORGANIZATION', '0000000009', 'Colombo (DEMO)', 'Savings (DEMO)', 'LKR', true, true)
        ON CONFLICT DO NOTHING");
    echo "✓ Demo bank accounts seeded\n";

    echo "\n✅ Migration completed successfully!\n";
    echo "You can now use the bank transfer feature.\n";
    
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
    echo "\nPlease check your database connection and try again.\n";
}
