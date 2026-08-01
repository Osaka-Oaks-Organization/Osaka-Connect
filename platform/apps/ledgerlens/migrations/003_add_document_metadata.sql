-- Migration: Add document parsing metadata tables
-- Created: 2026-08-01

-- Documents table (extends basic file info)
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id VARCHAR NOT NULL,
  filename VARCHAR NOT NULL,
  filepath VARCHAR NOT NULL,
  mime_type VARCHAR NOT NULL,
  size_bytes INTEGER NOT NULL,
  
  -- Classification
  document_type VARCHAR, -- bank_statement, loan_statement, etc.
  classification_confidence NUMERIC(3,2),
  institution VARCHAR,
  account_number VARCHAR,
  statement_date DATE,
  
  -- Processing status
  status VARCHAR DEFAULT 'uploaded', -- uploaded, processing, parsed, reviewed, error
  parser_type VARCHAR, -- native_pdf, ocr, template, etc.
  processing_time_ms INTEGER,
  
  -- Timestamps
  uploaded_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP,
  reviewed_at TIMESTAMP,
  
  -- Error handling
  error_message TEXT,
  
  CONSTRAINT fk_person FOREIGN KEY (person_id) REFERENCES people(person_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_documents_person_id ON documents(person_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_document_type ON documents(document_type);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_at ON documents(uploaded_at DESC);

-- Extracted fields from documents
CREATE TABLE IF NOT EXISTS document_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  
  -- Field identity
  field_name VARCHAR NOT NULL, -- loan_number, remaining_balance, interest_rate, etc.
  field_value TEXT,
  field_type VARCHAR NOT NULL, -- debt_balance, interest_rate, payment, etc.
  
  -- Confidence and review
  confidence NUMERIC(3,2) NOT NULL,
  needs_review BOOLEAN DEFAULT false,
  reviewed BOOLEAN DEFAULT false,
  
  -- Source provenance
  page_number INTEGER,
  raw_text TEXT, -- Original text that was parsed
  parser_type VARCHAR NOT NULL,
  bounding_box JSONB, -- {x, y, width, height}
  
  -- Candidates (for fields with multiple possible values)
  candidates JSONB, -- [{"value": "...", "confidence": 0.85, "rawText": "..."}]
  
  -- User corrections
  user_corrected BOOLEAN DEFAULT false,
  original_value TEXT, -- Before user correction
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_document_fields_document_id ON document_fields(document_id);
CREATE INDEX IF NOT EXISTS idx_document_fields_field_name ON document_fields(field_name);
CREATE INDEX IF NOT EXISTS idx_document_fields_needs_review ON document_fields(needs_review) WHERE needs_review = true;
CREATE INDEX IF NOT EXISTS idx_document_fields_reviewed ON document_fields(reviewed);

-- Financial records extracted from documents
CREATE TABLE IF NOT EXISTS document_financial_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  
  -- Record type and data
  record_type VARCHAR NOT NULL, -- income, expense, debt_balance, payment, etc.
  amount NUMERIC(15,2),
  date DATE,
  description TEXT,
  merchant VARCHAR,
  category VARCHAR,
  account VARCHAR,
  
  -- Confidence and review
  confidence NUMERIC(3,2) NOT NULL,
  needs_review BOOLEAN DEFAULT false,
  reviewed BOOLEAN DEFAULT false,
  
  -- Source fields (which fields contributed to this record)
  source_field_ids JSONB, -- ["field_id_1", "field_id_2"]
  
  -- Metadata (flexible JSON for record-specific data)
  metadata JSONB,
  
  -- Ledger integration
  ledger_row_id UUID, -- Link to actual ledger entry when posted
  posted_to_ledger BOOLEAN DEFAULT false,
  posted_at TIMESTAMP,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_document_financial_records_document_id ON document_financial_records(document_id);
CREATE INDEX IF NOT EXISTS idx_document_financial_records_record_type ON document_financial_records(record_type);
CREATE INDEX IF NOT EXISTS idx_document_financial_records_needs_review ON document_financial_records(needs_review) WHERE needs_review = true;
CREATE INDEX IF NOT EXISTS idx_document_financial_records_posted ON document_financial_records(posted_to_ledger);

-- Parser warnings/errors
CREATE TABLE IF NOT EXISTS document_warnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  
  code VARCHAR NOT NULL,
  message TEXT NOT NULL,
  severity VARCHAR NOT NULL, -- info, warning, error
  field_name VARCHAR, -- Optional: specific field that caused the warning
  
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_document_warnings_document_id ON document_warnings(document_id);
CREATE INDEX IF NOT EXISTS idx_document_warnings_severity ON document_warnings(severity);

-- Merchant dictionary (for transaction descriptor parsing)
CREATE TABLE IF NOT EXISTS merchant_dictionary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id VARCHAR NOT NULL, -- User-specific overrides
  
  -- Normalized merchant key (used for lookups)
  merchant_key VARCHAR NOT NULL,
  
  -- Display name and category
  merchant_name VARCHAR NOT NULL,
  category VARCHAR NOT NULL,
  
  -- Is this an online/remote merchant (vs physical location)
  remote BOOLEAN DEFAULT false,
  
  -- User-set entries take precedence over LLM/dictionary
  user_set BOOLEAN DEFAULT false,
  
  -- Usage stats
  match_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT unique_merchant_per_user UNIQUE (person_id, merchant_key)
);

CREATE INDEX IF NOT EXISTS idx_merchant_dictionary_person_id ON merchant_dictionary(person_id);
CREATE INDEX IF NOT EXISTS idx_merchant_dictionary_key ON merchant_dictionary(merchant_key);
CREATE INDEX IF NOT EXISTS idx_merchant_dictionary_user_set ON merchant_dictionary(user_set);

-- Comments for clarity
COMMENT ON TABLE documents IS 'Core document metadata and classification results';
COMMENT ON TABLE document_fields IS 'Individual fields extracted from documents (amounts, dates, rates, etc.)';
COMMENT ON TABLE document_financial_records IS 'Normalized financial records ready for ledger posting';
COMMENT ON TABLE document_warnings IS 'Parser warnings and errors for debugging';
COMMENT ON TABLE merchant_dictionary IS 'User-specific merchant name normalization cache';

COMMENT ON COLUMN documents.status IS 'uploaded | processing | parsed | reviewed | error';
COMMENT ON COLUMN document_fields.candidates IS 'Multiple possible values when parser detects ambiguity';
COMMENT ON COLUMN document_financial_records.source_field_ids IS 'Array of field IDs that contributed to this record';
COMMENT ON COLUMN merchant_dictionary.merchant_key IS 'Normalized lowercase key without punctuation/spaces';
