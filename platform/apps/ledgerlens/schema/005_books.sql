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
  p_lines JSONB
) RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  entry_id UUID;
  line_count INT;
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

  INSERT INTO books_journal_entry (person_id, occurred_at, source, source_ref, memo)
  VALUES (p_person, p_occurred, p_source, NULLIF(p_source_ref, ''), p_memo)
  RETURNING id INTO entry_id;

  INSERT INTO books_journal_line (entry_id, account_id, amount_cents, person_id)
  SELECT entry_id, a.id, (l->>'amount_cents')::bigint, p_person
  FROM jsonb_array_elements(p_lines) l
  JOIN books_account a ON a.code = l->>'account_code';

  IF (SELECT COUNT(*) FROM books_journal_line WHERE entry_id = books_post.entry_id) <> line_count THEN
    RAISE EXCEPTION 'books_post: unknown account_code in lines';
  END IF;

  RETURN entry_id;
END;
$$;

-- Reverse by posting the negated lines. Original rows stay.
CREATE OR REPLACE FUNCTION books_reverse(p_entry UUID, p_memo TEXT)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  src books_journal_entry%ROWTYPE;
  new_id UUID;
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

  new_id := books_post(
    src.person_id,
    now(),
    src.source,
    NULL,
    COALESCE(p_memo, 'reversal of ' || p_entry::text),
    lines
  );
  -- reverses_id cannot UPDATE the original (append-only). Stamp on the new row via insert above
  -- would require a column default. New entries store the link in memo; optional insert used
  -- a dedicated column only if we insert it at post time.
  RETURN new_id;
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
-- Detected subscriptions (pattern over pf_transactions; not Stripe)
-- ---------------------------------------------------------------------------
ALTER TABLE pf_transactions
  ADD COLUMN IF NOT EXISTS merchant_norm TEXT;

CREATE INDEX IF NOT EXISTS ix_pf_txn_merchant_norm
  ON pf_transactions (person_id, merchant_norm, posted_date);

CREATE TABLE IF NOT EXISTS detected_subscription (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id      UUID NOT NULL,
  merchant_norm  TEXT NOT NULL,
  cadence        TEXT NOT NULL,
  amount_type    TEXT NOT NULL CHECK (amount_type IN ('fixed','variable')),
  typical_cents  BIGINT NOT NULL,
  confidence     SMALLINT NOT NULL CHECK (confidence BETWEEN 0 AND 100),
  status         TEXT NOT NULL CHECK (status IN ('active','lapsed','dismissed')),
  first_seen     DATE NOT NULL,
  last_seen      DATE NOT NULL,
  next_expected  DATE,
  prior_cents    BIGINT,
  UNIQUE (person_id, merchant_norm)
);

CREATE TABLE IF NOT EXISTS subscription_occurrence (
  subscription_id UUID NOT NULL REFERENCES detected_subscription(id) ON DELETE CASCADE,
  transaction_id  UUID NOT NULL REFERENCES pf_transactions(id),
  PRIMARY KEY (subscription_id, transaction_id)
);
