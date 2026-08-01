/**
 * Create / upgrade calendar_items for LedgerLens.
 * Unified events/tasks/deadlines — NextAuth person_id ownership (not Better Auth).
 *
 * Usage:
 *   DATABASE_URL=... node scripts/create-calendar-schema.js
 */
const { neon } = require('@neondatabase/serverless');

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL required');
  const sql = neon(url);

  await sql`
    DO $$ BEGIN
      CREATE TYPE calendar_item_type AS ENUM (
        'event', 'task', 'deadline', 'reminder', 'milestone'
      );
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$
  `;

  await sql`
    DO $$ BEGIN
      CREATE TYPE calendar_item_status AS ENUM (
        'pending', 'in_progress', 'completed', 'cancelled'
      );
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS calendar_items (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      person_id UUID NOT NULL REFERENCES person(person_id) ON DELETE CASCADE,
      type calendar_item_type NOT NULL DEFAULT 'event',
      title TEXT NOT NULL,
      description TEXT,
      start_at TIMESTAMPTZ,
      end_at TIMESTAMPTZ,
      due_at TIMESTAMPTZ,
      all_day BOOLEAN NOT NULL DEFAULT TRUE,
      status calendar_item_status NOT NULL DEFAULT 'pending',
      priority SMALLINT NOT NULL DEFAULT 0 CHECK (priority BETWEEN 0 AND 3),
      location TEXT,
      meeting_url TEXT,
      source TEXT NOT NULL DEFAULT 'manual',
      source_id TEXT,
      recurrence_rule TEXT,
      recurrence_end_at TIMESTAMPTZ,
      parent_item_id UUID REFERENCES calendar_items(id) ON DELETE SET NULL,
      tags TEXT[] NOT NULL DEFAULT '{}',
      amount_cents BIGINT,
      direction TEXT CHECK (direction IS NULL OR direction IN ('income','expense','debt')),
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMPTZ,
      CONSTRAINT calendar_item_has_date CHECK (start_at IS NOT NULL OR due_at IS NOT NULL)
    )
  `;

  await sql`ALTER TABLE calendar_items ADD COLUMN IF NOT EXISTS meeting_url TEXT`;
  await sql`ALTER TABLE calendar_items ADD COLUMN IF NOT EXISTS recurrence_rule TEXT`;
  await sql`ALTER TABLE calendar_items ADD COLUMN IF NOT EXISTS recurrence_end_at TIMESTAMPTZ`;
  await sql`ALTER TABLE calendar_items ADD COLUMN IF NOT EXISTS parent_item_id UUID`;

  await sql`CREATE INDEX IF NOT EXISTS calendar_items_person_start_idx ON calendar_items(person_id, start_at)`;
  await sql`CREATE INDEX IF NOT EXISTS calendar_items_person_due_idx ON calendar_items(person_id, due_at)`;
  await sql`CREATE INDEX IF NOT EXISTS calendar_items_person_status_idx ON calendar_items(person_id, status)`;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS calendar_items_external_source_idx
    ON calendar_items(person_id, source, source_id)
    WHERE source_id IS NOT NULL
  `;

  console.log('calendar_items ready');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
