# VeteransConnect Architecture

**IAL2-gated federal benefits platform** — Login.gov/ID.me → Profile Service → VA API

---

## Architecture Overview

VeteransConnect implements a **multi-plane identity system** with IAL2 assurance requirements for veteran-specific actions.

```
┌─────────────────────────────────────────────────────────────────┐
│                      VeteransConnect                             │
│          (Next.js App - Standalone Repository)                   │
└──────────────┬──────────────────────────────────────────────────┘
               │
     ┌─────────┼─────────┬──────────────┬──────────────┐
     │         │         │              │              │
┌────▼─────┐ ┌▼────────▼──┐   ┌───────▼────┐   ┌────▼──────┐
│Login.gov │ │   ID.me    │   │  Profile   │   │  VA API   │
│  (IAL2)  │ │   (IAL2)   │   │  Service   │   │ (sandbox) │
└──────────┘ └────────────┘   └────────────┘   └───────────┘
```

## Core Principles (from ADRs)

### 1. Multi-Plane Identity (ADR-001, ADR-003)

| Plane       | IdP              | Users          | IAL/AAL   |
| ----------- | ---------------- | -------------- | --------- |
| **Citizen** | Login.gov, ID.me | Veterans       | IAL2/AAL2 |
| Customer    | Auth0            | Business users | IAL1/AAL2 |
| Workforce   | Okta             | Internal staff | IAL1/AAL2 |
| Consumer    | Firebase, LINE   | Consumers      | IAL1/AAL1 |

**VeteransConnect uses the Citizen plane exclusively.**

### 2. Identity Key: `(issuer, sub)` (ADR-003 D2)

- Never use email as primary key
- Never auto-merge on email match
- Account linking is explicit and audited

### 3. Profile Service Integration (ADR-004)

Apps **never** own shared identity data:

- Store only `person_id`
- Call `/v1/resolve` for identity resolution
- Call `/v1/profile` for profile data

### 4. IAL2 Gating (ADR-003 D4)

VeteransConnect requires **IAL2** assurance:

- Login.gov IAL2 verified accounts
- ID.me verified accounts
- **No** social logins (Google, Facebook)
- **No** unverified Auth0 accounts

---

## Key Components

### Authentication Flow

```typescript
// 1. User clicks "Sign in with Login.gov" or "Sign in with ID.me"
// 2. BFF initiates OIDC Authorization Code + PKCE flow
// 3. User completes IAL2 proofing at IdP
// 4. BFF exchanges code for tokens, validates IAL2
// 5. BFF calls Profile Service /v1/resolve with (idp, external_sub)
// 6. Profile Service returns person_id + profile
// 7. App session stores person_id only
```

### Authorization

**Two levels:**

1. **System roles** (Okta groups) - not used in v1
2. **Org roles** (membership rows) - for future multi-tenant

RLS policies enforce authorization at database level.

### VA API Integration (Track B)

Separate from Login.gov/ID.me authentication:

| API                  | Use                   | Auth Method          |
| -------------------- | --------------------- | -------------------- |
| Veteran Confirmation | Verify veteran status | API Key              |
| Benefits Claims      | Read claims           | OAuth (user consent) |
| Service History      | Read service records  | OAuth (user consent) |

**Critical:** Never use VA OAuth token as app's primary identity.

---

## Directory Structure

```
/Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans/
├── app/                    # Next.js App Router
│   ├── api/
│   │   ├── auth/          # Login.gov, ID.me callbacks
│   │   │   ├── login-gov/
│   │   │   ├── id-me/
│   │   │   └── callback/
│   │   ├── va/            # VA API proxies
│   │   │   └── confirmation/
│   │   ├── health/        # Health check
│   │   └── smoke/         # Smoke test
│   ├── dashboard/         # Protected routes
│   ├── profile/
│   ├── claims/
│   ├── benefits/
│   └── service-history/
├── src/
│   ├── app/               # Application services
│   │   └── veterans-service.ts
│   ├── domain/            # Domain models
│   │   ├── benefit-case.ts
│   │   └── profile/
│   ├── infra/             # Infrastructure adapters
│   │   ├── profile-client.ts
│   │   └── profile.ts
│   └── ports/             # Port interfaces
│       └── profile.ts
├── api/                   # External API docs/stubs
│   ├── auth/
│   └── va/
├── ARCHITECTURE.md        # This file
├── README.md              # Setup instructions
├── DOCKER.md              # Docker setup
└── package.json
```

---

## Environment Variables

Required environment variables (`.env.local`):

```bash
# App
NEXT_PUBLIC_APP_URL=http://localhost:3003
NODE_ENV=development

# Login.gov (Sandbox)
LOGINGOV_CLIENT_ID=
LOGINGOV_CLIENT_SECRET=
LOGINGOV_ISSUER=https://idp.int.identitysandbox.gov
LOGINGOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback

# ID.me (Sandbox)
IDME_CLIENT_ID=
IDME_CLIENT_SECRET=
IDME_ISSUER=https://api.idmelabs.com
IDME_REDIRECT_URI=http://localhost:3003/api/auth/id-me/callback

# Profile Service
PROFILE_SERVICE_URL=http://localhost:3001
PROFILE_SERVICE_API_KEY=

# VA API (Sandbox)
VA_API_URL=https://sandbox-api.va.gov
VA_API_KEY=
VA_CONFIRMATION_API_KEY=

# Session
SESSION_SECRET=
```

---

## Data Model

### Local Database Tables

```sql
-- Veterans-specific domain data only
-- person_id foreign key to Profile Service

CREATE TABLE benefit_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,  -- FK to Profile Service
  claim_id TEXT NOT NULL,
  status TEXT NOT NULL,
  filed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(person_id, claim_id)
);

CREATE TABLE service_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,
  branch TEXT,
  start_date DATE,
  end_date DATE,
  discharge_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS policies
ALTER TABLE benefit_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_records ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY benefit_cases_isolation ON benefit_cases
  FOR ALL
  USING (person_id = current_setting('app.person_id')::UUID);

CREATE POLICY service_records_isolation ON service_records
  FOR ALL
  USING (person_id = current_setting('app.person_id')::UUID);
```

### Profile Service Schema (external)

See Profile Service documentation for:

- `person` table
- `identity_link` table
- `profile` table
- `app_grant` table

---

## Security Considerations

### 1. IAL2 Enforcement

```typescript
// Middleware enforces IAL2
if (session.assurance_level !== 'IAL2') {
  return redirect('/error/insufficient-assurance');
}
```

### 2. RLS Always On

```typescript
// Set session context for RLS
await db.query('SET LOCAL app.person_id = $1', [personId]);
```

### 3. No Credential Storage

- Never store passwords
- Never store IdP tokens long-term
- Session tokens only, short-lived

### 4. VA API Isolation

- VA OAuth tokens never used for app auth
- API keys in environment only
- Rate limiting on all VA API calls

---

## Deployment

### Docker Development

```bash
# Start with hot reload
docker-compose -f docker-compose.dev.yml up

# Access at http://localhost:3003
```

### Production (Future)

- Cloudflare Workers (BFF/API routes)
- Supabase (Postgres + RLS)
- Static assets on CDN
- Profile Service as separate deploy

---

## Next Steps

1. **Profile Service Setup** - Deploy standalone service
2. **Login.gov Registration** - Agency partnership agreement
3. **ID.me Registration** - Partner agreement + API keys
4. **VA API Keys** - Request sandbox access
5. **Database Setup** - Postgres with RLS
6. **CI/CD** - GitLab pipelines
7. **Monitoring** - Error tracking + audit logs

---

## References

- ADR-003: Application IAM roles and federation
- ADR-004: Canonical Profile Service
- Login.gov Developer Docs: https://developers.login.gov
- ID.me Developer Docs: https://developer.id.me
- VA API Docs: https://developer.va.gov
- NIST SP 800-63-3: Digital Identity Guidelines
