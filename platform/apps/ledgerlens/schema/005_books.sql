-- Layer 0: double-entry books, cost/quota, detected subscriptions.
-- Integer cents (and micros for sub-cent COGS). No Stripe tables here (step 4).
-- person_id is the Profile Service UUID. Run: ./scripts/apply-schema.sh schema/005_books.sql

-- ---------------------------------------------------------------------------
-- Chart of accounts + immutable journal
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS books_account (
  id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code   TEXT NOT NULL UNIQUE,
  kind   TEXT NOT NULL CHECK (kind IN ('asset','liability','equity','revenue','expense')),
  name   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS books_journal_entry (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id    UUID NOT NULL,
  occurred_at  TIMESTAMPTZ NOT NULL,
  source       TEXT NOT NULL,
  source_ref   TEXT,
  memo         TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  reverses_id  UUID REFERENCES books_journal_entry(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS books_journal_entry_source_ref
  ON books_journal_entry (source, source_ref)
  WHERE source_ref IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_books_entry_person
  ON books_journal_entry (person_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS books_journal_line (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id     UUID NOT NULL REFERENCES books_journal_entry(id),
  account_id   UUID NOT NULL REFERENCES books_account(id),
  amount_cents BIGINT NOT NULL,
  person_id    UUID NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_books_line_entry ON books_journal_line (entry_id);
CREATE INDEX IF NOT EXISTS ix_books_line_account ON books_journal_line (account_id);

CREATE OR REPLACE FUNCTION books_assert_entry_balances() RETURNS trigger AS $$
DECLARE s BIGINT;
BEGIN
  SELECT COALESCE(SUM(amount_cents), 0) INTO s
  FROM books_journal_line WHERE entry_id = NEW.entry_id;
  IF s <> 0 THEN
    RAISE EXCEPTION 'journal_entry % does not balance (sum=%)', NEW.entry_id, s;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_books_entry_balances ON books_journal_line;
CREATE CONSTRAINT TRIGGER trg_books_entry_balances
  AFTER INSERT OR UPDATE ON books_journal_line
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION books_assert_entry_balances();

CREATE OR REPLACE FUNCTION books_forbid_mutate() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'books journal is append-only; post a reversing entry';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_books_entry_no_mutate ON books_journal_entry;
CREATE TRIGGER trg_books_entry_no_mutate
  BEFORE UPDATE OR DELETE ON books_journal_entry
  FOR EACH ROW EXECUTE FUNCTION books_forbid_mutate();

DROP TRIGGER IF EXISTS trg_books_line_no_mutate ON books_journal_line;
CREATE TRIGGER trg_books_line_no_mutate
  BEFORE UPDATE OR DELETE ON books_journal_line
  FOR EACH ROW EXECUTE FUNCTION books_forbid_mutate();

INSERT INTO books_account (code, kind, name) VALUES
  ('cash', 'asset', 'Cash'),
  ('accounts_receivable', 'asset', 'Accounts receivable'),
  ('revenue:subscription', 'revenue', 'Subscription revenue'),
  ('expense:ocr', 'expense', 'OCR'),
  ('expense:compute', 'expense', 'Compute'),
  ('expense:storage', 'expense', 'Storage')
ON CONFLICT (code) DO NOTHING;

-- Post a balanced entry in one transaction (Neon-safe).
CREATE OR REPLACE FUNCTION books_post(
  p_person UUID,
  p_occurred TIMESTAMPTZ,
  p_source TEXT,
  p_source_ref TEXT,
  p_memo TEXT,
  p_lines JSONB,
  p_reverses UUID DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  v_entry_id UUID;
  line_count INT;
  inserted INT;
  s BIGINT;
BEGIN
  IF jsonb_typeof(p_lines) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'books_post lines must be a JSON array';
  END IF;
  SELECT COUNT(*) INTO line_count FROM jsonb_array_elements(p_lines);
  IF line_count < 2 THEN
    RAISE EXCEPTION 'books_post needs at least two lines';
  END IF;

  SELECT COALESCE(SUM((l->>'amount_cents')::bigint), 0) INTO s
  FROM jsonb_array_elements(p_lines) l;
  IF s <> 0 THEN
    RAISE EXCEPTION 'books_post does not balance (sum=%)', s;
  END IF;

  INSERT INTO books_journal_entry (person_id, occurred_at, source, source_ref, memo, reverses_id)
  VALUES (p_person, p_occurred, p_source, NULLIF(p_source_ref, ''), p_memo, p_reverses)
  RETURNING id INTO v_entry_id;

  INSERT INTO books_journal_line (entry_id, account_id, amount_cents, person_id)
  SELECT v_entry_id, a.id, (l->>'amount_cents')::bigint, p_person
  FROM jsonb_array_elements(p_lines) l
  JOIN books_account a ON a.code = l->>'account_code';

  GET DIAGNOSTICS inserted = ROW_COUNT;
  IF inserted <> line_count THEN
    RAISE EXCEPTION 'books_post: unknown account_code in lines';
  END IF;

  RETURN v_entry_id;
END;
$$;

CREATE OR REPLACE FUNCTION books_reverse(p_entry UUID, p_memo TEXT)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  src books_journal_entry%ROWTYPE;
  lines JSONB;
BEGIN
  SELECT * INTO src FROM books_journal_entry WHERE id = p_entry;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'books_reverse: entry % not found', p_entry;
  END IF;

  SELECT jsonb_agg(jsonb_build_object(
    'account_code', a.code,
    'amount_cents', -jl.amount_cents
  )) INTO lines
  FROM books_journal_line jl
  JOIN books_account a ON a.id = jl.account_id
  WHERE jl.entry_id = p_entry;

  RETURN books_post(
    src.person_id,
    now(),
    src.source,
    NULL,
    COALESCE(p_memo, 'reversal of ' || p_entry::text),
    lines,
    p_entry
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- Unit economics: micro-dollars (1e-6 USD) so fractions of a cent stay integers
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS books_cost_event (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id     UUID,
  statement_id  TEXT,
  category      TEXT NOT NULL,
  provider      TEXT NOT NULL,
  units         BIGINT NOT NULL,
  cost_micros   BIGINT NOT NULL,
  occurred_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_books_cost_person ON books_cost_event (person_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS books_provider_quota (
  provider     TEXT NOT NULL,
  period_month DATE NOT NULL,
  limit_units  BIGINT NOT NULL,
  used_units   BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (provider, period_month)
);

-- Verify Adobe's current free-tier page cap before relying on 2500.
INSERT INTO books_provider_quota (provider, period_month, limit_units, used_units)
VALUES ('adobe', date_trunc('month', CURRENT_DATE)::date, 2500, 0)
ON CONFLICT (provider, period_month) DO NOTHING;

CREATE OR REPLACE FUNCTION books_reserve_quota(
  p_provider TEXT,
  p_month DATE,
  p_units BIGINT
) RETURNS BIGINT
LANGUAGE plpgsql
AS $$
DECLARE used BIGINT;
BEGIN
  INSERT INTO books_provider_quota (provider, period_month, limit_units, used_units)
  VALUES (p_provider, p_month, 2500, 0)
  ON CONFLICT (provider, period_month) DO NOTHING;

  UPDATE books_provider_quota
     SET used_units = used_units + p_units
   WHERE provider = p_provider
     AND period_month = p_month
     AND used_units + p_units <= limit_units
  RETURNING used_units INTO used;

  RETURN used;
END;
$$;

-- ---------------------------------------------------------------------------
-- Detected subscriptions live in schema/005_layer0.sql (pf_detected_subscriptions).
-- merchant_norm is added there too; IF NOT EXISTS makes a second ALTER safe.
-- ---------------------------------------------------------------------------
ALTER TABLE pf_transactions
  ADD COLUMN IF NOT EXISTS merchant_norm TEXT;
