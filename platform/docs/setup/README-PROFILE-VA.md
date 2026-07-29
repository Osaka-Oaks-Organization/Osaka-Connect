# Profile Service + VA API Integration

## 🎯 What Was Built

Complete **Profile Service** architecture with **Login.gov authentication** and **VA API integrations** for LedgerLens and VeteransConnect.

## 📁 Structure

```
platform/
├── services/
│   └── profile/                       # Profile Service (standalone)
│       ├── src/
│       │   ├── domain/                # Types, repository interface
│       │   ├── app/                   # ProfileService business logic
│       │   ├── infra/
│       │   │   ├── db/                # Postgres schema + repository
│       │   │   └── auth/              # Login.gov OIDC client
│       │   ├── api/                   # Fastify routes
│       │   └── server.ts              # Server entry point
│       ├── package.json
│       └── ARCHITECTURE.md            # Full architecture doc
│
├── packages/
│   └── va-api/                        # VA Lighthouse API clients
│       ├── src/
│       │   ├── oauth-client.ts        # OAuth 2.0 client
│       │   ├── apikey-client.ts       # API key client
│       │   ├── services/              # Service-specific wrappers
│       │   │   ├── benefits-claims.ts
│       │   │   ├── direct-deposit.ts
│       │   │   ├── letters.ts
│       │   │   ├── appeals.ts
│       │   │   ├── service-history.ts
│       │   │   └── forms.ts
│       │   └── types.ts               # Zod schemas + TypeScript types
│       ├── package.json
│       └── README.md                  # API credentials catalog
│
├── apps/
│   ├── ledgerlens/
│   │   └── src/
│   │       ├── infra/
│   │       │   └── profile-client.ts  # Profile Service API client
│   │       ├── domain/
│   │       │   └── ledger-entry.ts    # Domain model (refs person_id)
│   │       └── app/
│   │           └── ledger-service.ts  # Orchestrates Profile + VA APIs
│   │
│   └── veterans/
│       └── src/
│           ├── infra/
│           │   └── profile-client.ts  # Profile Service API client
│           ├── domain/
│           │   └── benefit-case.ts    # Domain model (refs person_id)
│           └── app/
│               └── veterans-service.ts # Orchestrates Profile + VA APIs
│
└── INTEGRATION-GUIDE.md               # Step-by-step setup guide
```

## 🗄️ Database Schema

### Four-Table Model

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| **person** | Canonical identity anchor | `person_id` (UUID), `status` |
| **identity_link** | Maps IdP identities to person | `idp`, `external_sub`, `assurance_level` |
| **profile** | Shared attributes | `display_name`, `locale`, `preferences` |
| **app_grant** | Per-app authorization | `app_id`, `roles[]`, `org_id` |

**Critical Rule:** Apps store only `person_id` as a foreign key. Never store email, phone, name, or veteran data.

## 🔐 Authentication Flow

```
User clicks "Login" 
  → GET /auth/login 
  → Redirects to Login.gov
  → User completes IAL2 verification
  → GET /auth/callback?code=...
  → Profile Service:
      - Exchanges code for tokens
      - Decodes IdP claims (sub, email, IAL, AAL)
      - Checks identity_link table for existing person
      - Creates person + profile if new, or retrieves existing
      - Returns { person_id, profile, identity }
  → App stores person_id in session
  → App can now call VA APIs with person_id
```

## 🏛️ VA API Integrations

### Sandbox Credentials Available

#### OAuth APIs (Client Credentials)
- **Benefits Claims**: `0oa1bwz3t9qvqPRex2p8`
- **Direct Deposit**: `0oa1cchupxufE0x2d2p8`
- **VA Letters**: `0oa1cchxu5anI3jiZ2p8`
- **Appeals Status**: `0oa1bwz8gishfdONX2p8`
- **Service History**: `0oa1bwzms14Qmc1DT2p8`
- **Appeals Issues**: `0oa1bwzelvhiZTsCc2p8`

#### API Key APIs
- **VA Forms**: `8VEIv3dlxBDtFSZK6jHjq5E9yVyomVYR`
- **Benefits Intake**: `1LEslCmZYLf1PZ6oTCDg7ImaT7HqvwBU`
- **Veteran Confirmation**: `gjm2BpjQMEjgQK4u5KrWWSTyNIilC5Xq`
- **VA Facilities**: `TaXgAWfL46ioivb4rQgYAOijfoG09Vxm`

### Usage Pattern

```typescript
import { BenefitsClaimsService } from '@platform/va-api';

const claimsService = new BenefitsClaimsService(
  process.env.VA_BENEFITS_CLAIMS_CLIENT_ID!,
  process.env.VA_BENEFITS_CLAIMS_CLIENT_SECRET!
);

// All VA API calls require person_id from Profile Service
const claims = await claimsService.getClaims({
  personId: 'uuid-from-profile-service',
  assuranceLevel: 'high' // or 'very_high'
});
```

## 🎭 Assurance Levels

| Level | Source | VA API Access |
|-------|--------|---------------|
| `low` | Social login (LINE, Firebase) | ❌ No |
| `medium` | Email-verified (Auth0, Okta) | ❌ No |
| `high` | **Login.gov IAL2** or ID.me | ✅ Read-only |
| `very_high` | Login.gov IAL2 + VA confirmation | ✅ Read + Write |

**Gate on assurance level before calling VA APIs.**

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# From platform root
pnpm install
```

### 2. Setup Profile Service Database

```bash
cd services/profile

# Create database
createdb profile

# Run migrations
pnpm db:migrate
```

### 3. Configure Environment

Create `.env.local` files (see `INTEGRATION-GUIDE.md` for full examples):

**Profile Service:**
```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/profile
LOGINGOV_ISSUER_URL=https://idp.int.identitysandbox.gov
LOGINGOV_CLIENT_ID=your-client-id
LOGINGOV_PRIVATE_KEY='{"kty":"RSA",...}'
```

**LedgerLens/VeteransConnect:**
```bash
PROFILE_SERVICE_URL=http://localhost:3100
VA_*_CLIENT_ID=...
VA_*_CLIENT_SECRET=...
```

### 4. Start Services

```bash
# Terminal 1: Profile Service
cd services/profile
pnpm dev  # → http://localhost:3100

# Terminal 2: LedgerLens
cd apps/ledgerlens
pnpm dev  # → http://localhost:3000

# Terminal 3: VeteransConnect
cd apps/veterans
pnpm dev  # → http://localhost:3001
```

### 5. Test Login Flow

1. Navigate to app: `http://localhost:3000`
2. Click "Login with Login.gov"
3. Redirects to `http://localhost:3100/auth/login`
4. Complete Login.gov sandbox flow
5. Returns with `person_id`
6. App can now call VA APIs

## 📊 Data Flow

```
┌──────────────┐
│  Login.gov   │ (IAL2 verified identity)
└──────┬───────┘
       │ OIDC code
       ▼
┌────────────────┐
│ Profile Service│
│  - Creates person_id
│  - Links identity
│  - Returns profile
└────────┬───────┘
         │ person_id
    ┌────┴────┬──────────┐
    ▼         ▼          ▼
LedgerLens Veterans   VA APIs
(refs     (refs     (keyed by
person_id)person_id) person_id)
```

**Apps never store:**
- Email, phone, name → Profile Service
- SSN, benefits data → VA APIs (fetch, never persist)

**Apps only store:**
- `person_id` (FK reference)
- Domain-specific data (ledger entries, case notes)

## 🔧 Key APIs

### Profile Service

```
GET    /auth/login                       # Start Login.gov flow
GET    /auth/callback                    # OAuth callback
GET    /v1/profile/:personId             # Get profile
PATCH  /v1/profile/:personId             # Update profile
GET    /v1/profile/:personId/access/:app # Check app access
POST   /v1/profile/grant                 # Grant app access
POST   /v1/profile/:personId/veteran-status # Confirm veteran
```

### LedgerLens Service

```typescript
// Sync VA claims to ledger
await ledgerService.syncVAClaims(personId);

// Get direct deposit info
await ledgerService.getDirectDepositInfo(personId);

// List available VA letters
await ledgerService.getAvailableLetters(personId);
```

### VeteransConnect Service

```typescript
// Sync appeals to case tracker
await veteransService.syncAppeals(personId);

// Get service history
await veteransService.getServiceHistory(personId);

// Confirm veteran status via VA API
await veteransService.confirmVeteranStatus(personId);
```

## 📚 Documentation

- **Architecture Deep Dive**: `services/profile/ARCHITECTURE.md`
- **Integration Guide**: `INTEGRATION-GUIDE.md`
- **VA API Catalog**: `packages/va-api/README.md`
- **Login.gov Docs**: https://developers.login.gov/oidc/
- **VA Lighthouse**: https://developer.va.gov/

## 🎯 What This Solves

1. **Single person across multiple IdPs**: One person can log in via Login.gov, LINE, Okta, etc. — all resolve to same `person_id`
2. **Assurance-based access control**: VA APIs require `high` or `very_high` assurance from Login.gov IAL2
3. **PII separation**: Apps never store PII — Profile Service owns it, apps reference `person_id`
4. **VA API abstraction**: Type-safe clients for 20+ VA APIs with OAuth + API key handling
5. **Veteran status confirmation**: VA API confirms veteran status, elevates assurance to `very_high`

## 🚦 Next Steps

1. ✅ **Built**: Profile Service + VA API clients + App integrations
2. ⏭️ **Test**: Use Login.gov sandbox + VA sandbox credentials
3. ⏭️ **Deploy**: Profile Service to K8s (port 3100)
4. ⏭️ **Production**: Swap sandbox credentials for production
5. ⏭️ **Monitor**: Add alerts for VA API rate limits and errors

## 🏗️ Architecture Principles

1. **Outside everything**: Profile Service sits outside all apps — no app owns identity
2. **person_id as boundary**: Apps reference `person_id`, never store PII
3. **Assurance-based gating**: Check assurance level before sensitive operations
4. **Explicit linking only**: Never auto-merge identities on email match
5. **Audit everything**: `identity_audit` table logs all identity changes

---

**Built for: Four-plane identity system with Login.gov + VA API integration**  
**Location**: `/Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform`
