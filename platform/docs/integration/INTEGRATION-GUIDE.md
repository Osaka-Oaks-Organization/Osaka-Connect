# Integration Guide: Profile Service + VA APIs

## Quick Start

This guide shows how to integrate LedgerLens and VeteransConnect with the Profile Service and VA Lighthouse APIs.

## Architecture Summary

```
┌─────────────┐
│  Login.gov  │ (IAL2 verified identity)
└──────┬──────┘
       │
       ▼
┌──────────────────┐
│ Profile Service  │ → Returns person_id
└────────┬─────────┘
         │
    ┌────┴────┬──────────────┐
    ▼         ▼              ▼
LedgerLens  Veterans     VA APIs
  (refs      (refs      (keyed by
 person_id) person_id)  person_id)
```

## Setup Steps

### 1. Environment Variables

Create a `.env.local` file (gitignored) in each app:

#### Profile Service (`services/profile/.env.local`)
```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/profile
PORT=3100

# Login.gov Sandbox
LOGINGOV_ISSUER_URL=https://idp.int.identitysandbox.gov
LOGINGOV_CLIENT_ID=your-client-id
LOGINGOV_PRIVATE_KEY='{"kty":"RSA",...}'  # JWK format
LOGINGOV_REDIRECT_URI=http://localhost:3100/auth/callback

CORS_ORIGIN=http://localhost:3000,http://localhost:3001
```

#### LedgerLens (`apps/ledgerlens/.env.local`)
```bash
PROFILE_SERVICE_URL=http://localhost:3100

# VA API OAuth Clients (from your sandbox)
VA_DIRECT_DEPOSIT_CLIENT_ID=0oa1cchupxufE0x2d2p8
VA_DIRECT_DEPOSIT_CLIENT_SECRET=your-secret
VA_LETTER_GENERATOR_CLIENT_ID=0oa1cchxu5anI3jiZ2p8
VA_LETTER_GENERATOR_CLIENT_SECRET=your-secret
VA_BENEFITS_CLAIMS_CLIENT_ID=0oa1bwz3t9qvqPRex2p8
VA_BENEFITS_CLAIMS_CLIENT_SECRET=your-secret
VA_BENEFITS_DOCUMENTS_CLIENT_ID=0oa1cchptq4ZHisWO2p8
VA_BENEFITS_DOCUMENTS_CLIENT_SECRET=your-secret

VA_API_BASE_URL=https://sandbox-api.va.gov
```

#### VeteransConnect (`apps/veterans/.env.local`)
```bash
PROFILE_SERVICE_URL=http://localhost:3100

# VA API OAuth Clients
VA_APPEALS_STATUS_CLIENT_ID=0oa1bwz8gishfdONX2p8
VA_APPEALS_STATUS_CLIENT_SECRET=your-secret
VA_APPEALABLE_ISSUES_CLIENT_ID=0oa1bwzelvhiZTsCc2p8
VA_APPEALABLE_ISSUES_CLIENT_SECRET=your-secret
VA_LEGACY_APPEALS_CLIENT_ID=0oa1bwzdfkxZmDhp32p8
VA_LEGACY_APPEALS_CLIENT_SECRET=your-secret
VA_SERVICE_HISTORY_CLIENT_ID=0oa1bwzms14Qmc1DT2p8
VA_SERVICE_HISTORY_CLIENT_SECRET=your-secret
VA_COMMUNITY_CARE_CLIENT_ID=0oa1bwzg1cqmLhWXT2p8
VA_COMMUNITY_CARE_CLIENT_SECRET=your-secret

VA_API_BASE_URL=https://sandbox-api.va.gov
```

### 2. Database Setup

```bash
cd services/profile

# Install dependencies
pnpm install

# Run migrations
pnpm db:migrate

# Seed initial data (optional)
pnpm db:seed
```

### 3. Start Services

Terminal 1 - Profile Service:
```bash
cd services/profile
pnpm dev
# → http://localhost:3100
```

Terminal 2 - LedgerLens:
```bash
cd apps/ledgerlens
pnpm dev
# → http://localhost:3000
```

Terminal 3 - VeteransConnect:
```bash
cd apps/veterans
pnpm dev
# → http://localhost:3001
```

## Login Flow

### Step 1: User clicks "Login with Login.gov"

Frontend redirects to:
```
GET http://localhost:3100/auth/login
```

### Step 2: Login.gov authenticates user

User completes IAL2 verification on Login.gov sandbox.

### Step 3: Callback returns person_id

Login.gov redirects back with code:
```
GET http://localhost:3100/auth/callback?code=...&state=...
```

Response:
```json
{
  "person_id": "a1b2c3d4-...",
  "profile": {
    "person_id": "a1b2c3d4-...",
    "display_name": "John Doe",
    "given_name": "John",
    "family_name": "Doe",
    "locale": "en",
    "primary_email": "john@example.gov",
    "preferences": {}
  },
  "identity": {
    "idp": "login_gov",
    "assurance_level": "high",
    "verified_email": "john@example.gov"
  }
}
```

### Step 4: Frontend stores person_id

```typescript
// Store in session/cookie
sessionStorage.setItem('person_id', response.person_id);

// Redirect to app
window.location.href = '/dashboard';
```

## App Integration

### LedgerLens: Sync VA Claims

```typescript
// apps/ledgerlens/src/app/ledger-service.ts
import { BenefitsClaimsService } from '@platform/va-api';

const claimsService = new BenefitsClaimsService(
  process.env.VA_BENEFITS_CLAIMS_CLIENT_ID!,
  process.env.VA_BENEFITS_CLAIMS_CLIENT_SECRET!
);

// Get person_id from session
const personId = getPersonIdFromSession();

// Fetch claims from VA API
const claims = await claimsService.getClaims({
  personId,
  assuranceLevel: 'high'
});

// Store references in LedgerLens DB (not the claim data itself)
for (const claim of claims) {
  await db.ledgerEntry.create({
    person_id: personId, // FK reference only
    entry_type: 'va_claim',
    description: `VA Claim: ${claim.attributes.claimType}`,
    source_reference: claim.id, // VA's claim ID
    metadata: {
      claim_status: claim.attributes.status,
      synced_at: new Date().toISOString()
    }
  });
}
```

### VeteransConnect: Check Appeals

```typescript
// apps/veterans/src/app/veterans-service.ts
import { AppealsService } from '@platform/va-api';

const appealsService = new AppealsService(
  process.env.VA_APPEALS_STATUS_CLIENT_ID!,
  process.env.VA_APPEALS_STATUS_CLIENT_SECRET!
);

const personId = getPersonIdFromSession();

// Fetch appeals from VA API
const appeals = await appealsService.getAppeals({
  personId,
  assuranceLevel: 'high'
});

// Store case references in VeteransConnect DB
for (const appeal of appeals) {
  await db.benefitCase.create({
    person_id: personId,
    case_type: 'appeal',
    status: appeal.attributes.status,
    va_reference_id: appeal.id,
    metadata: {
      appeal_type: appeal.attributes.type,
      events: appeal.attributes.events
    }
  });
}
```

## API Reference

### Profile Service

#### Get Profile
```
GET /v1/profile/:personId

Response:
{
  "person_id": "uuid",
  "display_name": "John Doe",
  "given_name": "John",
  "family_name": "Doe",
  "locale": "en",
  "timezone": "America/New_York",
  "primary_email": "john@example.gov",
  "preferences": {}
}
```

#### Check App Access
```
GET /v1/profile/:personId/access/ledgerlens

Response:
{
  "allowed": true,
  "grant": {
    "grant_id": "uuid",
    "person_id": "uuid",
    "app_id": "ledgerlens",
    "roles": ["veteran"],
    "granted_at": "2026-07-21T..."
  }
}
```

#### Confirm Veteran Status
```
POST /v1/profile/:personId/veteran-status
Body: { "is_veteran": true }

Response:
{
  "success": true,
  "person_id": "uuid",
  "veteran_status": "confirmed"
}
```

### VA API Services

All VA API calls include `personId` in the request context:

```typescript
const context: VARequestContext = {
  personId: 'uuid-from-profile-service',
  assuranceLevel: 'high', // or 'very_high'
  veteranIcn: 'optional-icn' // if known
};

const result = await vaService.someMethod(context);
```

## Data Flow Rules

### ✅ DO
- Store `person_id` as foreign key in app DBs
- Store references to VA resources (claim IDs, appeal IDs)
- Store app-specific domain data (ledger entries, case notes)
- Call Profile Service to get display name, email, locale
- Call VA APIs with `person_id` to fetch real-time data

### ❌ DON'T
- Store email, phone, name in app DB (→ Profile Service owns this)
- Store SSN, veteran benefits data (→ VA APIs, never persist)
- Auto-merge identities on matching email (→ account takeover risk)
- Cache VA API responses long-term (→ stale data, compliance issues)

## Testing with Sandbox

### Login.gov Sandbox Test Users

Create test users at: https://idp.int.identitysandbox.gov

Test user example:
- Email: `test@example.gov`
- IAL: `http://idmanagement.gov/ns/assurance/ial/2` (verified)
- AAL: `http://idmanagement.gov/ns/assurance/aal/2` (phishing-resistant)

### VA API Sandbox

All VA API calls use sandbox credentials. No real veteran data is accessed.

Test ICN (Veteran ID): Use synthetic test ICNs provided by VA sandbox documentation.

## Troubleshooting

### "Profile not found"
- User hasn't logged in yet → redirect to `/auth/login`
- Check that Login.gov callback completed successfully
- Verify `person_id` is stored in session

### "Access denied" (403)
- App grant not created → call `POST /v1/profile/grant`
- Check assurance level: VA APIs require `high` or `very_high`
- Verify Login.gov IAL2 assertion

### VA API "Unauthorized" (401)
- OAuth token expired → client auto-refreshes, check credentials
- Wrong client ID/secret → verify `.env.local` matches sandbox credentials
- Missing `X-Person-Id` header → ensure context includes `personId`

## Next Steps

1. **Deploy Profile Service** to staging (Kubernetes)
2. **Wire Login.gov production** credentials (after sandbox testing)
3. **Add Authentik integration** for audit trail
4. **Implement GDPR delete** cascade in Profile Service
5. **Add monitoring** for VA API rate limits and errors

## Support

- Profile Service: `services/profile/ARCHITECTURE.md`
- VA API Clients: `packages/va-api/README.md`
- Login.gov Docs: https://developers.login.gov/oidc/
- VA Lighthouse: https://developer.va.gov/
