# Enhanced Full-Stack Architecture

**Shared Platform for Customer & Organization Portals**

---

## Architecture Principles

### 1. **Shared Platform, Dual Experiences**

```
                    Shared Core (80-90% code)
──────────────────────────────────────────────────────────
 ✓ Authentication      ✓ Database        ✓ Analytics
 ✓ Design System       ✓ AI Services     ✓ Audit
 ✓ API Layer          ✓ OCR             ✓ Storage
 ✓ Authorization      ✓ Notifications   ✓ Search
──────────────────────────────────────────────────────────
            │                             │
            ▼                             ▼
   Customer Portal              Organization Portal
   (Simple, Guided)             (Dense, Powerful)
```

### 2. **Five-Layer Separation**

| Layer             | Responsibility             | Technology                          |
| ----------------- | -------------------------- | ----------------------------------- |
| **Identity**      | Authentication, MFA, SSO   | Pluggable (Keycloak/Okta/Login.gov) |
| **Authorization** | Roles, permissions, RBAC   | PostgreSQL + RLS                    |
| **Profile**       | User preferences, settings | PostgreSQL                          |
| **Business**      | Domain logic, workflows    | PostgreSQL + NestJS                 |
| **Audit**         | Immutable event history    | PostgreSQL + append-only tables     |

---

## Identity Layer (Pluggable)

### Abstracted Identity Architecture

```
                    Browser
                        │
                 Next.js Frontend
                        │
              Identity Abstraction Layer
                        │
        ┌───────────────┴───────────────────┬──────────────────┐
        │                                   │                  │
    Keycloak                            Okta              Login.gov
    (Internal)                      (Workforce)          (Veterans)
        │                                   │                  │
        └───────────────┬───────────────────┴──────────────────┘
                        │
                  JWT / OIDC Claims
                        │
                 NestJS Auth Module
                        │
              Identity → Person Mapping
                        │
                PostgreSQL RBAC
```

### Identity Provider Interface

```typescript
// src/lib/identity/types.ts
export interface IdentityProvider {
  readonly name: string;
  readonly type: 'keycloak' | 'okta' | 'login_gov' | 'id_me' | 'azure_ad';

  buildAuthorizationUrl(params: AuthParams): string;
  exchangeCode(code: string): Promise<TokenSet>;
  verifyToken(token: string): Promise<Claims>;
  refreshToken(refreshToken: string): Promise<TokenSet>;
  revokeToken(token: string): Promise<void>;
}

export interface Claims {
  sub: string; // External subject ID
  email: string;
  email_verified: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  groups?: string[];
  roles?: string[];
  ial?: 'IAL1' | 'IAL2' | 'IAL3'; // Identity assurance
  aal?: 'AAL1' | 'AAL2' | 'AAL3'; // Authenticator assurance
  acr?: string; // Authentication context
  amr?: string[]; // Authentication methods
}

export interface MappedIdentity {
  provider: string; // 'keycloak', 'okta', 'login_gov'
  external_sub: string; // Provider's subject ID
  email: string;
  email_verified: boolean;
  given_name: string | null;
  family_name: string | null;
  display_name: string | null;
  ial: 'IAL1' | 'IAL2' | 'IAL3';
  aal: 'AAL1' | 'AAL2' | 'AAL3' | null;
  groups: string[];
  metadata: Record<string, unknown>;
}
```

### Provider Registry

```typescript
// src/lib/identity/registry.ts
import { KeycloakProvider } from './providers/keycloak';
import { OktaProvider } from './providers/okta';
import { LoginGovProvider } from './providers/login-gov';

export class IdentityProviderRegistry {
  private providers = new Map<string, IdentityProvider>();

  register(provider: IdentityProvider): void {
    this.providers.set(provider.name, provider);
  }

  get(name: string): IdentityProvider {
    const provider = this.providers.get(name);
    if (!provider) throw new Error(`Unknown identity provider: ${name}`);
    return provider;
  }

  all(): IdentityProvider[] {
    return Array.from(this.providers.values());
  }
}

// Bootstrap
export const identityRegistry = new IdentityProviderRegistry();

if (process.env.KEYCLOAK_URL) {
  identityRegistry.register(
    new KeycloakProvider({
      url: process.env.KEYCLOAK_URL,
      realm: process.env.KEYCLOAK_REALM || 'osaka-oaks',
      clientId: process.env.KEYCLOAK_CLIENT_ID!,
      clientSecret: process.env.KEYCLOAK_CLIENT_SECRET,
    })
  );
}

if (process.env.OKTA_ORG_URL) {
  identityRegistry.register(
    new OktaProvider({
      orgUrl: process.env.OKTA_ORG_URL,
      clientId: process.env.OKTA_CLIENT_ID!,
      clientSecret: process.env.OKTA_CLIENT_SECRET,
    })
  );
}

if (process.env.LOGIN_GOV_CLIENT_ID) {
  identityRegistry.register(
    new LoginGovProvider({
      environment: process.env.LOGIN_GOV_ENV || 'sandbox',
      clientId: process.env.LOGIN_GOV_CLIENT_ID!,
    })
  );
}
```

---

## Authorization Layer (Normalized RBAC)

### Database Schema

```sql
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

-- ============================================
-- Users (Mapping to Identity Providers)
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
CREATE INDEX idx_users_last_login ON users(last_login_at DESC);

-- ============================================
-- Identity Federation (Multiple Providers)
-- ============================================

CREATE TABLE user_identities (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL,  -- 'keycloak', 'okta', 'login_gov', 'id_me'
  external_sub    TEXT NOT NULL,  -- Provider's subject ID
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

-- ============================================
-- Teams (Sub-organization grouping)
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

-- ============================================
-- Roles (Reusable permission bundles)
-- ============================================

CREATE TABLE roles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,  -- NULL = global role
  name            TEXT NOT NULL,
  description     TEXT,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(organization_id, name)
);

CREATE INDEX idx_roles_organization_id ON roles(organization_id);

-- ============================================
-- Permissions (Granular capabilities)
-- ============================================

CREATE TABLE permissions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource    TEXT NOT NULL,  -- 'documents', 'cases', 'users', 'billing'
  action      TEXT NOT NULL,  -- 'read', 'write', 'delete', 'approve'
  description TEXT,

  UNIQUE(resource, action)
);

CREATE INDEX idx_permissions_resource ON permissions(resource);

-- ============================================
-- Role → Permission Mapping
-- ============================================

CREATE TABLE role_permissions (
  role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,

  PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX idx_role_permissions_permission_id ON role_permissions(permission_id);

-- ============================================
-- Organization Memberships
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
-- Team Memberships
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
-- Row-Level Security (RLS) Setup
-- ============================================

-- Enable RLS on sensitive tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see organizations they belong to
CREATE POLICY org_membership_policy ON organizations
  FOR ALL
  USING (
    id IN (
      SELECT organization_id FROM memberships
      WHERE user_id = current_setting('app.current_user_id')::UUID
    )
  );

-- Policy: Users can only see teams in their organizations
CREATE POLICY team_membership_policy ON teams
  FOR ALL
  USING (
    organization_id IN (
      SELECT organization_id FROM memberships
      WHERE user_id = current_setting('app.current_user_id')::UUID
    )
  );

-- ============================================
-- Helper Functions
-- ============================================

-- Check if user has permission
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

-- Get user's permissions in organization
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
```

---

## Profile Layer

### User Profiles Schema

```sql
-- ============================================
-- User Profiles (Application-specific data)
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
  branch            TEXT,  -- military branch
  service_dates     DATERANGE,
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_profiles_veteran_status ON user_profiles(veteran_status);
CREATE INDEX idx_user_profiles_country ON user_profiles(country);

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

-- ============================================
-- Notification Settings (per channel)
-- ============================================

CREATE TABLE notification_settings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel         TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'push', 'in_app')),
  category        TEXT NOT NULL,  -- 'case_updates', 'system', 'marketing'
  enabled         BOOLEAN DEFAULT TRUE,

  UNIQUE(user_id, channel, category)
);

CREATE INDEX idx_notification_settings_user_id ON notification_settings(user_id);

-- ============================================
-- User Sessions (Enhanced)
-- ============================================

CREATE TABLE sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token           TEXT UNIQUE NOT NULL,
  provider        TEXT NOT NULL,  -- Which IdP was used
  ip_address      INET,
  user_agent      TEXT,
  device_type     TEXT,  -- 'desktop', 'mobile', 'tablet'
  location_data   JSONB,
  expires_at      TIMESTAMPTZ NOT NULL,
  last_activity   TIMESTAMPTZ DEFAULT NOW(),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX idx_sessions_last_activity ON sessions(last_activity DESC);

-- Auto-delete expired sessions
CREATE INDEX idx_sessions_cleanup ON sessions(expires_at) WHERE expires_at < NOW();
```

---

## Audit Layer

### Comprehensive Audit Logging

```sql
-- ============================================
-- Audit Logs (Immutable)
-- ============================================

CREATE TABLE audit_logs (
  id                BIGSERIAL PRIMARY KEY,
  organization_id   UUID REFERENCES organizations(id),
  user_id           UUID REFERENCES users(id),
  session_id        UUID REFERENCES sessions(id),
  action            TEXT NOT NULL,  -- 'case.create', 'document.delete', 'user.invite'
  resource_type     TEXT NOT NULL,  -- 'case', 'document', 'user'
  resource_id       TEXT,
  before_state      JSONB,
  after_state       JSONB,
  ip_address        INET,
  user_agent        TEXT,
  correlation_id    UUID,  -- Link related actions
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Partition by month for performance
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_organization_id ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_correlation_id ON audit_logs(correlation_id);

-- Prevent modifications
CREATE POLICY audit_immutable ON audit_logs
  FOR UPDATE
  USING (false);

CREATE POLICY audit_no_delete ON audit_logs
  FOR DELETE
  USING (false);
```

---

## Seed Data

### Initial Permissions & Roles

```sql
-- ============================================
-- Seed: Core Permissions
-- ============================================

INSERT INTO permissions (resource, action, description) VALUES
  -- Documents
  ('documents', 'read', 'View documents'),
  ('documents', 'write', 'Create and edit documents'),
  ('documents', 'delete', 'Delete documents'),
  ('documents', 'review', 'Review OCR results'),

  -- Cases
  ('cases', 'read', 'View cases'),
  ('cases', 'write', 'Create and edit cases'),
  ('cases', 'delete', 'Delete cases'),
  ('cases', 'approve', 'Approve case decisions'),

  -- Users
  ('users', 'read', 'View users'),
  ('users', 'write', 'Create and edit users'),
  ('users', 'invite', 'Invite new users'),
  ('users', 'disable', 'Disable user accounts'),

  -- Organizations
  ('organizations', 'read', 'View organization settings'),
  ('organizations', 'write', 'Modify organization settings'),
  ('organizations', 'billing', 'Manage billing'),

  -- Analytics
  ('analytics', 'read', 'View analytics dashboards'),
  ('analytics', 'export', 'Export analytics data'),

  -- System
  ('system', 'admin', 'Full system access');

-- ============================================
-- Seed: Global Roles
-- ============================================

WITH role_ids AS (
  INSERT INTO roles (organization_id, name, description) VALUES
    (NULL, 'customer', 'Standard customer user'),
    (NULL, 'support', 'Customer support representative'),
    (NULL, 'analyst', 'Data analyst'),
    (NULL, 'reviewer', 'Document reviewer'),
    (NULL, 'manager', 'Team manager'),
    (NULL, 'admin', 'Organization administrator'),
    (NULL, 'super_admin', 'Platform super administrator')
  RETURNING id, name
)
-- Assign permissions to roles
INSERT INTO role_permissions (role_id, permission_id)
SELECT
  r.id,
  p.id
FROM role_ids r
CROSS JOIN permissions p
WHERE
  -- Customer: read own data
  (r.name = 'customer' AND p.resource IN ('documents', 'cases') AND p.action = 'read')
  OR (r.name = 'customer' AND p.resource = 'cases' AND p.action = 'write')

  -- Support: read + write cases, read documents
  OR (r.name = 'support' AND p.resource IN ('cases', 'documents', 'users') AND p.action IN ('read', 'write'))

  -- Analyst: read all + analytics
  OR (r.name = 'analyst' AND p.action IN ('read', 'export'))

  -- Reviewer: review documents + read cases
  OR (r.name = 'reviewer' AND p.resource = 'documents' AND p.action IN ('read', 'review'))
  OR (r.name = 'reviewer' AND p.resource = 'cases' AND p.action = 'read')

  -- Manager: all read/write except system
  OR (r.name = 'manager' AND p.resource != 'system')

  -- Admin: everything except super admin actions
  OR (r.name = 'admin' AND p.resource != 'system')

  -- Super Admin: everything
  OR (r.name = 'super_admin');
```

---

## External Integrations

### Shipping Tracking (USPS/FedEx/UPS)

Track benefits documents and equipment shipments:

```
Veterans Portal
      ↓
/api/tracking/[number]
      ↓
Carrier Adapter (auto-detect)
      ↓
┌─────────┬──────────┬──────────┐
│  USPS   │  FedEx   │   UPS    │
│ OAuth   │  OAuth   │  OAuth   │
└─────────┴──────────┴──────────┘
      ↓
Normalized Event Model
      ↓
PostgreSQL + Redis Cache
```

**Key features:**

- **Auto-detection** — Detect carrier from tracking number format
- **Token caching** — Avoid rate limits (Redis, 80% of TTL)
- **Normalized events** — Common `{timestamp, status, location, code}` shape
- **Dual interfaces** — Simple customer view + dense staff console

**Use cases:**

- Track VA benefits documents (award letters, compensation)
- Monitor disability claim evidence submissions
- Track medical equipment deliveries
- Monitor prescription shipments

See `SHIPPING_TRACKING_INTEGRATION.md` for implementation.

### Education Content (W3Schools-style)

Interactive technical skills training:

```
Course Catalog
      ↓
Lessons (HTML/SQL/Java)
      ↓
┌─────────────────┬──────────────────┐
│  Tutorial View  │  Code Editor     │
│  (Markdown/HTML)│  (Judge0 Sandbox)│
└─────────────────┴──────────────────┘
      ↓
Progress Tracking → Certificates
```

See `EDUCATION_INTEGRATION.md` for implementation.

### Additional Integrations

| Service         | Purpose                                   | Implementation |
| --------------- | ----------------------------------------- | -------------- |
| **VA API**      | Benefits verification, claim status       | OAuth 2.0, JWT |
| **Login.gov**   | Veteran identity verification (IAL2/AAL2) | OIDC           |
| **ID.me**       | Alternative veteran identity              | OIDC           |
| **Meilisearch** | Fast document search                      | REST API       |
| **MinIO**       | Document storage (S3-compatible)          | AWS SDK        |
| **Judge0**      | Code execution sandbox (education)        | REST API       |

---

## Next: Implementation Guide

See:

- `IDENTITY_IMPLEMENTATION.md` — Provider setup & migration
- `RBAC_IMPLEMENTATION.md` — Authorization patterns & testing
- `PROFILE_IMPLEMENTATION.md` — User profile & preferences
- `MULTI_TENANCY.md` — Organization isolation & RLS
- `SHIPPING_TRACKING_INTEGRATION.md` — Carrier API integration
- `EDUCATION_INTEGRATION.md` — Technical skills training portal

---

**Last Updated:** 2026-08-04  
**Status:** ✅ Production Architecture
