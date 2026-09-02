-- Stage 10: savings goals + insight cards.
-- Integer cents in new columns. No new paid services: core Postgres + existing Neon/local.
-- person_id is the Profile Service UUID (same as pf_*). Run against DATABASE_URL.

-- ---------------------------------------------------------------------------
-- Goals: NFCU-style immutable name, cents target, detected contributions
-- ---------------------------------------------------------------------------
ALTER TABLE pf_goals
  ADD COLUMN IF NOT EXISTS target_cents BIGINT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

UPDATE pf_goals
SET target_cents = ROUND(target_amount * 100)::bigint
WHERE target_cents IS NULL AND target_amount IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pf_goals_status_check'
  ) THEN
    ALTER TABLE pf_goals
      ADD CONSTRAINT pf_goals_status_check
      CHECK (status IN ('active', 'met', 'abandoned'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pf_goals_target_cents_check'
  ) THEN
    ALTER TABLE pf_goals
      ADD CONSTRAINT pf_goals_target_cents_check
      CHECK (target_cents IS NULL OR target_cents > 0);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS pf_goals_person_name_unique
  ON pf_goals (person_id, name);

CREATE OR REPLACE FUNCTION pf_goal_name_immutable() RETURNS trigger AS $$
BEGIN
  IF NEW.name IS DISTINCT FROM OLD.name THEN
    RAISE EXCEPTION 'pf_goals.name is immutable (id=%)', OLD.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pf_goal_name_immutable ON pf_goals;
CREATE TRIGGER trg_pf_goal_name_immutable
  BEFORE UPDATE ON pf_goals
  FOR EACH ROW EXECUTE FUNCTION pf_goal_name_immutable();

-- Contributions are DETECTED from ledger rows, not typed in.
CREATE TABLE IF NOT EXISTS pf_goal_contributions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id        UUID NOT NULL REFERENCES pf_goals(id) ON DELETE CASCADE,
  transaction_id UUID NOT NULL REFERENCES pf_transactions(id),
  amount_cents   BIGINT NOT NULL CHECK (amount_cents <> 0),
  match_rule     TEXT NOT NULL,
  confidence     SMALLINT NOT NULL CHECK (confidence BETWEEN 0 AND 100),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (goal_id, transaction_id)
);

-- ---------------------------------------------------------------------------
-- Monthly matrix consumed by insights (never raw transactions at eval time)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pf_matrix_periods (
  person_id        UUID NOT NULL,
  period_start     DATE NOT NULL,
  period_end       DATE NOT NULL,
  inflow_cents     BIGINT NOT NULL DEFAULT 0,
  outflow_cents    BIGINT NOT NULL DEFAULT 0,
  liquid_end_cents BIGINT NOT NULL DEFAULT 0,
  continuity_ok    BOOLEAN NOT NULL DEFAULT TRUE,
  txn_ids          UUID[] NOT NULL DEFAULT '{}',
  refreshed_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (person_id, period_end)
);

-- ---------------------------------------------------------------------------
-- Rules as data (JSONLogic predicate). Adding a rule is a row, not a deploy.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pf_insight_rules (
  rule_key     TEXT PRIMARY KEY,
  severity     SMALLINT NOT NULL CHECK (severity BETWEEN 1 AND 5),
  requires     TEXT[] NOT NULL,
  min_periods  SMALLINT NOT NULL DEFAULT 3,
  predicate    JSONB NOT NULL,
  template     TEXT NOT NULL,
  evidence     TEXT[] NOT NULL DEFAULT '{}',
  enabled      BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO pf_insight_rules (
  rule_key, severity, requires, min_periods, predicate, template, evidence
) VALUES (
  'emergency_fund_thin',
  2,
  ARRAY['liquid_balance_cents', 'median_monthly_outflow_cents'],
  3,
  '{
    "and": [
      { ">": [ { "var": "median_monthly_outflow_cents" }, 0 ] },
      { "<": [
          { "*": [ { "var": "liquid_balance_cents" }, 100 ] },
          { "*": [ { "var": "median_monthly_outflow_cents" }, 300 ] }
      ] }
    ]
  }'::jsonb,
  'At {runway_months} months of coverage, your emergency fund is below the 3-month benchmark.',
  ARRAY['statement_ids', 'outflow_transaction_ids']
)
ON CONFLICT (rule_key) DO UPDATE SET
  severity = EXCLUDED.severity,
  requires = EXCLUDED.requires,
  min_periods = EXCLUDED.min_periods,
  predicate = EXCLUDED.predicate,
  template = EXCLUDED.template,
  evidence = EXCLUDED.evidence;

CREATE TABLE IF NOT EXISTS pf_insight_instances (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id     UUID NOT NULL,
  rule_key      TEXT NOT NULL REFERENCES pf_insight_rules(rule_key),
  period_start  DATE NOT NULL,
  period_end    DATE NOT NULL,
  severity      SMALLINT NOT NULL,
  facts         JSONB NOT NULL,
  generated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  dismissed_at  TIMESTAMPTZ,
  UNIQUE (person_id, rule_key, period_end)
);

CREATE TABLE IF NOT EXISTS pf_insight_evidence (
  insight_id   UUID NOT NULL REFERENCES pf_insight_instances(id) ON DELETE CASCADE,
  source_table TEXT NOT NULL,
  source_id    TEXT NOT NULL,
  PRIMARY KEY (insight_id, source_table, source_id)
);

CREATE TABLE IF NOT EXISTS pf_insight_suppressions (
  person_id   UUID NOT NULL,
  rule_key    TEXT NOT NULL,
  reason      TEXT NOT NULL,
  details     JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_pf_insight_active
  ON pf_insight_instances (person_id, dismissed_at, period_end DESC);
CREATE INDEX IF NOT EXISTS ix_pf_goal_active
  ON pf_goals (person_id, status) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS ix_pf_matrix_person
  ON pf_matrix_periods (person_id, period_end DESC);

-- Median monthly outflow over continuity-ok periods. Median, not mean.
CREATE OR REPLACE FUNCTION pf_median_monthly_outflow_cents(p_person UUID, p_since DATE)
RETURNS BIGINT
LANGUAGE sql
STABLE
AS $$
  SELECT percentile_disc(0.5) WITHIN GROUP (ORDER BY outflow_cents)::bigint
  FROM pf_matrix_periods
  WHERE person_id = p_person
    AND continuity_ok
    AND period_end >= p_since;
$$;

-- Required monthly contribution: integer ceiling (remaining + months - 1) / months.
CREATE OR REPLACE FUNCTION pf_required_monthly_cents(
  p_target_cents BIGINT,
  p_saved_cents BIGINT,
  p_months INTEGER
) RETURNS BIGINT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_months IS NULL OR p_months <= 0 THEN GREATEST(p_target_cents - p_saved_cents, 0)
    ELSE (GREATEST(p_target_cents - p_saved_cents, 0) + p_months - 1) / p_months
  END;
$$;

ALTER TABLE pf_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE pf_goal_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pf_matrix_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE pf_insight_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE pf_insight_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE pf_insight_suppressions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_pf_goals_tenant ON pf_goals;
CREATE POLICY p_pf_goals_tenant ON pf_goals
  USING (person_id::text = current_setting('app.current_person_id', true));

DROP POLICY IF EXISTS p_pf_goal_contrib_tenant ON pf_goal_contributions;
CREATE POLICY p_pf_goal_contrib_tenant ON pf_goal_contributions
  USING (
    EXISTS (
      SELECT 1 FROM pf_goals g
      WHERE g.id = goal_id
        AND g.person_id::text = current_setting('app.current_person_id', true)
    )
  );

DROP POLICY IF EXISTS p_pf_matrix_tenant ON pf_matrix_periods;
CREATE POLICY p_pf_matrix_tenant ON pf_matrix_periods
  USING (person_id::text = current_setting('app.current_person_id', true));

DROP POLICY IF EXISTS p_pf_insight_tenant ON pf_insight_instances;
CREATE POLICY p_pf_insight_tenant ON pf_insight_instances
  USING (person_id::text = current_setting('app.current_person_id', true));

DROP POLICY IF EXISTS p_pf_insight_ev_tenant ON pf_insight_evidence;
CREATE POLICY p_pf_insight_ev_tenant ON pf_insight_evidence
  USING (
    EXISTS (
      SELECT 1 FROM pf_insight_instances i
      WHERE i.id = insight_id
        AND i.person_id::text = current_setting('app.current_person_id', true)
    )
  );

DROP POLICY IF EXISTS p_pf_insight_sup_tenant ON pf_insight_suppressions;
CREATE POLICY p_pf_insight_sup_tenant ON pf_insight_suppressions
  USING (person_id::text = current_setting('app.current_person_id', true));
