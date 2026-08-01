# 🗄️ Database Setup for Multi-App Platform

**SECURITY:** This file contains SQL schema templates. The actual database credentials are in `.env.local` (NOT in git).

---

## 🎯 Database Strategy: Single PostgreSQL for All Apps

```
PostgreSQL (Neon - FREE)
├── Profile Service Tables (shared by all apps)
│   ├── person (canonical user identity)
│   ├── identity_link (Okta/LINE/Login.gov mappings)
│   ├── profile (user display name, preferences)
│   └── app_grant (RBAC - roles per app)
│
├── LedgerLens Tables (isolated by person_id)
│   ├── ledger_entries (financial data)
│   └── ledger_activity (audit log)
│
├── VeteransConnect Tables (future)
│   └── vc_data (isolated by person_id)
│
└── Nihongo Tables (future)
    └── learning_data (isolated by person_id)
```

**Benefits:**
- ✅ Single source of truth for users
- ✅ Each app's data isolated by `person_id`
- ✅ Shared RBAC system
- ✅ One database to manage
- ✅ Row-level security prevents cross-user access

---

## 📋 Step 1: Create PostgreSQL Database

### Option A: Neon (Recommended - Serverless)

```bash
# 1. Visit: https://neon.tech
# 2. Sign up (FREE tier: 10 GB storage, 1 compute)
# 3. Create project: "osaka-oaks-platform"
# 4. Region: Choose closest to your users
# 5. Copy connection string:
#    postgresql://user:password@ep-xyz.us-east-2.aws.neon.tech/neondb?sslmode=require

# Add to .env.local:
DATABASE_URL=postgresql://[your-connection-string]
```

### Option B: Supabase (Alternative)

```bash
# 1. Visit: https://supabase.com
# 2. Create project
# 3. Get connection string from Settings → Database → Connection String → URI
```

---

## 📋 Step 2: Apply Database Schema

### Copy this SQL and run in Neon SQL Editor:

```sql
-- =============================================================================
-- PROFILE SERVICE TABLES (Shared by all apps)
-- =============================================================================

-- Core identity table
CREATE TABLE IF NOT EXISTS person (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_person_status ON person(status) WHERE status = 'active';

-- Identity provider mappings (Okta, LINE, Login.gov, etc.)
CREATE TABLE IF NOT EXISTS identity_link (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  idp TEXT NOT NULL CHECK (idp IN ('okta', 'line', 'login_gov', 'id_me', 'firebase', 'auth0', 'authentik')),
  external_sub TEXT NOT NULL,
  plane TEXT NOT NULL CHECK (plane IN ('consumer', 'veteran', 'workforce', 'business')),
  assurance_level TEXT NOT NULL CHECK (assurance_level IN ('IAL1', 'IAL2', 'IAL3')),
  aal TEXT CHECK (aal IN ('AAL1', 'AAL2', 'AAL3')),
  is_anchor BOOLEAN NOT NULL DEFAULT false,
  verified_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (idp, external_sub)
);

CREATE INDEX idx_identity_link_person ON identity_link(person_id);
CREATE INDEX idx_identity_link_lookup ON identity_link(idp, external_sub);

-- User profile data
CREATE TABLE IF NOT EXISTS profile (
  person_id UUID PRIMARY KEY REFERENCES person(id) ON DELETE CASCADE,
  display_name TEXT,
  given_name TEXT,
  family_name TEXT,
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ja', 'es')),
  timezone TEXT DEFAULT 'UTC',
  avatar_uri TEXT,
  prefs JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Role-based access control (RBAC)
CREATE TABLE IF NOT EXISTS app_grant (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  app_id TEXT NOT NULL,  -- 'ledgerlens', 'vc-staff', 'nihongo', etc.
  org_id UUID,           -- For multi-tenant (optional)
  roles TEXT[] NOT NULL DEFAULT '{}',  -- ['admin', 'user', 'support-readonly']
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (person_id, app_id, org_id)
);

CREATE INDEX idx_app_grant_person ON app_grant(person_id);
CREATE INDEX idx_app_grant_app ON app_grant(app_id);

-- =============================================================================
-- LEDGERLENS TABLES (App-specific)
-- =============================================================================

-- Financial ledger entries
CREATE TABLE IF NOT EXISTS ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  flow TEXT NOT NULL CHECK (flow IN ('income', 'expense', 'debt')),
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  date DATE NOT NULL,
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'ocr', 'import', 'api')),
  metadata JSONB DEFAULT '{}'::jsonb,  -- Store PDF source, tags, notes, etc.
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ledger_person ON ledger_entries(person_id);
CREATE INDEX idx_ledger_date ON ledger_entries(person_id, date DESC);
CREATE INDEX idx_ledger_flow ON ledger_entries(person_id, flow);
CREATE INDEX idx_ledger_category ON ledger_entries(person_id, category);

-- Activity audit log
CREATE TABLE IF NOT EXISTS ledger_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES person(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,  -- 'entry', 'delete', 'clear', 'ocr', 'import', 'export'
  summary TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activity_person ON ledger_activity(person_id, created_at DESC);

-- =============================================================================
-- ROW-LEVEL SECURITY (RLS) - Users can only see their own data
-- =============================================================================

-- Enable RLS on app-specific tables
ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_activity ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access their own ledger entries
CREATE POLICY user_ledger_isolation ON ledger_entries
  FOR ALL
  USING (person_id = current_setting('app.current_person_id', true)::uuid);

-- Policy: Users can only access their own activity
CREATE POLICY user_activity_isolation ON ledger_activity
  FOR ALL
  USING (person_id = current_setting('app.current_person_id', true)::uuid);

-- =============================================================================
-- TRIGGERS - Auto-update timestamps
-- =============================================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ledger_entries_updated_at
  BEFORE UPDATE ON ledger_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER profile_updated_at
  BEFORE UPDATE ON profile
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER person_updated_at
  BEFORE UPDATE ON person
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- HELPER FUNCTIONS
-- =============================================================================

-- Function to get or create person from Okta
CREATE OR REPLACE FUNCTION resolve_person_from_okta(
  p_external_sub TEXT,
  p_verified_email TEXT DEFAULT NULL,
  p_given_name TEXT DEFAULT NULL,
  p_family_name TEXT DEFAULT NULL,
  p_display_name TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_person_id UUID;
BEGIN
  -- Try to find existing person via identity_link
  SELECT person_id INTO v_person_id
  FROM identity_link
  WHERE idp = 'okta' AND external_sub = p_external_sub;
  
  -- If not found, create new person
  IF v_person_id IS NULL THEN
    INSERT INTO person (status) VALUES ('active')
    RETURNING id INTO v_person_id;
    
    -- Create identity link
    INSERT INTO identity_link (
      person_id, idp, external_sub, plane, assurance_level, aal, is_anchor, verified_email
    ) VALUES (
      v_person_id, 'okta', p_external_sub, 'consumer', 'IAL1', 'AAL1', true, p_verified_email
    );
    
    -- Create profile
    INSERT INTO profile (
      person_id, display_name, given_name, family_name, locale
    ) VALUES (
      v_person_id, COALESCE(p_display_name, p_given_name), p_given_name, p_family_name, 'en'
    );
    
    -- Grant default user role for ledgerlens
    INSERT INTO app_grant (person_id, app_id, roles)
    VALUES (v_person_id, 'ledgerlens', ARRAY['user']);
  END IF;
  
  RETURN v_person_id;
END;
$$ LANGUAGE plpgsql;

-- Function to check if user has role
CREATE OR REPLACE FUNCTION user_has_role(
  p_person_id UUID,
  p_app_id TEXT,
  p_role TEXT
) RETURNS BOOLEAN AS $$
DECLARE
  v_has_role BOOLEAN;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM app_grant
    WHERE person_id = p_person_id
    AND app_id = p_app_id
    AND p_role = ANY(roles)
  ) INTO v_has_role;
  
  RETURN v_has_role;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- SEED DATA (Optional - for testing)
-- =============================================================================

-- Create a test admin user
DO $$
DECLARE
  v_person_id UUID;
BEGIN
  -- Create person
  INSERT INTO person (status) VALUES ('active')
  RETURNING id INTO v_person_id;
  
  -- Create identity link (test user)
  INSERT INTO identity_link (
    person_id, idp, external_sub, plane, assurance_level, is_anchor, verified_email
  ) VALUES (
    v_person_id, 'okta', 'test-admin-okta-sub', 'workforce', 'IAL2', true, 'admin@example.com'
  );
  
  -- Create profile
  INSERT INTO profile (person_id, display_name, given_name, family_name)
  VALUES (v_person_id, 'Test Admin', 'Test', 'Admin');
  
  -- Grant admin role
  INSERT INTO app_grant (person_id, app_id, roles)
  VALUES (v_person_id, 'ledgerlens', ARRAY['admin', 'user']);
  
  RAISE NOTICE 'Test admin user created with person_id: %', v_person_id;
END $$;

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Check tables were created
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- Check RLS policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public';

-- Check test user was created
SELECT 
  p.id as person_id,
  p.status,
  pr.display_name,
  pr.given_name,
  pr.family_name,
  il.idp,
  il.external_sub,
  il.verified_email,
  ag.app_id,
  ag.roles
FROM person p
JOIN profile pr ON pr.person_id = p.id
JOIN identity_link il ON il.person_id = p.id
LEFT JOIN app_grant ag ON ag.person_id = p.id
ORDER BY p.created_at DESC;
```

---

## 📋 Step 3: Verify Setup

Run these queries in Neon SQL Editor to verify:

```sql
-- 1. Count tables
SELECT COUNT(*) as table_count 
FROM information_schema.tables 
WHERE table_schema = 'public';
-- Should return: 6 (person, identity_link, profile, app_grant, ledger_entries, ledger_activity)

-- 2. Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('ledger_entries', 'ledger_activity');
-- Should show: true for both

-- 3. Verify test user exists
SELECT COUNT(*) FROM person;
-- Should return: 1 (test admin user)

-- 4. Check indexes
SELECT schemaname, tablename, indexname 
FROM pg_indexes 
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
-- Should show multiple indexes
```

---

## 🔒 Security Features

### Row-Level Security (RLS)

**What it does:** Even if someone gets database credentials, they can ONLY see their own data.

**How it works:**
```sql
-- Before each query, set current user:
SELECT set_config('app.current_person_id', 'user-uuid-here', false);

-- Now all queries automatically filter by person_id:
SELECT * FROM ledger_entries;  -- Only returns THIS user's entries

-- Other users' data is completely invisible
```

**In your app:**
```typescript
// In API route:
const session = await auth();
const personId = session.user.id;

// Set RLS context
await sql`SELECT set_config('app.current_person_id', ${personId}, false)`;

// Now all queries are automatically isolated
const entries = await sql`SELECT * FROM ledger_entries`;
// Returns only this user's entries
```

---

## 🧪 Test Data (Optional)

Add sample ledger entries for testing:

```sql
-- Get test user's person_id
SELECT id FROM person LIMIT 1;

-- Insert sample entries (replace 'person-uuid-here' with actual ID)
INSERT INTO ledger_entries (person_id, flow, label, category, amount, date, source)
VALUES
  ('person-uuid-here', 'income', 'Salary', 'Work', 5000.00, CURRENT_DATE, 'manual'),
  ('person-uuid-here', 'expense', 'Rent', 'Housing', 1500.00, CURRENT_DATE, 'manual'),
  ('person-uuid-here', 'expense', 'Groceries', 'Food', 350.00, CURRENT_DATE - INTERVAL '1 day', 'manual'),
  ('person-uuid-here', 'debt', 'Credit Card', 'Debt', 2000.00, CURRENT_DATE - INTERVAL '30 days', 'manual');

-- Insert sample activity
INSERT INTO ledger_activity (person_id, kind, summary)
VALUES
  ('person-uuid-here', 'entry', 'Added income: Salary $5000'),
  ('person-uuid-here', 'entry', 'Added expense: Rent $1500'),
  ('person-uuid-here', 'entry', 'Added expense: Groceries $350');

-- Verify
SELECT * FROM ledger_entries WHERE person_id = 'person-uuid-here';
SELECT * FROM ledger_activity WHERE person_id = 'person-uuid-here' ORDER BY created_at DESC;
```

---

## 📊 Database Maintenance

### Backup

```bash
# Neon automatically backs up your data
# Manual backup via pg_dump:
pg_dump "$DATABASE_URL" > backup-$(date +%Y%m%d).sql
```

### Monitor Usage

```sql
-- Check database size
SELECT pg_size_pretty(pg_database_size(current_database()));

-- Check table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Count rows per table
SELECT 
  'person' AS table_name, COUNT(*) FROM person
UNION ALL SELECT 'identity_link', COUNT(*) FROM identity_link
UNION ALL SELECT 'profile', COUNT(*) FROM profile
UNION ALL SELECT 'app_grant', COUNT(*) FROM app_grant
UNION ALL SELECT 'ledger_entries', COUNT(*) FROM ledger_entries
UNION ALL SELECT 'ledger_activity', COUNT(*) FROM ledger_activity;
```

---

## 🚀 Next Steps

1. ✅ Database created and schema applied
2. ➡️ Create database client (`src/lib/db.ts`)
3. ➡️ Create API routes with RLS
4. ➡️ Add authentication (NextAuth + Okta)
5. ➡️ Test RBAC with admin/user roles

---

**Security Reminder:** This file is safe to commit. It contains NO credentials, only schema templates.
