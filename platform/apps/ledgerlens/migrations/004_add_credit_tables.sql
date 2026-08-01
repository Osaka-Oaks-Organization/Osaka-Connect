-- Migration: Add credit report and dispute tables
-- Created: 2026-08-01

-- Credit reports uploaded by users
CREATE TABLE IF NOT EXISTS credit_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id VARCHAR NOT NULL,
  
  -- File info
  filename VARCHAR NOT NULL,
  filepath VARCHAR NOT NULL,
  upload_date TIMESTAMP DEFAULT NOW(),
  
  -- Bureau and report metadata
  bureau VARCHAR, -- equifax, experian, transunion
  report_date DATE,
  report_number VARCHAR,
  
  -- Processing status
  status VARCHAR DEFAULT 'uploaded', -- uploaded, processing, parsed, reviewed, error
  processed_at TIMESTAMP,
  processing_time_ms INTEGER,
  
  -- Score estimate
  estimated_score_min INTEGER,
  estimated_score_max INTEGER,
  estimated_score_midpoint INTEGER,
  score_confidence VARCHAR, -- high, moderate, low
  score_rating VARCHAR, -- excellent, very_good, good, fair, poor
  
  -- Metrics
  total_accounts INTEGER,
  open_accounts INTEGER,
  utilization_percentage NUMERIC(5,2),
  late_payments_count INTEGER,
  collections_count INTEGER,
  
  -- Raw parsed data (JSON storage)
  raw_parsed_data JSONB,
  
  -- Error handling
  error_message TEXT,
  
  CONSTRAINT fk_person FOREIGN KEY (person_id) REFERENCES people(person_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_credit_reports_person ON credit_reports(person_id);
CREATE INDEX IF NOT EXISTS idx_credit_reports_status ON credit_reports(status);
CREATE INDEX IF NOT EXISTS idx_credit_reports_bureau ON credit_reports(bureau);
CREATE INDEX IF NOT EXISTS idx_credit_reports_upload_date ON credit_reports(upload_date DESC);

-- Credit report tradelines (accounts)
CREATE TABLE IF NOT EXISTS credit_tradelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_report_id UUID NOT NULL REFERENCES credit_reports(id) ON DELETE CASCADE,
  
  -- Bureau and account info
  bureau VARCHAR NOT NULL,
  creditor_name VARCHAR NOT NULL,
  account_number_masked VARCHAR NOT NULL,
  account_type VARCHAR NOT NULL, -- credit_card, installment, mortgage, auto_loan, etc.
  
  -- Dates
  opened_date DATE,
  closed_date DATE,
  last_reported_date DATE,
  
  -- Amounts
  balance NUMERIC(15,2),
  credit_limit NUMERIC(15,2),
  high_balance NUMERIC(15,2),
  monthly_payment NUMERIC(15,2),
  past_due_amount NUMERIC(15,2),
  
  -- Status
  payment_status VARCHAR, -- current, late_30, late_60, late_90, late_120, charge_off
  account_status VARCHAR, -- open, closed, paid, charge_off, collection
  
  -- Payment history (JSON array of monthly statuses)
  payment_history JSONB,
  
  -- Remarks and source
  remarks TEXT[],
  source_page INTEGER,
  source_text TEXT,
  confidence NUMERIC(3,2),
  
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tradelines_report ON credit_tradelines(credit_report_id);
CREATE INDEX IF NOT EXISTS idx_tradelines_bureau ON credit_tradelines(bureau);
CREATE INDEX IF NOT EXISTS idx_tradelines_status ON credit_tradelines(account_status);
CREATE INDEX IF NOT EXISTS idx_tradelines_creditor ON credit_tradelines(creditor_name);

-- Credit inquiries
CREATE TABLE IF NOT EXISTS credit_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_report_id UUID NOT NULL REFERENCES credit_reports(id) ON DELETE CASCADE,
  
  bureau VARCHAR NOT NULL,
  inquiry_date DATE NOT NULL,
  company_name VARCHAR NOT NULL,
  inquiry_type VARCHAR NOT NULL, -- hard, soft
  
  confidence NUMERIC(3,2),
  
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_report ON credit_inquiries(credit_report_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_date ON credit_inquiries(inquiry_date DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_type ON credit_inquiries(inquiry_type);

-- Public records (bankruptcies, liens, judgments)
CREATE TABLE IF NOT EXISTS credit_public_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_report_id UUID NOT NULL REFERENCES credit_reports(id) ON DELETE CASCADE,
  
  bureau VARCHAR NOT NULL,
  record_type VARCHAR NOT NULL, -- bankruptcy, tax_lien, civil_judgment, foreclosure
  filing_date DATE,
  status VARCHAR,
  amount NUMERIC(15,2),
  
  remarks TEXT[],
  confidence NUMERIC(3,2),
  
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_public_records_report ON credit_public_records(credit_report_id);
CREATE INDEX IF NOT EXISTS idx_public_records_type ON credit_public_records(record_type);

-- Merged cross-bureau accounts
CREATE TABLE IF NOT EXISTS credit_merged_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id VARCHAR NOT NULL,
  
  -- Matched tradeline IDs from different bureaus
  tradeline_ids UUID[] NOT NULL,
  
  -- Match confidence
  match_confidence NUMERIC(3,2),
  
  -- Inconsistencies detected (JSON)
  inconsistencies JSONB,
  
  -- Review status
  needs_review BOOLEAN DEFAULT false,
  reviewed BOOLEAN DEFAULT false,
  
  created_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT fk_person FOREIGN KEY (person_id) REFERENCES people(person_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_merged_accounts_person ON credit_merged_accounts(person_id);
CREATE INDEX IF NOT EXISTS idx_merged_accounts_needs_review ON credit_merged_accounts(needs_review) WHERE needs_review = true;

-- Credit score history (track estimates over time)
CREATE TABLE IF NOT EXISTS credit_score_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id VARCHAR NOT NULL,
  credit_report_id UUID REFERENCES credit_reports(id) ON DELETE CASCADE,
  
  -- Score estimate
  score_min INTEGER NOT NULL,
  score_max INTEGER NOT NULL,
  score_midpoint INTEGER NOT NULL,
  confidence VARCHAR NOT NULL,
  rating VARCHAR NOT NULL,
  
  -- Category scores (JSON)
  category_scores JSONB NOT NULL,
  
  -- Metrics snapshot (JSON)
  metrics JSONB NOT NULL,
  
  -- Recommendations (JSON array)
  recommendations JSONB,
  
  calculated_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT fk_person FOREIGN KEY (person_id) REFERENCES people(person_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_score_history_person ON credit_score_history(person_id);
CREATE INDEX IF NOT EXISTS idx_score_history_date ON credit_score_history(calculated_at DESC);

-- Dispute letters generated
CREATE TABLE IF NOT EXISTS credit_disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id VARCHAR NOT NULL,
  credit_report_id UUID REFERENCES credit_reports(id) ON DELETE SET NULL,
  tradeline_id UUID REFERENCES credit_tradelines(id) ON DELETE SET NULL,
  
  -- Dispute details
  recipient_type VARCHAR NOT NULL, -- credit_bureau, furnisher
  bureau VARCHAR,
  issue_type VARCHAR NOT NULL,
  disputed_field VARCHAR NOT NULL,
  reported_value TEXT,
  claimed_value TEXT,
  factual_explanation TEXT NOT NULL,
  requested_action VARCHAR NOT NULL,
  
  -- Generated letter
  letter_subject VARCHAR,
  letter_text TEXT NOT NULL,
  supporting_documents TEXT[],
  
  -- Tracking
  status VARCHAR DEFAULT 'draft', -- draft, sent, response_received, resolved, closed
  generated_at TIMESTAMP DEFAULT NOW(),
  sent_date DATE,
  response_date DATE,
  resolution VARCHAR,
  notes TEXT,
  
  CONSTRAINT fk_person FOREIGN KEY (person_id) REFERENCES people(person_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_disputes_person ON credit_disputes(person_id);
CREATE INDEX IF NOT EXISTS idx_disputes_status ON credit_disputes(status);
CREATE INDEX IF NOT EXISTS idx_disputes_report ON credit_disputes(credit_report_id);
CREATE INDEX IF NOT EXISTS idx_disputes_sent_date ON credit_disputes(sent_date DESC);

-- What-if scenarios (credit score simulations)
CREATE TABLE IF NOT EXISTS credit_whatif_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id VARCHAR NOT NULL,
  credit_report_id UUID NOT NULL REFERENCES credit_reports(id) ON DELETE CASCADE,
  
  -- Scenario description
  scenario_name VARCHAR NOT NULL,
  scenario_type VARCHAR NOT NULL, -- pay_off, reduce_balance, remove_inquiry, mark_paid
  
  -- Changes applied (JSON)
  changes JSONB NOT NULL,
  
  -- Resulting score estimate
  new_score_min INTEGER,
  new_score_max INTEGER,
  new_score_midpoint INTEGER,
  score_change INTEGER, -- Difference from current midpoint
  
  -- Category impact (JSON)
  category_changes JSONB,
  
  created_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT fk_person FOREIGN KEY (person_id) REFERENCES people(person_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_whatif_person ON credit_whatif_scenarios(person_id);
CREATE INDEX IF NOT EXISTS idx_whatif_report ON credit_whatif_scenarios(credit_report_id);
CREATE INDEX IF NOT EXISTS idx_whatif_date ON credit_whatif_scenarios(created_at DESC);

-- Comments
COMMENT ON TABLE credit_reports IS 'Uploaded credit reports from Equifax, Experian, TransUnion';
COMMENT ON TABLE credit_tradelines IS 'Individual credit accounts extracted from reports';
COMMENT ON TABLE credit_inquiries IS 'Hard and soft credit inquiries';
COMMENT ON TABLE credit_public_records IS 'Bankruptcies, liens, judgments, foreclosures';
COMMENT ON TABLE credit_merged_accounts IS 'Cross-bureau matched accounts with inconsistency detection';
COMMENT ON TABLE credit_score_history IS 'Educational credit score estimates over time';
COMMENT ON TABLE credit_disputes IS 'Generated dispute letters and tracking';
COMMENT ON TABLE credit_whatif_scenarios IS 'What-if score calculations for planning';

COMMENT ON COLUMN credit_reports.status IS 'uploaded | processing | parsed | reviewed | error';
COMMENT ON COLUMN credit_tradelines.payment_history IS 'JSON array of {month, status, balance}';
COMMENT ON COLUMN credit_disputes.status IS 'draft | sent | response_received | resolved | closed';
