-- Workspace ledger (labels, amounts, activity). person_id is the Profile UUID.
CREATE TABLE IF NOT EXISTS ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,
  flow TEXT NOT NULL CHECK (flow IN ('income', 'expense', 'debt')),
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  date DATE NOT NULL,
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'ocr', 'import', 'api')),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ledger_person ON ledger_entries(person_id);
CREATE INDEX IF NOT EXISTS idx_ledger_date ON ledger_entries(person_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_flow ON ledger_entries(person_id, flow);

CREATE TABLE IF NOT EXISTS ledger_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,
  kind TEXT NOT NULL,
  summary TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_person ON ledger_activity(person_id, created_at DESC);
