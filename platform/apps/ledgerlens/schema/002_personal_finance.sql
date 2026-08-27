-- Personal finance core. person_id is the Profile Service UUID (no FK).
-- Run against LedgerLens DATABASE_URL (Neon / local Postgres).

CREATE TABLE IF NOT EXISTS pf_accounts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id     UUID NOT NULL,
  provider_id   TEXT,
  institution   TEXT NOT NULL DEFAULT 'Manual',
  name          TEXT NOT NULL,
  type          TEXT NOT NULL CHECK (type IN ('depository','credit','loan','investment')),
  subtype       TEXT,
  current_bal   NUMERIC(14,2) DEFAULT 0,
  available_bal NUMERIC(14,2),
  currency      CHAR(3) DEFAULT 'USD',
  is_manual     BOOLEAN DEFAULT TRUE,
  last_synced   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pf_accounts_person ON pf_accounts (person_id);

CREATE TABLE IF NOT EXISTS pf_categories (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id  UUID,
  slug       TEXT NOT NULL,
  name       TEXT NOT NULL,
  grp        TEXT NOT NULL CHECK (grp IN ('income','expense','transfer','debt','fee')),
  UNIQUE (person_id, slug)
);

CREATE TABLE IF NOT EXISTS pf_transactions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id        UUID NOT NULL,
  account_id       UUID REFERENCES pf_accounts(id) ON DELETE SET NULL,
  provider_txn_id  TEXT,
  posted_date      DATE NOT NULL,
  authorized_date  DATE,
  amount           NUMERIC(14,2) NOT NULL,
  merchant_raw     TEXT,
  merchant_clean   TEXT,
  category_slug    TEXT NOT NULL DEFAULT 'uncategorized',
  category_source  TEXT NOT NULL DEFAULT 'none'
                   CHECK (category_source IN ('provider','rule','model','user','none')),
  is_pending       BOOLEAN DEFAULT FALSE,
  is_transfer      BOOLEAN DEFAULT FALSE,
  is_recurring     BOOLEAN DEFAULT FALSE,
  notes            TEXT,
  tags             TEXT[] DEFAULT '{}',
  split_parent_id  UUID,
  created_at       TIMESTAMPTZ DEFAULT now(),
  UNIQUE (person_id, provider_txn_id)
);
CREATE INDEX IF NOT EXISTS idx_pf_txn_person_date ON pf_transactions (person_id, posted_date DESC);
CREATE INDEX IF NOT EXISTS idx_pf_txn_category ON pf_transactions (person_id, category_slug);

CREATE TABLE IF NOT EXISTS pf_category_rules (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id  UUID NOT NULL,
  priority   INT NOT NULL DEFAULT 100,
  match      JSONB NOT NULL DEFAULT '{}',
  set        JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pf_rules_person ON pf_category_rules (person_id, priority DESC);

-- User recategorizes → training row. Re-sync never overwrites these.
CREATE TABLE IF NOT EXISTS pf_merchant_memory (
  person_id     UUID NOT NULL,
  match_key     TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  updated_at    TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (person_id, match_key)
);

CREATE TABLE IF NOT EXISTS pf_budgets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id     UUID NOT NULL,
  category_slug TEXT NOT NULL,
  model         TEXT NOT NULL DEFAULT 'forecast' CHECK (model IN ('forecast','envelope')),
  assigned      NUMERIC(14,2) NOT NULL DEFAULT 0,
  month         DATE NOT NULL,
  rolled_in     NUMERIC(14,2) DEFAULT 0,
  UNIQUE (person_id, category_slug, month)
);

CREATE TABLE IF NOT EXISTS pf_goals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id       UUID NOT NULL,
  name            TEXT NOT NULL,
  target_amount   NUMERIC(14,2) NOT NULL,
  target_date     DATE NOT NULL,
  account_id      UUID REFERENCES pf_accounts(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pf_net_worth_snapshots (
  person_id  UUID NOT NULL,
  snapped_on DATE NOT NULL,
  net        NUMERIC(14,2) NOT NULL,
  PRIMARY KEY (person_id, snapped_on)
);

CREATE TABLE IF NOT EXISTS pf_work_tickets (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id   UUID NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'bill_negotiate',
  merchant    TEXT NOT NULL,
  amount      NUMERIC(14,2),
  status      TEXT NOT NULL DEFAULT 'open',
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pf_receipts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id    UUID NOT NULL,
  txn_id       UUID REFERENCES pf_transactions(id) ON DELETE SET NULL,
  total        NUMERIC(14,2) NOT NULL,
  receipt_date DATE NOT NULL,
  merchant     TEXT,
  created_at   TIMESTAMPTZ DEFAULT now()
);
