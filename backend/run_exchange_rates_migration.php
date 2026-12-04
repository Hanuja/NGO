<?php
// Run this script to create the exchange_rates table
// Access via: http://localhost/ngo/backend/run_exchange_rates_migration.php

require_once __DIR__ . '/bootstrap.php';

try {
    // Create exchange_rates table
    DB::run('CREATE TABLE IF NOT EXISTS exchange_rates (
        id BIGSERIAL PRIMARY KEY,
        base_currency VARCHAR(3) NOT NULL,
        target_currency VARCHAR(3) NOT NULL,
        rate DECIMAL(20, 8) NOT NULL,
        source VARCHAR(100) NOT NULL,
        fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(base_currency, target_currency)
    )');
    echo "✓ exchange_rates table created\n";

    // Create indexes
    DB::run('CREATE INDEX IF NOT EXISTS ix_exchange_base ON exchange_rates(base_currency)');
    DB::run('CREATE INDEX IF NOT EXISTS ix_exchange_target ON exchange_rates(target_currency)');
    DB::run('CREATE INDEX IF NOT EXISTS ix_exchange_expires ON exchange_rates(expires_at)');
    echo "✓ Indexes created\n";

    echo "\n✅ Migration completed successfully!\n";
    echo "Exchange rate functionality is now ready.\n";
    
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
