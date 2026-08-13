-- VA API Services & Key Management
-- Track API keys, usage, and service availability for 14+ VA APIs

CREATE TABLE IF NOT EXISTS va_api_service (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  service_name TEXT NOT NULL UNIQUE,
  service_slug TEXT NOT NULL UNIQUE,
  description TEXT,
  api_key_masked TEXT,
  api_key_last_four TEXT,
  environment TEXT NOT NULL DEFAULT 'sandbox', -- sandbox | production
  base_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- active | inactive | deprecated
  requires_ial2 BOOLEAN NOT NULL DEFAULT false,
  requires_oauth BOOLEAN NOT NULL DEFAULT false,
  sandbox_access_granted_at TIMESTAMPTZ,
  production_access_granted_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_va_service_slug ON va_api_service(service_slug);
CREATE INDEX IF NOT EXISTS idx_va_service_status ON va_api_service(status);
CREATE INDEX IF NOT EXISTS idx_va_service_environment ON va_api_service(environment);

-- Track API usage per user
CREATE TABLE IF NOT EXISTS va_api_usage (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  person_id TEXT NOT NULL,
  service_id TEXT NOT NULL REFERENCES va_api_service(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'GET',
  status_code INTEGER,
  response_time_ms INTEGER,
  error_message TEXT,
  request_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_va_usage_person ON va_api_usage(person_id);
CREATE INDEX IF NOT EXISTS idx_va_usage_service ON va_api_usage(service_id);
CREATE INDEX IF NOT EXISTS idx_va_usage_created ON va_api_usage(created_at DESC);

-- User's favorite/pinned services for quick access
CREATE TABLE IF NOT EXISTS va_user_service_prefs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  person_id TEXT NOT NULL,
  service_id TEXT NOT NULL REFERENCES va_api_service(id) ON DELETE CASCADE,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  last_accessed_at TIMESTAMPTZ,
  access_count INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(person_id, service_id)
);

CREATE INDEX IF NOT EXISTS idx_va_prefs_person ON va_user_service_prefs(person_id);
CREATE INDEX IF NOT EXISTS idx_va_prefs_pinned ON va_user_service_prefs(person_id, is_pinned);

-- External API keys (SpaceXAI, data.gov, SAM.gov)
CREATE TABLE IF NOT EXISTS external_api_key (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  person_id TEXT, -- NULL = org-level key
  org_id TEXT,
  provider TEXT NOT NULL, -- spacexai | datagov | samgov | other
  service_name TEXT NOT NULL,
  key_masked TEXT NOT NULL,
  key_last_four TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'production',
  status TEXT NOT NULL DEFAULT 'active', -- active | revoked | expired
  expires_at TIMESTAMPTZ,
  rotation_required BOOLEAN NOT NULL DEFAULT false,
  last_used_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ext_key_person ON external_api_key(person_id);
CREATE INDEX IF NOT EXISTS idx_ext_key_org ON external_api_key(org_id);
CREATE INDEX IF NOT EXISTS idx_ext_key_provider ON external_api_key(provider);
CREATE INDEX IF NOT EXISTS idx_ext_key_status ON external_api_key(status);

-- Seed VA API Services (14 services from user's list)
INSERT INTO va_api_service (service_name, service_slug, description, base_url, requires_ial2, api_key_masked, api_key_last_four, sandbox_access_granted_at, environment) VALUES
('Address Validation API', 'address-validation', 'Validate and standardize veteran addresses', 'https://sandbox-api.va.gov/services/address_validation', false, NULL, NULL, NOW(), 'sandbox'),
('Appealable Issues API', 'appealable-issues', 'Retrieve issues that can be appealed', 'https://sandbox-api.va.gov/services/appeals', true, NULL, NULL, NOW(), 'sandbox'),
('Appeals Status API', 'appeals-status', 'Check status of VA appeals', 'https://sandbox-api.va.gov/services/appeals', true, NULL, NULL, NOW(), 'sandbox'),
('Benefits Claims API', 'benefits-claims', 'Submit and track VA benefit claims', 'https://sandbox-api.va.gov/services/claims', true, NULL, NULL, NOW(), 'sandbox'),
('Benefits Documents API', 'benefits-documents', 'Upload and retrieve benefit documents', 'https://sandbox-api.va.gov/services/documents', true, NULL, NULL, NOW(), 'sandbox'),
('Benefits Reference Data API', 'benefits-reference-data', 'Reference data for claims and benefits', 'https://sandbox-api.va.gov/services/benefits-reference-data', false, NULL, NULL, NOW(), 'sandbox'),
('Clinical Health API (FHIR)', 'clinical-health-fhir', 'Access clinical health records via FHIR', 'https://sandbox-api.va.gov/services/fhir', true, NULL, NULL, NOW(), 'sandbox'),
('Community Care Eligibility API', 'community-care-eligibility', 'Check veteran community care eligibility', 'https://sandbox-api.va.gov/services/community-care', true, NULL, NULL, NOW(), 'sandbox'),
('Legacy Appeals API', 'legacy-appeals', 'Legacy appeals system integration', 'https://sandbox-api.va.gov/services/legacy-appeals', true, NULL, NULL, NOW(), 'sandbox'),
('Loan Review API', 'loan-review', 'VA loan guarantee review', 'https://sandbox-api.va.gov/services/loan-review', true, NULL, NULL, NOW(), 'sandbox'),
('Patient Health API (FHIR)', 'patient-health-fhir', 'Patient health data via FHIR standard', 'https://sandbox-api.va.gov/services/fhir', true, NULL, NULL, NOW(), 'sandbox'),
('VA Facilities API', 'va-facilities', 'Find VA facilities and services', 'https://sandbox-api.va.gov/services/va_facilities', false, NULL, NULL, NOW(), 'sandbox'),
('VA Forms API', 'va-forms', 'Access VA forms and metadata', 'https://sandbox-api.va.gov/services/va_forms', false, NULL, NULL, NOW(), 'sandbox'),
('Veteran Confirmation API', 'veteran-confirmation', 'Confirm veteran status', 'https://sandbox-api.va.gov/services/veteran_confirmation', false, NULL, NULL, NOW(), 'sandbox'),
('Veteran Service History API', 'veteran-service-history', 'Military service history and eligibility', 'https://sandbox-api.va.gov/services/veteran-verification', true, NULL, NULL, NOW(), 'sandbox'),
('Benefits Intake API', 'benefits-intake', 'Submit benefit claims via digital upload', 'https://sandbox-api.va.gov/services/benefits_intake', false, NULL, NULL, NOW(), 'sandbox')
ON CONFLICT (service_slug) DO NOTHING;

-- Seed external API keys
INSERT INTO external_api_key (provider, service_name, key_masked, key_last_four, status, metadata) VALUES
('spacexai', 'SpaceXAI API', '********************', 'xxxx', 'active', '{"capabilities": ["coding", "chat", "image", "video", "voice"]}'),
('datagov', 'data.gov API', '********************', 'xxxx', 'active', '{"note": "Multiple keys generated"}'),
('samgov', 'SAM.gov Public API', '********************', 'xxxx', 'active', '{"rotation_required": true, "account_type": "individual"}')
ON CONFLICT DO NOTHING;

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_va_api_service_updated_at BEFORE UPDATE ON va_api_service
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_va_user_service_prefs_updated_at BEFORE UPDATE ON va_user_service_prefs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_external_api_key_updated_at BEFORE UPDATE ON external_api_key
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE va_api_service IS 'VA API services catalog with sandbox/production keys';
COMMENT ON TABLE va_api_usage IS 'API usage tracking per user for analytics and rate limiting';
COMMENT ON TABLE va_user_service_prefs IS 'User preferences and favorites for VA services';
COMMENT ON TABLE external_api_key IS 'External API keys (SpaceXAI, data.gov, SAM.gov)';
