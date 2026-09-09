-- Layer 0 (LedgerLens DATABASE_URL): subscription detection over pf_transactions.
-- Company books (journal/quota/Stripe) live in the statement engine schema.

ALTER TABLE pf_transactions
  ADD COLUMN IF NOT EXISTS merchant_norm TEXT;

UPDATE pf_transactions
SET merchant_norm = upper(trim(regexp_replace(
      coalesce(merchant_clean, merchant_raw, ''),
      '\s+', ' ', 'g')))
WHERE merchant_norm IS NULL;

CREATE INDEX IF NOT EXISTS idx_pf_txn_merchant_norm
  ON pf_transactions (person_id, merchant_norm);

CREATE TABLE IF NOT EXISTS pf_detected_subscriptions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id      UUID NOT NULL,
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
  UNIQUE (person_id, merchant_norm)
);

CREATE TABLE IF NOT EXISTS pf_subscription_occurrences (
  subscription_id UUID NOT NULL REFERENCES pf_detected_subscriptions(id) ON DELETE CASCADE,
  transaction_id  UUID NOT NULL REFERENCES pf_transactions(id),
  PRIMARY KEY (subscription_id, transaction_id)
);

CREATE TABLE IF NOT EXISTS pf_recurring_expenses (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id                UUID NOT NULL,
  detected_subscription_id UUID UNIQUE REFERENCES pf_detected_subscriptions(id) ON DELETE SET NULL,
  source                   TEXT NOT NULL CHECK (source IN ('manual','detected')),
  name                     TEXT NOT NULL,
  merchant_norm            TEXT,
  category_slug            TEXT NOT NULL DEFAULT 'subscriptions',
  amount                   NUMERIC(14,2) NOT NULL,
  cadence                  TEXT NOT NULL CHECK (cadence IN ('weekly','biweekly','monthly','quarterly','annual')),
  next_due_date            DATE NOT NULL,
  status                   TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','lapsed')),
  notes                    TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_pf_detected_sub_person
  ON pf_detected_subscriptions (person_id, status);

CREATE INDEX IF NOT EXISTS ix_pf_recurring_expenses_person
  ON pf_recurring_expenses (person_id, status, next_due_date);

DO $$
BEGIN
  IF to_regclass('public.pf_insight_rules') IS NOT NULL THEN
    INSERT INTO pf_insight_rules (
      rule_key, severity, requires, min_periods, predicate, template, evidence
    ) VALUES (
      'subscription_price_increase',
      2,
      ARRAY['typical_cents', 'last_cents', 'merchant_norm'],
      3,
      '{"and":[{">":[{"var":"last_cents"},{"var":"typical_cents"}]},{">":[{"var":"typical_cents"},0]}]}'::jsonb,
      '{merchant_norm} went from {typical_display} to {last_display}.',
      ARRAY['transaction_ids']
    )
    ON CONFLICT (rule_key) DO UPDATE SET
      severity = EXCLUDED.severity,
      requires = EXCLUDED.requires,
      min_periods = EXCLUDED.min_periods,
      predicate = EXCLUDED.predicate,
      template = EXCLUDED.template,
      evidence = EXCLUDED.evidence;
  END IF;
END $$;

ALTER TABLE pf_detected_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pf_subscription_occurrences ENABLE ROW LEVEL SECURITY;
ALTER TABLE pf_recurring_expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_pf_detected_sub_tenant ON pf_detected_subscriptions;
CREATE POLICY p_pf_detected_sub_tenant ON pf_detected_subscriptions
  USING (person_id::text = current_setting('app.current_person_id', true));

DROP POLICY IF EXISTS p_pf_sub_occ_tenant ON pf_subscription_occurrences;
CREATE POLICY p_pf_sub_occ_tenant ON pf_subscription_occurrences
  USING (
    EXISTS (
      SELECT 1 FROM pf_detected_subscriptions s
      WHERE s.id = subscription_id
        AND s.person_id::text = current_setting('app.current_person_id', true)
    )
  );

DROP POLICY IF EXISTS p_pf_recurring_expenses_tenant ON pf_recurring_expenses;
CREATE POLICY p_pf_recurring_expenses_tenant ON pf_recurring_expenses
  USING (person_id::text = current_setting('app.current_person_id', true));
