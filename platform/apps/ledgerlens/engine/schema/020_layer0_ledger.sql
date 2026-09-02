-- Layer 0: company double-entry ledger, usage/cost, quota, subscription detection.
-- Table names match this engine: organizations, profiles, statements, transactions.
-- Append-only journal. Corrections are reversing entries.

CREATE TABLE IF NOT EXISTS account (
  id        BIGSERIAL PRIMARY KEY,
  code      TEXT NOT NULL UNIQUE,
  kind      TEXT NOT NULL CHECK (kind IN
              ('asset','liability','equity','revenue','expense')),
  name      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS journal_entry (
  id          BIGSERIAL PRIMARY KEY,
  occurred_at TIMESTAMPTZ NOT NULL,
  source      TEXT NOT NULL,
  source_ref  TEXT,
  memo        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source, source_ref)
);

CREATE TABLE IF NOT EXISTS journal_line (
  id           BIGSERIAL PRIMARY KEY,
  entry_id     BIGINT NOT NULL REFERENCES journal_entry(id),
  account_id   BIGINT NOT NULL REFERENCES account(id),
  amount_cents BIGINT NOT NULL,
  org_id       BIGINT REFERENCES organizations(id)
);

CREATE INDEX IF NOT EXISTS ix_journal_line_entry ON journal_line (entry_id);
CREATE INDEX IF NOT EXISTS ix_journal_line_org ON journal_line (org_id);

CREATE OR REPLACE FUNCTION assert_entry_balances() RETURNS trigger AS $$
DECLARE s BIGINT;
BEGIN
  SELECT COALESCE(SUM(amount_cents), 0) INTO s
  FROM journal_line WHERE entry_id = NEW.entry_id;
  IF s <> 0 THEN
    RAISE EXCEPTION 'journal_entry % does not balance (sum=%)', NEW.entry_id, s;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_entry_balances ON journal_line;
CREATE CONSTRAINT TRIGGER trg_entry_balances
  AFTER INSERT OR UPDATE ON journal_line
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION assert_entry_balances();

CREATE OR REPLACE FUNCTION forbid_journal_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% is append-only; post a reversing entry', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_journal_entry_immutable ON journal_entry;
CREATE TRIGGER trg_journal_entry_immutable
  BEFORE UPDATE OR DELETE ON journal_entry
  FOR EACH ROW EXECUTE FUNCTION forbid_journal_mutation();

DROP TRIGGER IF EXISTS trg_journal_line_immutable ON journal_line;
CREATE TRIGGER trg_journal_line_immutable
  BEFORE UPDATE OR DELETE ON journal_line
  FOR EACH ROW EXECUTE FUNCTION forbid_journal_mutation();

INSERT INTO account (code, kind, name) VALUES
  ('cash', 'asset', 'Cash'),
  ('stripe_clearing', 'asset', 'Stripe clearing'),
  ('unearned_revenue', 'liability', 'Unearned revenue'),
  ('revenue:subscription', 'revenue', 'Subscription revenue'),
  ('cogs:ocr', 'expense', 'OCR cost of goods'),
  ('cogs:compute', 'expense', 'Compute cost of goods'),
  ('cogs:storage', 'expense', 'Storage cost of goods')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, kind = EXCLUDED.kind;

-- Usage metering. UNIQUE (statement_id, metric) so OCR retries cannot double-bill.
CREATE TABLE IF NOT EXISTS usage_event (
  id            BIGSERIAL PRIMARY KEY,
  org_id        BIGINT NOT NULL REFERENCES organizations(id),
  metric        TEXT NOT NULL,
  quantity      BIGINT NOT NULL,
  occurred_at   TIMESTAMPTZ NOT NULL,
  statement_id  BIGINT REFERENCES statements(id),
  CONSTRAINT uq_usage_statement_metric UNIQUE (statement_id, metric)
);

CREATE TABLE IF NOT EXISTS cost_event (
  id            BIGSERIAL PRIMARY KEY,
  org_id        BIGINT REFERENCES organizations(id),
  statement_id  BIGINT REFERENCES statements(id),
  category      TEXT NOT NULL,
  provider      TEXT NOT NULL,
  units         BIGINT NOT NULL,
  cost_micros   BIGINT NOT NULL,
  occurred_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_cost_event_org ON cost_event (org_id, occurred_at DESC);

-- Adobe meters Document Transactions (1 per 5 pages, 500 txn/mo free as of 2026).
-- We reserve PAGE units against a 2500-page ceiling so Budget and SQL agree.
CREATE TABLE IF NOT EXISTS provider_quota (
  provider     TEXT NOT NULL,
  period_month DATE NOT NULL,
  limit_units  BIGINT NOT NULL,
  used_units   BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (provider, period_month)
);

CREATE OR REPLACE FUNCTION reserve_provider_quota(
  p_provider TEXT,
  p_units BIGINT
) RETURNS BIGINT AS $$
DECLARE
  v_month DATE := date_trunc('month', timezone('utc', now()))::date;
  v_limit BIGINT;
  v_used  BIGINT;
BEGIN
  v_limit := CASE
    WHEN p_provider = 'adobe_extract' THEN 2500
    WHEN p_provider = 'textract' THEN 0
    ELSE 2147483647
  END;

  INSERT INTO provider_quota (provider, period_month, limit_units, used_units)
  VALUES (p_provider, v_month, v_limit, 0)
  ON CONFLICT (provider, period_month) DO NOTHING;

  UPDATE provider_quota
     SET used_units = used_units + p_units
   WHERE provider = p_provider
     AND period_month = v_month
     AND used_units + p_units <= limit_units
  RETURNING used_units INTO v_used;

  RETURN v_used;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS entitlement (
  org_id       BIGINT PRIMARY KEY REFERENCES organizations(id),
  plan_code    TEXT NOT NULL,
  pages_quota  INTEGER NOT NULL,
  seats        INTEGER NOT NULL,
  status       TEXT NOT NULL CHECK (status IN
                 ('trialing','active','past_due','canceled')),
  valid_until  TIMESTAMPTZ NOT NULL,
  updated_from TEXT
);

CREATE TABLE IF NOT EXISTS webhook_event (
  provider_event_id TEXT PRIMARY KEY,
  provider          TEXT NOT NULL,
  payload           JSONB NOT NULL,
  received_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at      TIMESTAMPTZ,
  error             TEXT
);

-- Store the grouping key; do not normalize at query time.
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS merchant_norm TEXT;
CREATE INDEX IF NOT EXISTS ix_txn_merchant_norm
  ON transactions (entity_id, merchant_norm);

CREATE TABLE IF NOT EXISTS ocr_provider (
  name                  TEXT PRIMARY KEY,
  cost_per_page_micros  BIGINT NOT NULL DEFAULT 0
);

INSERT INTO ocr_provider (name, cost_per_page_micros) VALUES
  ('pdfplumber', 0),
  ('ocrmypdf_tesseract', 0),
  ('paddle_ppstructure', 0),
  ('docling', 0),
  ('adobe_extract', 0),
  ('textract', 0)
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS detected_subscription (
  id             BIGSERIAL PRIMARY KEY,
  profile_id     BIGINT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  merchant_norm  TEXT NOT NULL,
  cadence        TEXT NOT NULL,
  amount_type    TEXT NOT NULL CHECK (amount_type IN ('fixed','variable')),
  typical_cents  BIGINT NOT NULL,
  last_cents     BIGINT NOT NULL,
  confidence     SMALLINT NOT NULL CHECK (confidence BETWEEN 0 AND 100),
  status         TEXT NOT NULL CHECK (status IN ('active','lapsed','dismissed')),
  first_seen     DATE NOT NULL,
  last_seen      DATE NOT NULL,
  next_expected  DATE,
  CONSTRAINT uq_detected_sub UNIQUE (profile_id, merchant_norm)
);

ALTER TABLE detected_subscription ADD COLUMN IF NOT EXISTS last_cents BIGINT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS subscription_occurrence (
  subscription_id BIGINT NOT NULL REFERENCES detected_subscription(id) ON DELETE CASCADE,
  transaction_id  BIGINT NOT NULL REFERENCES transactions(id),
  PRIMARY KEY (subscription_id, transaction_id)
);

CREATE INDEX IF NOT EXISTS ix_detected_sub_profile
  ON detected_subscription (profile_id, status);

INSERT INTO insight_rule (
  rule_key, severity, requires, min_periods, predicate, template, evidence, enabled
) VALUES
(
  'subscription_price_increase',
  2,
  ARRAY['typical_cents', 'last_cents', 'merchant_norm'],
  3,
  '{"and":[{">":[{"var":"last_cents"},{"var":"typical_cents"}]},{">":[{"var":"typical_cents"},0]}]}'::jsonb,
  '{merchant_norm} went from {typical_display} to {last_display}.',
  ARRAY['transaction_ids'],
  false
),
(
  'duplicate_service_detected',
  1,
  ARRAY['merchant_a', 'merchant_b'],
  3,
  '{"==":[1,1]}'::jsonb,
  '{merchant_a} and {merchant_b} look like overlapping services.',
  ARRAY['transaction_ids'],
  false
),
(
  'lapsed_but_still_billing',
  2,
  ARRAY['merchant_norm', 'last_seen'],
  3,
  '{"==":[{"var":"still_billing"}, true]}'::jsonb,
  '{merchant_norm} was expected to lapse but still billed on {last_seen}.',
  ARRAY['transaction_ids'],
  false
)
ON CONFLICT (rule_key) DO UPDATE SET
  severity = EXCLUDED.severity,
  requires = EXCLUDED.requires,
  predicate = EXCLUDED.predicate,
  template = EXCLUDED.template,
  evidence = EXCLUDED.evidence,
  enabled = EXCLUDED.enabled;

-- Subqueries, not a three-way join: journal_line ⨯ cost_event would fan out.
CREATE OR REPLACE VIEW org_gross_margin AS
SELECT
  o.id AS org_id,
  COALESCE(r.revenue, 0) AS revenue,
  COALESCE(c.cogs_cents, 0) AS cogs_cents
FROM organizations o
LEFT JOIN (
  SELECT jl.org_id, SUM(jl.amount_cents) AS revenue
  FROM journal_line jl
  JOIN account a ON a.id = jl.account_id
  WHERE a.code = 'revenue:subscription'
  GROUP BY jl.org_id
) r ON r.org_id = o.id
LEFT JOIN (
  SELECT org_id, (SUM(cost_micros) / 10000)::bigint AS cogs_cents
  FROM cost_event
  GROUP BY org_id
) c ON c.org_id = o.id;
