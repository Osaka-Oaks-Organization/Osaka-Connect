-- Profile Service — initial schema
-- Normative companion to ADR-0004
-- Apps MUST NOT host these tables; they store person_id only.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS citext;

-- ---------------------------------------------------------------------------
-- person: canonical human. Apps join domain data to person_id.
-- ---------------------------------------------------------------------------
CREATE TABLE person (
  person_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status      TEXT NOT NULL DEFAULT 'active'
              CHECK (status IN ('active', 'suspended', 'deleted')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX person_status_idx ON person (status) WHERE status <> 'deleted';

-- ---------------------------------------------------------------------------
-- identity_link: IdP subject → person graph.
-- Unique (idp, external_sub) so one external identity maps to at most one person.
-- ---------------------------------------------------------------------------
CREATE TABLE identity_link (
  link_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id         UUID NOT NULL REFERENCES person (person_id) ON DELETE CASCADE,
  idp               TEXT NOT NULL
                    CHECK (idp IN (
                      'okta',
                      'auth0',
                      'firebase',
                      'login_gov',
                      'id_me',
                      'line',
                      'authentik'  -- audit mirror only; not a login plane
                    )),
  external_sub      TEXT NOT NULL,
  plane             TEXT NOT NULL
                    CHECK (plane IN (
                      'workforce',
                      'customer',
                      'citizen',
                      'consumer',
                      'audit'
                    )),
  -- NIST-ish floor carried on the link (not just on the live token)
  assurance_level   TEXT NOT NULL
                    CHECK (assurance_level IN ('IAL1', 'IAL2', 'IAL3')),
  aal               TEXT
                    CHECK (aal IS NULL OR aal IN ('AAL1', 'AAL2', 'AAL3')),
  verified_email    CITEXT,
  is_anchor         BOOLEAN NOT NULL DEFAULT false,
  linked_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (idp, external_sub)
);

CREATE INDEX identity_link_person_idx ON identity_link (person_id);
CREATE INDEX identity_link_email_idx ON identity_link (verified_email)
  WHERE verified_email IS NOT NULL;

-- At most one anchor link per person (high-assurance or workforce home).
CREATE UNIQUE INDEX identity_link_one_anchor_per_person
  ON identity_link (person_id)
  WHERE is_anchor = true;

-- ---------------------------------------------------------------------------
-- profile: shared attributes keyed by person_id (1:1).
-- ---------------------------------------------------------------------------
CREATE TABLE profile (
  person_id     UUID PRIMARY KEY REFERENCES person (person_id) ON DELETE CASCADE,
  display_name  TEXT,
  given_name    TEXT,
  family_name   TEXT,
  locale        TEXT NOT NULL DEFAULT 'en'
                CHECK (locale IN ('en', 'ja')),
  avatar_uri    TEXT,
  timezone      TEXT,              -- IANA tz, e.g. America/Chicago
  prefs         JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- app_grant: per-app authorization projection (roles + optional org).
-- Source of truth for org roles may still be app membership tables (ADR-0003);
-- this table is the cross-app grant the profile service can return on resolve.
-- ---------------------------------------------------------------------------
CREATE TABLE app_grant (
  grant_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id   UUID NOT NULL REFERENCES person (person_id) ON DELETE CASCADE,
  app_id      TEXT NOT NULL
              CHECK (app_id IN (
                'ledgerlens',
                'veteransconnect',
                'nihon_quest',
                'business_app',
                'vc_staff'
              )),
  roles       TEXT[] NOT NULL DEFAULT '{}',
  org_id      UUID,                -- null = deployment-scoped / no org
  granted_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- NULL org_id = deployment-scoped; COALESCE so Postgres UNIQUE treats nulls as equal.
CREATE UNIQUE INDEX app_grant_person_app_org_uidx
  ON app_grant (
    person_id,
    app_id,
    (COALESCE(org_id, '00000000-0000-0000-0000-000000000000'))
  );

CREATE INDEX app_grant_person_idx ON app_grant (person_id);
CREATE INDEX app_grant_app_idx ON app_grant (app_id);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER person_updated_at
  BEFORE UPDATE ON person
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER profile_updated_at
  BEFORE UPDATE ON profile
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER app_grant_updated_at
  BEFORE UPDATE ON app_grant
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
