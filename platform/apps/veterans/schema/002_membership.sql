-- VeteransConnect app membership + attributes (Neon / Postgres)
-- Roles: user | staff | admin  (Okta groups mapped at login)
-- person_id comes from Profile Service (ADR-0004) — never email as PK.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS app_membership (
  person_id uuid PRIMARY KEY,
  roles text[] NOT NULL DEFAULT ARRAY['user']::text[],
  display_name text,
  email text,
  attributes jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT app_membership_roles_check CHECK (
    roles <@ ARRAY['user', 'staff', 'admin']::text[]
  )
);

CREATE INDEX IF NOT EXISTS app_membership_roles_gin ON app_membership USING gin (roles);

COMMENT ON TABLE app_membership IS 'App-local RBAC + profile attrs keyed by Profile Service person_id';
COMMENT ON COLUMN app_membership.attributes IS 'Cross-cutting prefs: locale, timezone, theme — not domain claims data';

-- Apply with: neonctl connection-string | psql -f schema/002_membership.sql
-- Or: DATABASE_URL=... npm run db:migrate
