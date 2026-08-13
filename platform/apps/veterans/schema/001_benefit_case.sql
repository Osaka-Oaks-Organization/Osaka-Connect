-- VeteransConnect app-data schema (ADR-0004)
-- Domain only — shared identity lives in Profile Service (person_id FK).
-- Apply when DATABASE_URL is provisioned (Supabase + RLS).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS benefit_case (
  case_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL,
  case_type text NOT NULL CHECK (case_type IN ('appeal', 'claim', 'eligibility')),
  status text NOT NULL,
  description text NOT NULL,
  va_reference_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS benefit_case_person_id_idx ON benefit_case (person_id);

ALTER TABLE benefit_case ENABLE ROW LEVEL SECURITY;

-- Session JWT must carry claim person_id; policies key only on that.
CREATE POLICY benefit_case_select_own ON benefit_case
  FOR SELECT USING (person_id::text = current_setting('app.person_id', true));

CREATE POLICY benefit_case_insert_own ON benefit_case
  FOR INSERT WITH CHECK (person_id::text = current_setting('app.person_id', true));

CREATE POLICY benefit_case_update_own ON benefit_case
  FOR UPDATE USING (person_id::text = current_setting('app.person_id', true));
