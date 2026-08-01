/**
 * Create plaid_items for LedgerLens (encrypted access tokens at rest).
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
      products TEXT[] NOT NULL DEFAULT '{}',
      cursor TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      error_code TEXT,
      error_message TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS plaid_items_person_idx ON plaid_items(person_id)`;
  await sql`CREATE INDEX IF NOT EXISTS plaid_items_status_idx ON plaid_items(person_id, status)`;

  console.log('plaid_items ready');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
