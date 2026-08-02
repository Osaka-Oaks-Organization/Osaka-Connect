-- Migration 005: Tax Document Processing Tables
-- Adds comprehensive tax document parsing, evidence linking, and merchant verification

-- Enable PostGIS for spatial queries
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm; -- Trigram similarity for fuzzy search

-- Tax years (filing periods)
CREATE TABLE tax_years (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES people(id) ON DELETE CASCADE,
  
  tax_year INT NOT NULL, -- 2026
  filing_status TEXT, -- single, married_filing_jointly, etc.
  
  federal_return_filed BOOLEAN DEFAULT FALSE,
  state_return_filed BOOLEAN DEFAULT FALSE,
  
  federal_filing_date DATE,
  state_filing_date DATE,
  
  federal_refund_amount DECIMAL(12,2),
  state_refund_amount DECIMAL(12,2),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(person_id, tax_year)
);

-- Tax documents (W-2, 1099, receipts, returns)
CREATE TABLE tax_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES people(id) ON DELETE CASCADE,
  tax_year_id UUID REFERENCES tax_years(id) ON DELETE CASCADE,
  
  document_type TEXT NOT NULL, -- w2, 1099_nec, 1099_int, 1099_div, 1040, schedule_c, receipt, invoice
  form_number TEXT, -- W-2, 1099-NEC, Form 1040
  form_revision TEXT, -- Rev. 2026
  
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type TEXT NOT NULL,
  file_signature TEXT, -- Magic bytes
  
  page_count INT,
  
  processing_status TEXT DEFAULT 'uploaded', -- uploaded, quarantine, scanning, processing, parsed, reviewed, archived, failed
  extraction_method TEXT, -- native_pdf, ocr_paddleocr, ocr_tesseract, manual
  
  virus_scan_status TEXT DEFAULT 'pending', -- pending, clean, infected
  virus_scan_date TIMESTAMPTZ,
  
  upload_method TEXT, -- drag_drop, camera, email_import, api
  device_location_lat DECIMAL(10, 7),
  device_location_lng DECIMAL(10, 7),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES people(id),
  
  metadata JSONB DEFAULT '{}'::JSONB
);

CREATE INDEX tax_documents_person_year_idx ON tax_documents(person_id, tax_year_id);
CREATE INDEX tax_documents_type_idx ON tax_documents(document_type);
CREATE INDEX tax_documents_status_idx ON tax_documents(processing_status);

-- Tax extracted fields (individual field values from forms)
CREATE TABLE tax_extracted_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES tax_documents(id) ON DELETE CASCADE,
  
  field_name TEXT NOT NULL, -- wagesTipsOtherCompensation, federalIncomeTaxWithheld
  field_label TEXT, -- "Wages, tips, other compensation"
  box_number TEXT, -- Box 1
  line_number TEXT, -- Line 1a
  schedule_name TEXT, -- Schedule C
  
  raw_value TEXT, -- OCR output: "$48,215.17"
  parser_value TEXT, -- Normalized: "48215.17"
  user_value TEXT, -- User override
  final_value TEXT, -- Effective value
  
  value_type TEXT NOT NULL, -- money, date, text, boolean, ein, ssn, phone, address
  
  confidence REAL, -- 0.0 - 1.0
  requires_review BOOLEAN DEFAULT FALSE,
  review_reason TEXT,
  
  source_location JSONB, -- { page, boundingBox: {x,y,w,h}, rawText, coordinateSystem }
  
  mef_element TEXT, -- IRS MeF XML element name (e.g., WagesAmt)
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX tax_extracted_fields_document_idx ON tax_extracted_fields(document_id);
CREATE INDEX tax_extracted_fields_name_idx ON tax_extracted_fields(field_name);
CREATE INDEX tax_extracted_fields_review_idx ON tax_extracted_fields(requires_review) WHERE requires_review = TRUE;

-- Tax validation issues (reconciliation problems)
CREATE TABLE tax_validation_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tax_year_id UUID REFERENCES tax_years(id) ON DELETE CASCADE,
  
  issue_type TEXT NOT NULL, -- w2_total_mismatch, missing_1099, duplicate_receipt, etc.
  severity TEXT NOT NULL, -- error, warning, info
  
  message TEXT NOT NULL,
  explanation TEXT,
  suggested_action TEXT,
  
  affected_document_ids UUID[],
  affected_field_ids UUID[],
  
  status TEXT DEFAULT 'open', -- open, acknowledged, resolved, ignored
  resolution_note TEXT,
  resolved_by UUID REFERENCES people(id),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX tax_validation_issues_year_idx ON tax_validation_issues(tax_year_id);
CREATE INDEX tax_validation_issues_status_idx ON tax_validation_issues(status);
CREATE INDEX tax_validation_issues_severity_idx ON tax_validation_issues(severity);

-- Evidence links (connect tax documents to transactions)
CREATE TABLE evidence_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  evidence_document_id UUID REFERENCES tax_documents(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL, -- income, expense, payment, asset, liability
  target_id UUID NOT NULL,
  
  link_type TEXT NOT NULL, -- w2_payroll_deposit, receipt_expense, payment_confirmation, interest_income
  match_score REAL, -- 0.0 - 1.0
  match_signals JSONB, -- { amountMatch: 0.95, dateMatch: 0.8, merchantMatch: 0.7 }
  
  status TEXT DEFAULT 'suggested', -- suggested, confirmed, rejected, needs_review
  confirmed_by UUID REFERENCES people(id),
  confirmed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX evidence_links_document_idx ON evidence_links(evidence_document_id);
CREATE INDEX evidence_links_target_idx ON evidence_links(target_type, target_id);
CREATE INDEX evidence_links_status_idx ON evidence_links(status);

-- Merchant gazetteer (self-hosted place/business directory)
CREATE TABLE merchant_gazetteer (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  name TEXT NOT NULL,
  brand TEXT, -- Canonical brand name
  category TEXT, -- restaurant, retail, gas_station, grocery
  
  location GEOGRAPHY(POINT, 4326), -- PostGIS geography
  
  street TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT NOT NULL DEFAULT 'US',
  
  store_number TEXT,
  phone TEXT,
  website TEXT,
  
  -- Japanese fields
  prefecture TEXT, -- 都道府県
  municipality TEXT, -- 市区町村
  furigana TEXT, -- フリガナ
  corporate_number TEXT, -- 法人番号
  
  source TEXT NOT NULL, -- overture, osm, user_confirmed, 国税庁, manual
  confidence REAL,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  metadata JSONB DEFAULT '{}'::JSONB
);

CREATE INDEX merchant_gazetteer_name_trgm ON merchant_gazetteer USING GIN (name gin_trgm_ops);
CREATE INDEX merchant_gazetteer_brand_trgm ON merchant_gazetteer USING GIN (brand gin_trgm_ops) WHERE brand IS NOT NULL;
CREATE INDEX merchant_gazetteer_location_gist ON merchant_gazetteer USING GIST (location);
CREATE INDEX merchant_gazetteer_category_idx ON merchant_gazetteer(category);
CREATE INDEX merchant_gazetteer_country_idx ON merchant_gazetteer(country);
CREATE INDEX merchant_gazetteer_source_idx ON merchant_gazetteer(source);

-- Transaction labels (colored categorization)
CREATE TABLE transaction_labels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES people(id) ON DELETE CASCADE,
  
  name TEXT NOT NULL,
  color TEXT NOT NULL, -- Hex color code
  icon TEXT, -- Lucide icon name
  
  type TEXT DEFAULT 'category', -- category, tag, tax_deduction, flag
  
  -- Tax categorization
  tax_category TEXT, -- IRS Schedule C line number or description
  deductible BOOLEAN DEFAULT FALSE,
  deduction_percentage INT DEFAULT 100, -- 50 for meals, 100 for most others
  requires_receipt BOOLEAN DEFAULT FALSE,
  
  -- Auto-apply rules
  auto_apply_rules JSONB, -- { merchantPattern: "STARBUCKS.*", amountRange: {min: 0, max: 50} }
  
  is_system_label BOOLEAN DEFAULT FALSE,
  usage_count INT DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(person_id, name) WHERE person_id IS NOT NULL
);

CREATE INDEX transaction_labels_person_idx ON transaction_labels(person_id);
CREATE INDEX transaction_labels_type_idx ON transaction_labels(type);
CREATE INDEX transaction_labels_deductible_idx ON transaction_labels(deductible) WHERE deductible = TRUE;

-- Transaction label assignments
CREATE TABLE transaction_label_assignments (
  transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE,
  label_id UUID REFERENCES transaction_labels(id) ON DELETE CASCADE,
  
  applied_by TEXT NOT NULL, -- system, user, rule
  applied_by_user_id UUID REFERENCES people(id),
  confidence REAL, -- For system/rule assignments
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  PRIMARY KEY (transaction_id, label_id)
);

CREATE INDEX transaction_label_assignments_transaction_idx ON transaction_label_assignments(transaction_id);
CREATE INDEX transaction_label_assignments_label_idx ON transaction_label_assignments(label_id);

-- Tax field audit events (append-only audit log)
CREATE TABLE tax_field_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  entity_type TEXT NOT NULL, -- w2, 1099, 1040, schedule_c, receipt, transaction
  entity_id UUID NOT NULL,
  field_name TEXT NOT NULL,
  
  raw_value TEXT, -- OCR output
  parser_value TEXT, -- After normalization
  normalized_value TEXT, -- After type coercion
  user_confirmed_value TEXT, -- User override
  
  action TEXT NOT NULL, -- extracted, normalized, confirmed, edited, ignored, flagged
  
  actor_type TEXT NOT NULL, -- parser, system, user, tax_professional, admin
  actor_id UUID REFERENCES people(id),
  reason TEXT,
  
  confidence REAL,
  source_location JSONB, -- { page, boundingBox, rawText }
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX tax_field_audit_events_entity_idx ON tax_field_audit_events(entity_type, entity_id, field_name);
CREATE INDEX tax_field_audit_events_created_idx ON tax_field_audit_events(created_at DESC);
CREATE INDEX tax_field_audit_events_actor_idx ON tax_field_audit_events(actor_id) WHERE actor_id IS NOT NULL;

-- Merchant resolution cache (user-confirmed mappings)
CREATE TABLE merchant_resolution_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES people(id) ON DELETE CASCADE,
  
  raw_descriptor TEXT NOT NULL, -- Original transaction descriptor
  normalized_descriptor TEXT, -- After cleanup
  
  merchant_gazetteer_id UUID REFERENCES merchant_gazetteer(id),
  
  merchant_name TEXT NOT NULL,
  merchant_brand TEXT,
  merchant_category TEXT,
  
  location_lat DECIMAL(10, 7),
  location_lng DECIMAL(10, 7),
  
  store_number TEXT,
  
  confirmation_count INT DEFAULT 1,
  last_confirmed_at TIMESTAMPTZ DEFAULT NOW(),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(person_id, raw_descriptor)
);

CREATE INDEX merchant_resolution_cache_person_idx ON merchant_resolution_cache(person_id);
CREATE INDEX merchant_resolution_cache_descriptor_idx ON merchant_resolution_cache(normalized_descriptor);
CREATE INDEX merchant_resolution_cache_gazetteer_idx ON merchant_resolution_cache(merchant_gazetteer_id);

-- Insert system labels
INSERT INTO transaction_labels (name, color, icon, type, tax_category, deductible, requires_receipt, is_system_label) VALUES
  ('Business Expense', '#10b981', 'briefcase', 'tax_deduction', 'General', TRUE, TRUE, TRUE),
  ('Office Supplies', '#3b82f6', 'pencil', 'tax_deduction', 'Schedule C Line 18', TRUE, TRUE, TRUE),
  ('Meals & Entertainment', '#f59e0b', 'utensils', 'tax_deduction', 'Schedule C Line 24b', TRUE, TRUE, TRUE),
  ('Travel', '#8b5cf6', 'plane', 'tax_deduction', 'Schedule C Line 24a', TRUE, TRUE, TRUE),
  ('Advertising', '#ec4899', 'megaphone', 'tax_deduction', 'Schedule C Line 8', TRUE, TRUE, TRUE),
  ('Utilities', '#06b6d4', 'zap', 'tax_deduction', 'Schedule C Line 25', TRUE, TRUE, TRUE),
  ('Personal', '#ef4444', 'home', 'category', NULL, FALSE, FALSE, TRUE),
  ('Needs Receipt', '#a855f7', 'file-text', 'flag', NULL, FALSE, TRUE, TRUE),
  ('Review Required', '#64748b', 'alert-circle', 'flag', NULL, FALSE, FALSE, TRUE);

UPDATE transaction_labels SET deduction_percentage = 50 WHERE name = 'Meals & Entertainment';

COMMENT ON TABLE tax_years IS 'Tax filing periods and high-level return information';
COMMENT ON TABLE tax_documents IS 'Uploaded tax documents (PDFs, images, forms)';
COMMENT ON TABLE tax_extracted_fields IS 'Individual field values extracted from tax documents';
COMMENT ON TABLE tax_validation_issues IS 'Reconciliation problems and warnings across tax year';
COMMENT ON TABLE evidence_links IS 'Connections between tax documents and bank transactions/expenses';
COMMENT ON TABLE merchant_gazetteer IS 'Self-hosted business/place directory with spatial indexing';
COMMENT ON TABLE transaction_labels IS 'Colored category labels with tax deduction rules';
COMMENT ON TABLE transaction_label_assignments IS 'Many-to-many: transactions to labels';
COMMENT ON TABLE tax_field_audit_events IS 'Append-only audit log for all field changes';
COMMENT ON TABLE merchant_resolution_cache IS 'User-confirmed merchant descriptor → location mappings';
