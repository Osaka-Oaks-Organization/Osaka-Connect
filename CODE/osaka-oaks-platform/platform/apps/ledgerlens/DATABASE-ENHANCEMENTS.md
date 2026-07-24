# Database Enhancements (Optional)

These enhancements address gaps identified in the initial schema review. Run these **after** the main DATABASE-SETUP.md schema is applied.

---

## 🎯 What These Enhancements Add

1. **Organization table** - For multi-tenant support
2. **Indexes on app_grant** - Performance optimization for role lookups
3. **Auth events table** - Audit trail for authentication events
4. **Session table** - App-level session management
5. **Unique constraints** - Prevent duplicate grants

---

## 📋 Enhancement SQL

Run this in Neon SQL Editor **after** the main schema:

```sql
-- =============================================================================
-- ENHANCEMENT 1: Organization Table
-- =============================================================================

CREATE TABLE IF NOT EXISTS organization (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deleted')),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_organization_slug ON organization(slug) WHERE status = 'active';
CREATE INDEX idx_organization_status ON organization(status) WHERE status = 'active';

-- Add foreign key to app_grant now that org table exists
ALTER TABLE app_grant
  DROP CONSTRAINT IF EXISTS app_grant_org_id_fkey;

ALTER TABLE app_grant
  ADD CONSTRAINT app_grant_org_id_fkey
  FOREIGN KEY (org_id) REFERENCES organization(id) ON DELETE CASCADE;

-- =============================================================================
-- ENHANCEMENT 2: App Grant Indexes & Constraints
-- =============================================================================

-- Performance: Fast role lookups
CREATE INDEX IF NOT EXISTS idx_app_grant_person_app 
  ON app_grant(person_id, app_id);

CREATE INDEX IF NOT EXISTS idx_app_grant_person_app_org 
  ON app_grant(person_id, app_id, org_id);

-- Data integrity: Prevent duplicate grants
CREATE UNIQUE INDEX IF NOT EXISTS idx_app_grant_unique 
  ON app_grant(person_id, app_id, COALESCE(org_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- =============================================================================
-- ENHANCEMENT 3: Auth Events Table
-- =============================================================================

CREATE TABLE IF NOT EXISTS auth_event (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'login_success',
    'login_failure',
    'logout',
    'idp_link_added',
    'idp_link_removed',
    'mfa_enrolled',
    'mfa_verified',
    'mfa_step_up',
    'password_changed',
    'session_created',
    'session_revoked'
  )),
  idp TEXT CHECK (idp IN ('okta', 'line', 'login_gov', 'id_me', 'firebase', 'auth0', 'authentik')),
  ip_address INET,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_auth_event_person ON auth_event(person_id, created_at DESC);
CREATE INDEX idx_auth_event_type ON auth_event(event_type, created_at DESC);
CREATE INDEX idx_auth_event_idp ON auth_event(idp, created_at DESC) WHERE idp IS NOT NULL;

-- Enable RLS
ALTER TABLE auth_event ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_auth_event_isolation ON auth_event
  FOR ALL
  USING (person_id = current_setting('app.current_person_id', true)::uuid);

-- =============================================================================
-- ENHANCEMENT 4: Session Table
-- =============================================================================

CREATE TABLE IF NOT EXISTS session (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  app_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_session_person ON session(person_id);
CREATE INDEX idx_session_token ON session(token_hash);
CREATE INDEX idx_session_expires ON session(expires_at) WHERE expires_at > NOW();
CREATE INDEX idx_session_app ON session(app_id);

-- Enable RLS
ALTER TABLE session ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_session_isolation ON session
  FOR ALL
  USING (person_id = current_setting('app.current_person_id', true)::uuid);

-- Auto-delete expired sessions (optional - run via cron)
CREATE OR REPLACE FUNCTION delete_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM session WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- ENHANCEMENT 5: Helper Functions
-- =============================================================================

-- Log auth events
CREATE OR REPLACE FUNCTION log_auth_event(
  p_person_id UUID,
  p_event_type TEXT,
  p_idp TEXT DEFAULT NULL,
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
) RETURNS UUID AS $$
DECLARE
  v_event_id UUID;
BEGIN
  INSERT INTO auth_event (
    person_id, event_type, idp, ip_address, user_agent, metadata
  ) VALUES (
    p_person_id, p_event_type, p_idp, p_ip_address, p_user_agent, p_metadata
  ) RETURNING id INTO v_event_id;
  
  RETURN v_event_id;
END;
$$ LANGUAGE plpgsql;

-- Create session
CREATE OR REPLACE FUNCTION create_session(
  p_person_id UUID,
  p_token_hash TEXT,
  p_app_id TEXT,
  p_expires_at TIMESTAMPTZ,
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_session_id UUID;
BEGIN
  INSERT INTO session (
    person_id, token_hash, app_id, expires_at, ip_address, user_agent
  ) VALUES (
    p_person_id, p_token_hash, p_app_id, p_expires_at, p_ip_address, p_user_agent
  ) RETURNING id INTO v_session_id;
  
  -- Log the session creation
  PERFORM log_auth_event(
    p_person_id,
    'session_created',
    NULL,
    p_ip_address,
    p_user_agent,
    jsonb_build_object('session_id', v_session_id, 'app_id', p_app_id)
  );
  
  RETURN v_session_id;
END;
$$ LANGUAGE plpgsql;

-- Revoke session
CREATE OR REPLACE FUNCTION revoke_session(
  p_session_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_person_id UUID;
BEGIN
  SELECT person_id INTO v_person_id FROM session WHERE id = p_session_id;
  
  IF v_person_id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  DELETE FROM session WHERE id = p_session_id;
  
  -- Log the revocation
  PERFORM log_auth_event(
    v_person_id,
    'session_revoked',
    NULL,
    NULL,
    NULL,
    jsonb_build_object('session_id', p_session_id)
  );
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- ENHANCEMENT 6: Organization Trigger
-- =============================================================================

CREATE TRIGGER organization_updated_at
  BEFORE UPDATE ON organization
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- SEED DATA: Test Organization
-- =============================================================================

INSERT INTO organization (name, slug, status)
VALUES ('Osaka Oaks', 'osaka-oaks', 'active')
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- VERIFICATION
-- =============================================================================

-- Check all tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('organization', 'auth_event', 'session')
ORDER BY table_name;

-- Check indexes
SELECT schemaname, tablename, indexname 
FROM pg_indexes 
WHERE schemaname = 'public'
AND tablename IN ('app_grant', 'auth_event', 'session', 'organization')
ORDER BY tablename, indexname;

-- Check RLS policies
SELECT schemaname, tablename, policyname
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('auth_event', 'session')
ORDER BY tablename, policyname;
```

---

## 🧪 Test the Enhancements

```sql
-- Test organization
SELECT * FROM organization WHERE slug = 'osaka-oaks';

-- Test creating a session
SELECT create_session(
  (SELECT id FROM person LIMIT 1),
  'test-token-hash-123',
  'ledgerlens',
  NOW() + INTERVAL '7 days',
  '127.0.0.1'::inet,
  'Mozilla/5.0 Test'
);

-- Verify session was created
SELECT * FROM session ORDER BY created_at DESC LIMIT 1;

-- Verify auth event was logged
SELECT * FROM auth_event ORDER BY created_at DESC LIMIT 1;

-- Test role lookup performance (should use index)
EXPLAIN ANALYZE
SELECT roles FROM app_grant
WHERE person_id = (SELECT id FROM person LIMIT 1)
  AND app_id = 'ledgerlens';
```

---

## 📝 When to Apply These

**Apply now if:**
- You need multi-tenant support (organizations)
- You want app-level session management
- You need authentication audit trails

**Skip for now if:**
- You're just testing locally
- Single-tenant is sufficient
- Using only Okta sessions (no app sessions)

You can always apply these later without disrupting existing data.

---

## 🔄 Migration Impact

- **No data loss**: All enhancements are additive
- **Minimal downtime**: Can apply while app is running
- **Backward compatible**: Existing queries still work
- **Optional**: Your app works fine without these

---

## 📚 Related Documentation

- **DATABASE-SETUP.md** - Main schema (apply first)
- **LOCAL-SETUP.md** - Environment setup
- **OKTA-SETUP-GUIDE.md** - Auth configuration
