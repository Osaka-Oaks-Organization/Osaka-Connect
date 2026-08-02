-- Migration 006: Recurring Transaction Patterns
-- Adds recurring transaction detection and pattern storage

-- Recurring patterns table
CREATE TABLE recurring_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES people(id) ON DELETE CASCADE,
  
  merchant_name TEXT NOT NULL,
  normalized_merchant TEXT NOT NULL, -- Lowercase, no punctuation
  
  frequency TEXT NOT NULL, -- daily, weekly, biweekly, monthly, quarterly, annual
  frequency_days INT, -- Expected interval in days
  
  amount_avg DECIMAL(12, 2),
  amount_min DECIMAL(12, 2),
  amount_max DECIMAL(12, 2),
  amount_stddev DECIMAL(12, 2),
  
  confidence REAL NOT NULL, -- 0.0-1.0
  occurrence_count INT NOT NULL DEFAULT 0,
  
  first_occurrence DATE,
  last_occurrence DATE,
  next_expected DATE,
  
  category TEXT,
  
  is_active BOOLEAN DEFAULT TRUE,
  manually_confirmed BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX recurring_patterns_person_idx ON recurring_patterns(person_id);
CREATE INDEX recurring_patterns_merchant_idx ON recurring_patterns(normalized_merchant);
CREATE INDEX recurring_patterns_next_expected_idx ON recurring_patterns(next_expected) WHERE is_active = TRUE;

-- Add recurring_group_id to transactions
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS recurring_group_id UUID REFERENCES recurring_patterns(id);
CREATE INDEX transactions_recurring_group_idx ON transactions(recurring_group_id) WHERE recurring_group_id IS NOT NULL;

-- Transaction pattern insights table
CREATE TABLE transaction_pattern_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES people(id) ON DELETE CASCADE,
  
  pattern_type TEXT NOT NULL, -- category_trend, merchant_frequency, unusual_amount, day_of_week, time_of_day
  
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  insight TEXT, -- Actionable recommendation
  
  severity TEXT NOT NULL DEFAULT 'info', -- info, warning, alert
  
  data JSONB NOT NULL, -- Pattern-specific data
  
  is_dismissed BOOLEAN DEFAULT FALSE,
  dismissed_at TIMESTAMPTZ,
  
  valid_from DATE NOT NULL,
  valid_to DATE NOT NULL,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX transaction_pattern_insights_person_idx ON transaction_pattern_insights(person_id);
CREATE INDEX transaction_pattern_insights_type_idx ON transaction_pattern_insights(pattern_type);
CREATE INDEX transaction_pattern_insights_dismissed_idx ON transaction_pattern_insights(is_dismissed) WHERE is_dismissed = FALSE;
CREATE INDEX transaction_pattern_insights_valid_idx ON transaction_pattern_insights(valid_from, valid_to);

-- Merchant enrichment cache (from API calls)
CREATE TABLE merchant_enrichment_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  raw_descriptor TEXT NOT NULL UNIQUE,
  normalized_descriptor TEXT NOT NULL,
  
  merchant_name TEXT,
  merchant_logo_url TEXT,
  merchant_website TEXT,
  merchant_phone TEXT,
  
  category TEXT,
  subcategory TEXT,
  
  location_address TEXT,
  location_city TEXT,
  location_state TEXT,
  location_postal_code TEXT,
  location_country TEXT,
  location_lat DECIMAL(10, 7),
  location_lng DECIMAL(10, 7),
  
  confidence REAL,
  
  source TEXT, -- plaid, overture, manual, api
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX merchant_enrichment_cache_descriptor_idx ON merchant_enrichment_cache(normalized_descriptor);
CREATE INDEX merchant_enrichment_cache_name_idx ON merchant_enrichment_cache(merchant_name);

COMMENT ON TABLE recurring_patterns IS 'Detected recurring transaction patterns (subscriptions, bills, income)';
COMMENT ON TABLE transaction_pattern_insights IS 'AI-generated spending insights and anomalies';
COMMENT ON TABLE merchant_enrichment_cache IS 'Cached merchant data from various enrichment sources';
