#!/usr/bin/env node
const { neon } = require('@neondatabase/serverless');

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('ERROR: DATABASE_URL not set');
  process.exit(1);
}

const sql = neon(DATABASE_URL);

async function migrate() {
  try {
    console.log('📦 Creating ledger_entries table...');
    
    await sql`
      CREATE TABLE IF NOT EXISTS ledger_entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        person_id UUID NOT NULL REFERENCES person(person_id) ON DELETE CASCADE,
        flow TEXT NOT NULL CHECK (flow IN ('income', 'expense', 'debt')),
        label TEXT NOT NULL,
        category TEXT NOT NULL,
        amount DECIMAL(15, 2) NOT NULL,
        date DATE NOT NULL DEFAULT CURRENT_DATE,
        source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'ocr', 'import', 'api')),
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    console.log('✅ ledger_entries created');
    
    await sql`CREATE INDEX IF NOT EXISTS idx_ledger_entries_person_id ON ledger_entries(person_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_ledger_entries_date ON ledger_entries(date DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_ledger_entries_flow ON ledger_entries(flow)`;
    console.log('✅ Indexes created for ledger_entries');
    
    console.log('📦 Creating ledger_activity table...');
    await sql`
      CREATE TABLE IF NOT EXISTS ledger_activity (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        person_id UUID NOT NULL REFERENCES person(person_id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        summary TEXT NOT NULL,
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    console.log('✅ ledger_activity created');
    
    await sql`CREATE INDEX IF NOT EXISTS idx_ledger_activity_person_id ON ledger_activity(person_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_ledger_activity_created_at ON ledger_activity(created_at DESC)`;
    console.log('✅ Indexes created for ledger_activity');
    
    // Verify
    const tables = await sql`
      SELECT tablename FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename IN ('ledger_entries', 'ledger_activity')
      ORDER BY tablename
    `;
    
    console.log('\n📊 Verified tables:');
    tables.forEach(t => console.log(`   - ${t.tablename}`));
    console.log('\n✅ Migration complete!\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

migrate();
