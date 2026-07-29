# Profile Service Architecture

## Overview

The Profile Service is the **canonical identity and profile layer** that sits outside all applications. It reconciles identities from multiple IdPs (Login.gov, ID.me, Okta, Auth0, Firebase, LINE) into a single `person_id` that apps reference but never own.

## Core Principle

**Three-layer separation:**

| Layer | Owns | Location |
|-------|------|----------|
| **Authentication** | "Who are you?" (login, MFA) | IdPs: Login.gov, ID.me, Okta, Auth0, Firebase, LINE |
| **Profile** (this service) | Canonical person + shared attributes | Profile Service (standalone) |
| **App Data** | Domain data (ledgers, claims, game progress) | Each app's own DB |

**Apps never store identity.** They store domain data keyed by `person_id` the Profile Service hands out.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Identity Providers                        │
│  Login.gov │ ID.me │ Okta │ Auth0 │ Firebase │ LINE         │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
         ┌────────────────────────────┐
         │    Profile Service         │  ← Outside everything
         │  (own Postgres DB, API)    │     Owns: person_id,
         │                            │           identity links,
         │  Tables:                   │           shared attributes,
         │    - person                │           assurance levels
         │    - identity_link         │
         │    - profile               │
         │    - app_grant             │
         └────────────┬───────────────┘
                      │
         ┌────────────┼────────────┬──────────┬─────────┐
         ▼            ▼            ▼          ▼         ▼
   LedgerLens   VeteransConnect  Nihongo   VC-Staff   WWW
   (own DB,     (own DB,         (Firebase) (own DB)  (own DB)
    refs         refs                        refs       refs
    person_id)   person_id)                  person_id) person_id)
         │            │
         │            │
         ▼            ▼
    ┌────────────────────────────┐
    │      VA Lighthouse APIs     │
    │  (keyed by person_id)      │
    │   - Benefits Claims         │
    │   - Direct Deposit          │
    │   - Appeals                 │
    │   - Service History         │
    │   - VA Letters              │
    └────────────────────────────┘
```

## Database Schema

### person
Canonical identity anchor. One row per unique human.

```sql
person (
  person_id UUID PRIMARY KEY,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  status VARCHAR(20) -- 'active' | 'suspended' | 'deleted'
)
```

### identity_link
Maps IdP identities to persons. **One person can have multiple IdP identities.**

```sql
identity_link (
  link_id UUID PRIMARY KEY,
  person_id UUID FK -> person,
  idp VARCHAR(50), -- 'login_gov' | 'id_me' | 'okta' | 'auth0' | 'firebase' | 'line'
  external_sub VARCHAR(255), -- IdP's subject identifier
  plane VARCHAR(20), -- 'veteran' | 'business' | 'consumer' | 'workforce'
  assurance_level VARCHAR(20), -- 'low' | 'medium' | 'high' | 'very_high'
  verified_email VARCHAR(255),
  verified_phone VARCHAR(50),
  ial VARCHAR(10), -- Identity Assurance Level (NIST 800-63)
  aal VARCHAR(10), -- Authenticator Assurance Level
  linked_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  link_metadata JSONB,
  UNIQUE(idp, external_sub)
)
```

**Critical:** `UNIQUE(idp, external_sub)` ensures one IdP identity maps to exactly one person.

### profile
Shared attributes (display name, locale, avatar, preferences). **One profile per person.**

```sql
profile (
  person_id UUID PRIMARY KEY FK -> person,
  display_name VARCHAR(255),
  given_name VARCHAR(255),
  family_name VARCHAR(255),
  locale VARCHAR(10), -- 'en' | 'ja' | 'es'
  timezone VARCHAR(50),
  avatar_uri TEXT,
  primary_email VARCHAR(255),
  primary_phone VARCHAR(50),
  preferences JSONB,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
```

### app_grant
Per-app authorization. Apps check this before allowing access.

```sql
app_grant (
  grant_id UUID PRIMARY KEY,
  person_id UUID FK -> person,
  app_id VARCHAR(50), -- 'ledgerlens' | 'veteransconnect' | 'nihongo' | ...
  roles TEXT[], -- ['veteran', 'admin', 'staff']
  org_id UUID, -- For multi-tenant (optional)
  granted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  UNIQUE(person_id, app_id, org_id)
)
```

## API Endpoints

### Authentication Flow (Login.gov example)

```
GET  /auth/login
     → Redirects to Login.gov with OIDC params

GET  /auth/callback?code=...&state=...
     → Exchanges code for tokens
     → Decodes claims (sub, email, IAL, AAL)
     → Creates or retrieves person_id
     → Returns { person_id, profile, identity }
```

### Profile Management

```
GET    /v1/profile/:personId
PATCH  /v1/profile/:personId
GET    /v1/profile/:personId/identities
GET    /v1/profile/:personId/grants
```

### Authorization

```
GET  /v1/profile/:personId/access/:appId
     → Returns { allowed: true, grant } or 403

POST /v1/profile/grant
     → Body: { person_id, app_id, roles, org_id? }
     → Creates app_grant
```

### Veteran Status

```
POST /v1/profile/:personId/veteran-status
     → Body: { is_veteran: boolean }
     → Updates profile preferences
     → Elevates assurance_level to 'very_high' if Login.gov IAL2 + veteran confirmed
```

## Assurance Levels & Gating

| Level | Source | Apps Can | VA APIs Can |
|-------|--------|----------|-------------|
| `low` | Social login (LINE, Firebase) | Basic access | ❌ No |
| `medium` | Email-verified (Auth0, Okta) | Business functions | ❌ No |
| `high` | Login.gov IAL2 or ID.me | Veteran identity verified | ✅ Read-only |
| `very_high` | Login.gov IAL2 + VA confirmation | Sensitive operations | ✅ Read + Write |

**Rule:** VA APIs require `assurance_level >= 'high'`. Apps must check this before calling VA endpoints.

## Identity Linking Rules

### Safe Linking
1. **User-initiated:** User explicitly links two accounts in-app (requires re-auth).
2. **High-assurance match:** Login.gov or ID.me verified identity anchors the person; lower-assurance IdPs attach to it.

### Unsafe (Never Auto-Merge)
❌ **Do not auto-merge** on matching email. Email can be spoofed or shared. Silent merging = account takeover vector.

### Example: Multi-IdP Flow
1. User logs in via **Login.gov** (IAL2) → creates `person_id` with `assurance_level: 'high'`
2. Later, user logs in via **LINE** (social) → profile service sees no existing link
3. App prompts: "Link this LINE account to your existing profile?"
4. User confirms → new `identity_link` row with `idp: 'line'`, `assurance_level: 'low'`, same `person_id`

Result: One person, two identity links, highest assurance level wins for VA API access.

## App Integration Pattern

### LedgerLens Example

```typescript
import { ProfileServiceClient } from '@platform/ledgerlens/infra/profile-client';
import { DirectDepositService } from '@platform/va-api';

const profileClient = new ProfileServiceClient({ 
  baseUrl: 'http://profile-service:3100' 
});

const depositService = new DirectDepositService(
  VA_DIRECT_DEPOSIT_CLIENT_ID,
  VA_DIRECT_DEPOSIT_CLIENT_SECRET
);

// 1. Check access
const grant = await profileClient.checkAccess(personId, 'ledgerlens');

// 2. Call VA API (keyed by person_id)
const deposit = await depositService.getDirectDeposit({
  personId,
  assuranceLevel: 'very_high'
});

// 3. Store reference in app DB (never store PII)
await ledgerRepo.createEntry({
  person_id: personId, // FK reference only
  entry_type: 'va_deposit',
  description: 'Direct Deposit Retrieved',
  metadata: { accessed_at: new Date() }
});
```

**Apps store:**
- `person_id` (foreign key)
- Domain-specific data (ledger entries, game progress, claim drafts)

**Apps NEVER store:**
- Email, phone, name (→ Profile Service)
- SSN, veteran status, benefits data (→ VA APIs, never persisted)

## Deployment

- **Service:** Standalone Fastify API (Node.js/TypeScript)
- **Database:** Postgres (Neon free tier → self-hosted later)
- **Auth:** OIDC client for Login.gov/ID.me
- **Deploy:** OpenTofu + K8s, blue-green via GitLab CI
- **Port:** 3100 (internal)
- **Dependencies:** None (apps depend on it, not vice versa)

## Migration Path

1. Stand up Profile Service + Postgres
2. Define schema + seed assurance rules
3. Wire Login.gov OIDC flow
4. Migrate **LedgerLens** first (smallest surface)
5. Add shared middleware for token validation
6. Roll remaining apps one at a time

## Security

- **PII:** Only in Profile Service DB, never in app DBs
- **Audit:** All identity changes logged to `identity_audit` table
- **Token flow:** Apps validate IdP JWT → call Profile Service with verified `sub` → get `person_id`
- **Secrets:** IdP credentials in vault, never in code
- **GDPR/Delete:** Delete `person` cascades to `identity_link`, `profile`, `app_grant`

## Why This Works for Your Four-Plane Design

You already committed to **different IdPs per audience:**
- **Veteran plane:** Login.gov, ID.me
- **Workforce plane:** Okta
- **Business plane:** Auth0
- **Consumer plane:** Firebase, LINE

No single app can be the natural home for a person who spans all planes. Only a **neutral service outside all apps** can reconcile them.

The Profile Service is that layer—it's the **system-of-record for canonical identity** while Authentik remains the audit trail for logins.
