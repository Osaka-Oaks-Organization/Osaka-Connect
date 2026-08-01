#!/usr/bin/env node
/**
 * Create ledger tables in Neon database
 */
const { neon } = require('@neondatabase/serverless');

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('ERROR: DATABASE_URL not set');
  process.exit(1);
}

const sql = neon(DATABASE_URL);

const migrations = `
-- Create ledger_entries table
CREATE TABLE IF NOT EXISTS ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  flow TEXT NOT NULL CHECK (flow IN ('income', 'expense', 'debt')),
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  amount DECIMAL(15, 2) NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'ocr', 'import', 'api')),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_ledger_entries_person_id ON ledger_entries(person_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_date ON ledger_entries(date DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_flow ON ledger_entries(flow);

-- Create ledger_activity table
CREATE TABLE IF NOT EXISTS ledger_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  summary TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_ledger_activity_person_id ON ledger_activity(person_id);
CREATE INDEX IF NOT EXISTS idx_ledger_activity_created_at ON ledger_activity(created_at DESC);

-- Enable Row Level Security
ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_activity ENABLE ROW LEVEL SECURITY;
`;

const rlsPolicies = `
-- RLS Policy: Users can only see their own entries
DROP POLICY IF EXISTS ledger_entries_select_policy ON ledger_entries;
CREATE POLICY ledger_entries_select_policy ON ledger_entries
  FOR SELECT USING (person_id = current_setting('app.current_person_id', true)::uuid);

DROP POLICY IF EXISTS ledger_entries_insert_policy ON ledger_entries;
CREATE POLICY ledger_entries_insert_policy ON ledger_entries
  FOR INSERT WITH CHECK (person_id = current_setting('app.current_person_id', true)::uuid);

DROP POLICY IF EXISTS ledger_entries_update_policy ON ledger_entries;
CREATE POLICY ledger_entries_update_policy ON ledger_entries
  FOR UPDATE USING (person_id = current_setting('app.current_person_id', true)::uuid);

DROP POLICY IF EXISTS ledger_entries_delete_policy ON ledger_entries;
CREATE POLICY ledger_entries_delete_policy ON ledger_entries
  FOR DELETE USING (person_id = current_setting('app.current_person_id', true)::uuid);

-- RLS Policy: Users can only see their own activity
DROP POLICY IF EXISTS ledger_activity_select_policy ON ledger_activity;
CREATE POLICY ledger_activity_select_policy ON ledger_activity
  FOR SELECT USING (person_id = current_setting('app.current_person_id', true)::uuid);

DROP POLICY IF EXISTS ledger_activity_insert_policy ON ledger_activity;
CREATE POLICY ledger_activity_insert_policy ON ledger_activity
  FOR INSERT WITH CHECK (person_id = current_setting('app.current_person_id', true)::uuid);

DROP POLICY IF EXISTS ledger_activity_delete_policy ON ledger_activity;
CREATE POLICY ledger_activity_delete_policy ON ledger_activity
  FOR DELETE USING (person_id = current_setting('app.current_person_id', true)::uuid);
`;

const triggers = `
-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to auto-update updated_at
DROP TRIGGER IF EXISTS update_ledger_entries_updated_at ON ledger_entries;
CREATE TRIGGER update_ledger_entries_updated_at
  BEFORE UPDATE ON ledger_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
`;

async function runMigrations() {
  try {
    console.log('📦 Creating ledger tables...\n');
    
    // Run migrations using unsafe() for multi-statement SQL
    await sql.unsafe(migrations);
    console.log('✅ Tables created: ledger_entries, ledger_activity');
    
    // Setup RLS policies
    await sql.unsafe(rlsPolicies);
    console.log('✅ Row Level Security policies applied');
    
    // Create triggers
    await sql.unsafe(triggers);
    console.log('✅ Triggers created\n');
    
    // Verify tables exist
    const tables = await sql`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename IN ('ledger_entries', 'ledger_activity')
      ORDER BY tablename
    `;
    
    console.log('📊 Verified tables:');
    tables.forEach(t => console.log(`   - ${t.tablename}`));
    console.log('\n✅ Migration complete!\n');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

runMigrations();
