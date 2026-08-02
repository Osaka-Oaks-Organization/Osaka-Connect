import { neon } from '@neondatabase/serverless';
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const sql = neon(url);
await sql`CREATE TABLE IF NOT EXISTS credit_report_analyses (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), person_id TEXT NOT NULL, filename TEXT, analysis JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
await sql`CREATE INDEX IF NOT EXISTS credit_report_analyses_person_created_idx ON credit_report_analyses (person_id, created_at DESC)`;
await sql`CREATE TABLE IF NOT EXISTS credit_dispute_drafts (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), person_id TEXT NOT NULL, report_id UUID REFERENCES credit_report_analyses(id) ON DELETE SET NULL, input JSONB NOT NULL, draft JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
await sql`CREATE INDEX IF NOT EXISTS credit_dispute_drafts_person_created_idx ON credit_dispute_drafts (person_id, created_at DESC)`;
console.log('Credit persistence schema ready');
