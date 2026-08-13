-- ============================================
-- Enhanced Full-Stack Architecture Migration
-- Version: 001
-- Date: 2026-08-04
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- Organizations & Multi-tenancy
-- ============================================

CREATE TABLE organizations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT NOT NULL,
  slug              TEXT UNIQUE NOT NULL,
  organization_type TEXT NOT NULL CHECK (organization_type IN ('customer', 'partner', 'internal')),
  metadata          JSONB DEFAULT '{}',
  settings          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_type ON organizations(organization_type);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Users (Consolidated identity)
-- ============================================

CREATE TABLE users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             TEXT UNIQUE NOT NULL,
  email_verified    BOOLEAN DEFAULT FALSE,
  display_name      TEXT,
  given_name        TEXT,
  family_name       TEXT,
  avatar_url        TEXT,
  locale            TEXT DEFAULT 'en',
  timezone          TEXT DEFAULT 'UTC',
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW(),
  last_login_at     TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_last_login ON users(last_login_at DESC NULLS LAST);

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Identity Federation (Multiple Providers)
-- ============================================

CREATE TABLE user_identities (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL,
  external_sub    TEXT NOT NULL,
  email           TEXT NOT NULL,
  email_verified  BOOLEAN DEFAULT FALSE,
  ial             TEXT CHECK (ial IN ('IAL1', 'IAL2', 'IAL3')),
  aal             TEXT CHECK (aal IN ('AAL1', 'AAL2', 'AAL3')),
  metadata        JSONB DEFAULT '{}',
  last_used_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(provider, external_sub)
);

CREATE INDEX idx_user_identities_user_id ON user_identities(user_id);
CREATE INDEX idx_user_identities_provider ON user_identities(provider);
CREATE INDEX idx_user_identities_external_sub ON user_identities(external_sub);

CREATE TRIGGER update_user_identities_updated_at BEFORE UPDATE ON user_identities
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Teams
-- ============================================

CREATE TABLE teams (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  description     TEXT,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(organization_id, name)
);

CREATE INDEX idx_teams_organization_id ON teams(organization_id);

CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON teams
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Roles
-- ============================================

CREATE TABLE roles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  description     TEXT,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(organization_id, name)
);

CREATE INDEX idx_roles_organization_id ON roles(organization_id);

CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Permissions
-- ============================================

CREATE TABLE permissions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource    TEXT NOT NULL,
  action      TEXT NOT NULL,
  description TEXT,
  
  UNIQUE(resource, action)
);

CREATE INDEX idx_permissions_resource ON permissions(resource);
CREATE INDEX idx_permissions_action ON permissions(action);

-- ============================================
-- Role Permissions
-- ============================================

CREATE TABLE role_permissions (
  role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  
  PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX idx_role_permissions_permission_id ON role_permissions(permission_id);

-- ============================================
-- Memberships
-- ============================================

CREATE TABLE memberships (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role_id         UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  status          TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'pending')),
  invited_by      UUID REFERENCES users(id),
  joined_at       TIMESTAMPTZ DEFAULT NOW(),
  expires_at      TIMESTAMPTZ,
  
  UNIQUE(user_id, organization_id)
);

CREATE INDEX idx_memberships_user_id ON memberships(user_id);
CREATE INDEX idx_memberships_organization_id ON memberships(organization_id);
CREATE INDEX idx_memberships_role_id ON memberships(role_id);
CREATE INDEX idx_memberships_status ON memberships(status);

-- ============================================
-- Team Members
-- ============================================

CREATE TABLE team_members (
  team_id    UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id    UUID REFERENCES roles(id) ON DELETE SET NULL,
  joined_at  TIMESTAMPTZ DEFAULT NOW(),
  
  PRIMARY KEY (team_id, user_id)
);

CREATE INDEX idx_team_members_team_id ON team_members(team_id);
CREATE INDEX idx_team_members_user_id ON team_members(user_id);

-- ============================================
-- User Profiles
-- ============================================

CREATE TABLE user_profiles (
  user_id           UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  bio               TEXT,
  phone             TEXT,
  phone_verified    BOOLEAN DEFAULT FALSE,
  address_line1     TEXT,
  address_line2     TEXT,
  city              TEXT,
  state             TEXT,
  postal_code       TEXT,
  country           TEXT DEFAULT 'US',
  date_of_birth     DATE,
  veteran_status    TEXT CHECK (veteran_status IN ('veteran', 'active_duty', 'family', 'none')),
  branch            TEXT,
  service_dates     DATERANGE,
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_profiles_veteran_status ON user_profiles(veteran_status);
CREATE INDEX idx_user_profiles_country ON user_profiles(country);

CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- User Preferences
-- ============================================

CREATE TABLE user_preferences (
  user_id               UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme                 TEXT DEFAULT 'light' CHECK (theme IN ('light', 'dark', 'system')),
  language              TEXT DEFAULT 'en',
  timezone              TEXT DEFAULT 'UTC',
  notification_email    BOOLEAN DEFAULT TRUE,
  notification_sms      BOOLEAN DEFAULT FALSE,
  notification_push     BOOLEAN DEFAULT TRUE,
  email_frequency       TEXT DEFAULT 'immediate' CHECK (email_frequency IN ('immediate', 'daily', 'weekly', 'never')),
  accessibility_mode    BOOLEAN DEFAULT FALSE,
  compact_mode          BOOLEAN DEFAULT FALSE,
  settings              JSONB DEFAULT '{}',
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Sessions (Enhanced)
-- ============================================

CREATE TABLE sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token           TEXT UNIQUE NOT NULL,
  provider        TEXT NOT NULL,
  ip_address      INET,
  user_agent      TEXT,
  device_type     TEXT CHECK (device_type IN ('desktop', 'mobile', 'tablet')),
  location_data   JSONB,
  expires_at      TIMESTAMPTZ NOT NULL,
  last_activity   TIMESTAMPTZ DEFAULT NOW(),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX idx_sessions_last_activity ON sessions(last_activity DESC);
CREATE INDEX idx_sessions_cleanup ON sessions(expires_at) WHERE expires_at < NOW();

-- ============================================
-- Audit Logs (Immutable)
-- ============================================

CREATE TABLE audit_logs (
  id                BIGSERIAL PRIMARY KEY,
  organization_id   UUID REFERENCES organizations(id),
  user_id           UUID REFERENCES users(id),
  session_id        UUID REFERENCES sessions(id),
  action            TEXT NOT NULL,
  resource_type     TEXT NOT NULL,
  resource_id       TEXT,
  before_state      JSONB,
  after_state       JSONB,
  ip_address        INET,
  user_agent        TEXT,
  correlation_id    UUID,
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_organization_id ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_correlation_id ON audit_logs(correlation_id) WHERE correlation_id IS NOT NULL;

-- ============================================
-- Row-Level Security
-- ============================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;

-- Policy: Users see only their organizations
CREATE POLICY org_membership_policy ON organizations
  FOR ALL
  USING (
    id IN (
      SELECT organization_id FROM memberships 
      WHERE user_id = current_setting('app.current_user_id', true)::UUID
        AND status = 'active'
    )
  );

-- Policy: Users see only teams in their organizations
CREATE POLICY team_membership_policy ON teams
  FOR ALL
  USING (
    organization_id IN (
      SELECT organization_id FROM memberships 
      WHERE user_id = current_setting('app.current_user_id', true)::UUID
        AND status = 'active'
    )
  );

-- ============================================
-- Helper Functions
-- ============================================

CREATE OR REPLACE FUNCTION user_has_permission(
  p_user_id UUID,
  p_organization_id UUID,
  p_resource TEXT,
  p_action TEXT
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM memberships m
    JOIN role_permissions rp ON rp.role_id = m.role_id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE m.user_id = p_user_id
      AND m.organization_id = p_organization_id
      AND m.status = 'active'
      AND p.resource = p_resource
      AND p.action = p_action
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION user_permissions(
  p_user_id UUID,
  p_organization_id UUID
) RETURNS TABLE(resource TEXT, action TEXT) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT p.resource, p.action
  FROM memberships m
  JOIN role_permissions rp ON rp.role_id = m.role_id
  JOIN permissions p ON p.id = rp.permission_id
  WHERE m.user_id = p_user_id
    AND m.organization_id = p_organization_id
    AND m.status = 'active';
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================
-- Seed Data: Permissions
-- ============================================

INSERT INTO permissions (resource, action, description) VALUES
  ('documents', 'read', 'View documents'),
  ('documents', 'write', 'Create and edit documents'),
  ('documents', 'delete', 'Delete documents'),
  ('documents', 'review', 'Review OCR results'),
  ('cases', 'read', 'View cases'),
  ('cases', 'write', 'Create and edit cases'),
  ('cases', 'delete', 'Delete cases'),
  ('cases', 'approve', 'Approve case decisions'),
  ('users', 'read', 'View users'),
  ('users', 'write', 'Create and edit users'),
  ('users', 'invite', 'Invite new users'),
  ('users', 'disable', 'Disable user accounts'),
  ('organizations', 'read', 'View organization settings'),
  ('organizations', 'write', 'Modify organization settings'),
  ('organizations', 'billing', 'Manage billing'),
  ('analytics', 'read', 'View analytics dashboards'),
  ('analytics', 'export', 'Export analytics data'),
  ('system', 'admin', 'Full system access')
ON CONFLICT (resource, action) DO NOTHING;

-- ============================================
-- Seed Data: Global Roles
-- ============================================

WITH inserted_roles AS (
  INSERT INTO roles (organization_id, name, description) VALUES
    (NULL, 'customer', 'Standard customer user'),
    (NULL, 'support', 'Customer support representative'),
    (NULL, 'analyst', 'Data analyst'),
    (NULL, 'reviewer', 'Document reviewer'),
    (NULL, 'manager', 'Team manager'),
    (NULL, 'admin', 'Organization administrator'),
    (NULL, 'super_admin', 'Platform super administrator')
  ON CONFLICT DO NOTHING
  RETURNING id, name
)
INSERT INTO role_permissions (role_id, permission_id)
SELECT 
  r.id,
  p.id
FROM inserted_roles r
CROSS JOIN permissions p
WHERE 
  (r.name = 'customer' AND p.resource IN ('documents', 'cases') AND p.action = 'read')
  OR (r.name = 'customer' AND p.resource = 'cases' AND p.action = 'write')
  OR (r.name = 'support' AND p.resource IN ('cases', 'documents', 'users') AND p.action IN ('read', 'write'))
  OR (r.name = 'analyst' AND p.action IN ('read', 'export'))
  OR (r.name = 'reviewer' AND p.resource = 'documents' AND p.action IN ('read', 'review'))
  OR (r.name = 'reviewer' AND p.resource = 'cases' AND p.action = 'read')
  OR (r.name = 'manager' AND p.resource != 'system')
  OR (r.name = 'admin' AND p.resource != 'system')
  OR (r.name = 'super_admin')
ON CONFLICT DO NOTHING;

-- ============================================
-- Migration from existing schema
-- ============================================

-- Migrate existing app_membership to users + user_identities
INSERT INTO users (id, email, display_name, created_at, updated_at)
SELECT 
  person_id::UUID,
  COALESCE(email, 'unknown-' || person_id || '@placeholder.local'),
  display_name,
  created_at,
  updated_at
FROM app_membership
ON CONFLICT (id) DO NOTHING;

-- Create identity records (assuming Login.gov)
INSERT INTO user_identities (user_id, provider, external_sub, email, ial, last_used_at)
SELECT 
  person_id::UUID,
  'login_gov',
  person_id,
  COALESCE(email, 'unknown-' || person_id || '@placeholder.local'),
  'IAL2',
  NOW()
FROM app_membership
WHERE email IS NOT NULL
ON CONFLICT (provider, external_sub) DO NOTHING;

-- Keep app_membership for backward compatibility (mark as deprecated)
COMMENT ON TABLE app_membership IS 'DEPRECATED: Use users + memberships tables instead';

-- ============================================
-- Cleanup & Maintenance
-- ============================================

-- Auto-cleanup expired sessions (run daily)
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM sessions WHERE expires_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

-- Grant permissions (adjust based on your roles)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO your_app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO your_app_user;

-- ============================================
-- Commit
-- ============================================

COMMIT;
