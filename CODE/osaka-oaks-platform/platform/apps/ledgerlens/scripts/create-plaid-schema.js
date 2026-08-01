/**
 * Create / upgrade plaid_items + plaid_accounts for LedgerLens.
 * Access tokens encrypted at rest. environment separates sandbox vs production Items.
 *
 * Usage:
 *   DATABASE_URL=... node scripts/create-plaid-schema.js
 */
const { neon } = require('@neondatabase/serverless');

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL required');
  const sql = neon(url);

  await sql`
    CREATE TABLE IF NOT EXISTS plaid_items (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      person_id UUID NOT NULL REFERENCES person(person_id) ON DELETE CASCADE,
      item_id TEXT NOT NULL UNIQUE,
      access_token_enc TEXT NOT NULL,
      institution_id TEXT,
      institution_name TEXT,
      environment TEXT NOT NULL DEFAULT 'sandbox',
      products TEXT[] NOT NULL DEFAULT '{}',
      cursor TEXT,
      status TEXT NOT NULL DEFAULT 'good',
      error_code TEXT,
      error_message TEXT,
      last_synced_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Upgrade path for the earlier thinner table
  await sql`ALTER TABLE plaid_items ADD COLUMN IF NOT EXISTS environment TEXT NOT NULL DEFAULT 'sandbox'`;
  await sql`ALTER TABLE plaid_items ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMPTZ`;
  await sql`
    UPDATE plaid_items SET status = 'good' WHERE status = 'active'
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS plaid_accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      plaid_item_id UUID NOT NULL REFERENCES plaid_items(id) ON DELETE CASCADE,
      account_id TEXT NOT NULL,
      name TEXT,
      official_name TEXT,
      mask TEXT,
      type TEXT,
      subtype TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (account_id),
      UNIQUE (plaid_item_id, account_id)
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS plaid_items_person_env_idx ON plaid_items(person_id, environment)`;
  await sql`CREATE INDEX IF NOT EXISTS plaid_items_status_idx ON plaid_items(person_id, status)`;
  await sql`CREATE INDEX IF NOT EXISTS plaid_accounts_item_idx ON plaid_accounts(plaid_item_id)`;

  await sql`
    CREATE TABLE IF NOT EXISTS plaid_transactions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      plaid_item_id UUID NOT NULL REFERENCES plaid_items(id) ON DELETE CASCADE,
      transaction_id TEXT NOT NULL UNIQUE,
      account_id TEXT NOT NULL,
      name TEXT NOT NULL,
      merchant_name TEXT,
      amount NUMERIC(18, 2) NOT NULL,
      iso_currency_code TEXT,
      transaction_date DATE NOT NULL,
      authorized_date DATE,
      pending BOOLEAN NOT NULL DEFAULT FALSE,
      personal_finance_category JSONB,
      raw JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS plaid_transactions_item_date_idx ON plaid_transactions(plaid_item_id, transaction_date DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS plaid_transactions_account_idx ON plaid_transactions(account_id)`;

  console.log('plaid_items + plaid_accounts + plaid_transactions ready');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
