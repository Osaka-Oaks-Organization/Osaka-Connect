-- Stage 10: insight cards + savings goals.
-- Consumes matrix_period_totals only (never raw transactions) for insights.
-- Table names match this engine: profiles / entities / transactions.

CREATE TABLE IF NOT EXISTS matrix_period_totals (
  id                   BIGSERIAL PRIMARY KEY,
  profile_id           BIGINT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  period_start         DATE NOT NULL,
  period_end           DATE NOT NULL,
  inflow_cents         BIGINT NOT NULL DEFAULT 0,
  outflow_cents        BIGINT NOT NULL DEFAULT 0,
  liquid_balance_cents BIGINT NOT NULL DEFAULT 0,
  reconciled           BOOLEAN NOT NULL DEFAULT false,
  statement_ids        BIGINT[] NOT NULL DEFAULT '{}',
  UNIQUE (profile_id, period_end)
);

CREATE TABLE IF NOT EXISTS insight_rule (
  rule_key     TEXT PRIMARY KEY,
  severity     SMALLINT NOT NULL,
  requires     TEXT[] NOT NULL,
  min_periods  SMALLINT NOT NULL DEFAULT 3,
  predicate    JSONB NOT NULL,
  template     TEXT NOT NULL,
  evidence     TEXT[] NOT NULL DEFAULT '{}',
  enabled      BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS savings_goal (
  id                BIGSERIAL PRIMARY KEY,
  profile_id        BIGINT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  target_cents      BIGINT NOT NULL CHECK (target_cents > 0),
  target_date       DATE NOT NULL,
  funding_entity_id BIGINT REFERENCES entities(id),
  status            TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','met','abandoned')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT goal_name_unique UNIQUE (profile_id, name)
);

CREATE OR REPLACE FUNCTION goal_name_immutable() RETURNS trigger AS $$
BEGIN
  IF NEW.name IS DISTINCT FROM OLD.name THEN
    RAISE EXCEPTION 'savings_goal.name is immutable (id=%)', OLD.id;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_goal_name_immutable ON savings_goal;
CREATE TRIGGER trg_goal_name_immutable
  BEFORE UPDATE ON savings_goal
  FOR EACH ROW EXECUTE FUNCTION goal_name_immutable();

CREATE TABLE IF NOT EXISTS goal_contribution (
  id             BIGSERIAL PRIMARY KEY,
  goal_id        BIGINT NOT NULL REFERENCES savings_goal(id) ON DELETE CASCADE,
  transaction_id BIGINT NOT NULL REFERENCES transactions(id),
  amount_cents   BIGINT NOT NULL CHECK (amount_cents <> 0),
  match_rule     TEXT NOT NULL,
  confidence     SMALLINT NOT NULL CHECK (confidence BETWEEN 0 AND 100),
  UNIQUE (goal_id, transaction_id)
);

CREATE TABLE IF NOT EXISTS insight_instance (
  id            BIGSERIAL PRIMARY KEY,
  profile_id    BIGINT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rule_key      TEXT NOT NULL,
  period_start  DATE NOT NULL,
  period_end    DATE NOT NULL,
  severity      SMALLINT NOT NULL,
  facts         JSONB NOT NULL,
  generated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  dismissed_at  TIMESTAMPTZ,
  UNIQUE (profile_id, rule_key, period_end)
);

CREATE TABLE IF NOT EXISTS insight_evidence (
  insight_id   BIGINT NOT NULL REFERENCES insight_instance(id) ON DELETE CASCADE,
  source_table TEXT   NOT NULL CHECK (source_table IN ('statement','transaction','matrix_cell')),
  source_id    BIGINT NOT NULL,
  PRIMARY KEY (insight_id, source_table, source_id)
);

CREATE TABLE IF NOT EXISTS insight_suppression (
  id            BIGSERIAL PRIMARY KEY,
  profile_id    BIGINT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rule_key      TEXT NOT NULL,
  period_end    DATE NOT NULL,
  reason        TEXT NOT NULL,
  generated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (profile_id, rule_key, period_end)
);

CREATE INDEX IF NOT EXISTS ix_insight_active
  ON insight_instance (profile_id, dismissed_at, period_end DESC);
CREATE INDEX IF NOT EXISTS ix_goal_active
  ON savings_goal (profile_id, status) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS ix_matrix_period_profile
  ON matrix_period_totals (profile_id, period_end DESC);

ALTER TABLE savings_goal ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_contribution ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_instance ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_suppression ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_period_totals ENABLE ROW LEVEL SECURITY;
ALTER TABLE insight_rule ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_goal_tenant ON savings_goal;
CREATE POLICY p_goal_tenant ON savings_goal
  USING (profile_id = current_setting('app.profile_id', true)::bigint);

DROP POLICY IF EXISTS p_goal_contrib_tenant ON goal_contribution;
CREATE POLICY p_goal_contrib_tenant ON goal_contribution
  USING (goal_id IN (
    SELECT id FROM savings_goal
    WHERE profile_id = current_setting('app.profile_id', true)::bigint
  ));

DROP POLICY IF EXISTS p_insight_tenant ON insight_instance;
CREATE POLICY p_insight_tenant ON insight_instance
  USING (profile_id = current_setting('app.profile_id', true)::bigint);

DROP POLICY IF EXISTS p_insight_ev_tenant ON insight_evidence;
CREATE POLICY p_insight_ev_tenant ON insight_evidence
  USING (insight_id IN (
    SELECT id FROM insight_instance
    WHERE profile_id = current_setting('app.profile_id', true)::bigint
  ));

DROP POLICY IF EXISTS p_insight_sup_tenant ON insight_suppression;
CREATE POLICY p_insight_sup_tenant ON insight_suppression
  USING (profile_id = current_setting('app.profile_id', true)::bigint);

DROP POLICY IF EXISTS p_matrix_period_tenant ON matrix_period_totals;
CREATE POLICY p_matrix_period_tenant ON matrix_period_totals
  USING (profile_id = current_setting('app.profile_id', true)::bigint);

-- Rules are global reference data; readable by any tenant session.
DROP POLICY IF EXISTS p_insight_rule_read ON insight_rule;
CREATE POLICY p_insight_rule_read ON insight_rule FOR SELECT USING (true);

-- Integer median of monthly outflow over reconciled periods (percentile_disc).
CREATE OR REPLACE FUNCTION median_monthly_outflow_cents(
  p_profile_id BIGINT,
  p_since DATE
) RETURNS BIGINT AS $$
  SELECT percentile_disc(0.5) WITHIN GROUP (ORDER BY outflow_cents)::bigint
  FROM matrix_period_totals
  WHERE profile_id = p_profile_id
    AND reconciled
    AND period_end >= p_since;
$$ LANGUAGE sql STABLE;

-- Ceiling division: (remaining + months - 1) / months. Never negative.
CREATE OR REPLACE FUNCTION required_monthly_cents(
  p_target_cents BIGINT,
  p_saved_cents BIGINT,
  p_months_remaining INTEGER
) RETURNS BIGINT AS $$
BEGIN
  IF p_months_remaining IS NULL OR p_months_remaining <= 0 THEN
    RETURN NULL;
  END IF;
  RETURN (GREATEST(p_target_cents - p_saved_cents, 0)
          + p_months_remaining - 1) / p_months_remaining;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION refresh_matrix_period_totals(p_profile_id BIGINT)
RETURNS INTEGER AS $$
DECLARE
  v_entity_id BIGINT;
  v_rows INTEGER;
BEGIN
  SELECT entity_id INTO v_entity_id FROM profiles WHERE id = p_profile_id;
  IF v_entity_id IS NULL THEN
    RAISE EXCEPTION 'profile % not found', p_profile_id;
  END IF;

  DELETE FROM matrix_period_totals WHERE profile_id = p_profile_id;

  INSERT INTO matrix_period_totals (
    profile_id, period_start, period_end,
    inflow_cents, outflow_cents, liquid_balance_cents,
    reconciled, statement_ids
  )
  SELECT
    p_profile_id,
    flows.period_start,
    flows.period_end,
    flows.inflow_cents,
    flows.outflow_cents,
    COALESCE(liq.liquid_balance_cents, 0),
    flows.reconciled,
    flows.statement_ids
  FROM (
    SELECT
      MIN(s.period_start) AS period_start,
      s.period_end,
      COALESCE(SUM(CASE
        WHEN t.amount_cents > 0 AND t.category_kind::text <> 'transfer'
        THEN t.amount_cents ELSE 0 END), 0) AS inflow_cents,
      COALESCE(SUM(CASE
        WHEN t.amount_cents < 0 AND t.category_kind::text <> 'transfer'
        THEN -t.amount_cents ELSE 0 END), 0) AS outflow_cents,
      BOOL_AND(s.reconciled) AS reconciled,
      ARRAY_AGG(DISTINCT s.id) AS statement_ids
    FROM statements s
    LEFT JOIN transactions t ON t.statement_id = s.id
    WHERE s.entity_id = v_entity_id
      AND s.period_end IS NOT NULL
    GROUP BY s.period_end
  ) flows
  LEFT JOIN (
    SELECT period_end, SUM(COALESCE(closing_cents, 0)) AS liquid_balance_cents
    FROM statements
    WHERE entity_id = v_entity_id
      AND period_end IS NOT NULL
      AND account_type::text IN ('checking', 'savings')
    GROUP BY period_end
  ) liq ON liq.period_end = flows.period_end;

  GET DIAGNOSTICS v_rows = ROW_COUNT;
  RETURN v_rows;
END;
$$ LANGUAGE plpgsql;

-- Arithmetic + gating for the runway family. Predicate evaluation stays in Python (JSONLogic).
CREATE OR REPLACE FUNCTION evaluate_runway_facts(p_profile_id BIGINT)
RETURNS TABLE (
  suppressed TEXT,
  liquid_balance_cents BIGINT,
  median_monthly_outflow_cents BIGINT,
  period_start DATE,
  period_end DATE,
  statement_ids BIGINT[],
  period_count INTEGER
) AS $$
DECLARE
  v_count INTEGER;
  v_latest matrix_period_totals%ROWTYPE;
  v_median BIGINT;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM matrix_period_totals
  WHERE profile_id = p_profile_id AND reconciled;

  IF v_count < 3 THEN
    suppressed := 'insufficient_history';
    liquid_balance_cents := NULL;
    median_monthly_outflow_cents := NULL;
    period_start := NULL;
    period_end := NULL;
    statement_ids := '{}';
    period_count := v_count;
    RETURN NEXT;
    RETURN;
  END IF;

  SELECT * INTO v_latest
  FROM matrix_period_totals
  WHERE profile_id = p_profile_id AND reconciled
  ORDER BY period_end DESC
  LIMIT 1;

  SELECT percentile_disc(0.5) WITHIN GROUP (ORDER BY m.outflow_cents)::bigint
    INTO v_median
  FROM matrix_period_totals m
  WHERE m.profile_id = p_profile_id AND m.reconciled;

  IF v_median IS NULL OR v_median = 0 THEN
    suppressed := 'zero_median_outflow';
    liquid_balance_cents := v_latest.liquid_balance_cents;
    median_monthly_outflow_cents := COALESCE(v_median, 0);
    period_start := v_latest.period_start;
    period_end := v_latest.period_end;
    statement_ids := v_latest.statement_ids;
    period_count := v_count;
    RETURN NEXT;
    RETURN;
  END IF;

  suppressed := NULL;
  liquid_balance_cents := v_latest.liquid_balance_cents;
  median_monthly_outflow_cents := v_median;
  period_start := v_latest.period_start;
  period_end := v_latest.period_end;
  statement_ids := v_latest.statement_ids;
  period_count := v_count;
  RETURN NEXT;
END;
$$ LANGUAGE plpgsql STABLE;

INSERT INTO insight_rule (
  rule_key, severity, requires, min_periods, predicate, template, evidence, enabled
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
  ARRAY['statement_ids'],
  true
)
ON CONFLICT (rule_key) DO UPDATE SET
  severity = EXCLUDED.severity,
  requires = EXCLUDED.requires,
  min_periods = EXCLUDED.min_periods,
  predicate = EXCLUDED.predicate,
  template = EXCLUDED.template,
  evidence = EXCLUDED.evidence,
  enabled = EXCLUDED.enabled;
