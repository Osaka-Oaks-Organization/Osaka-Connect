# VeteransConnect Platform

Federal benefits platform for U.S. veterans with **IAL2 identity
assurance**, plus the Osaka Oaks LLC GovCon marketing surface.

```text
Login.gov/ID.me (IAL2) → Profile Service → VA API → Benefits Dashboard
Okta (workforce) → roles user|staff|admin → /staff · /admin
```

**Build reference** (stack decisions, IA, AI, a11y, pre-launch):

- [`docs/GOVCON_BUILD_REFERENCE.md`](docs/GOVCON_BUILD_REFERENCE.md)
- [`docs/PRE_LAUNCH_CHECKLIST.md`](docs/PRE_LAUNCH_CHECKLIST.md)

---

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Login.gov sandbox account
- ID.me sandbox account
- VA API sandbox access

### Development Setup

1. **Clone and install**

   ```bash
   cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans
   npm install
   ```

2. **Configure environment**

   ```bash
   cp .env.example .env.local
   # Edit .env.local with your credentials
   ```

3. **Start development server**

   **Option A: Local**

   ```bash
   npm run dev
   # Access at http://localhost:3003
   ```

   **Option B: Docker (with hot reload)**

   ```bash
   docker-compose -f docker-compose.dev.yml up
   # Access at http://localhost:3003
   ```

### Required Credentials

See `.env.example` for all required environment variables.

#### Login.gov Sandbox

1. Register at [Login.gov Partner Portal (sandbox)](https://portal.int.identitysandbox.gov/)
2. Create OIDC **private_key_jwt** config — redirect: `http://localhost:3003/api/auth/callback`
3. Failure to Proof URL: `http://localhost:3003/auth/failure-to-proof`
4. Upload `public.crt` (`npm run identity:keypair`); set `LOGIN_GOV_CLIENT_ID` + `LOGIN_GOV_PRIVATE_KEY`
5. Default ACR: `urn:acr.login.gov:verified-facial-match-required` (IAL2) — see `docs/LOGIN_GOV_INTEGRATION_2026.md`
6. Contractors need a `.gov`/`.mil` teammate to create the Team and invite you

#### ID.me Sandbox

1. Register at [ID.me Developer Portal](https://developer.id.me)
2. Create app with redirect: `http://localhost:3003/api/auth/id-me/callback`
3. Request verification scope
4. Save client credentials

#### VA API Sandbox

1. Register at [VA API Developer Portal](https://developer.va.gov)
2. Subscribe to:
   - Veteran Confirmation API (API key)
   - Benefits Claims API (OAuth)
   - Veteran Service History & Eligibility (OAuth)
3. Save API keys

---

## Architecture

See `ARCHITECTURE.md` for detailed system design.

### Key Principles

1. **IAL2 Required** - Only Login.gov IAL2 or ID.me verified accounts
2. **Profile Service** - Canonical identity lives in separate service
3. **VA API Isolation** - VA tokens never used for app authentication
4. **RLS Enforcement** - Postgres Row Level Security for data isolation

### Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Auth:** Login.gov, ID.me (OIDC)
- **Identity:** Standalone Profile Service
- **Database:** Postgres with RLS (future)
- **APIs:** VA API Platform
- **Deployment:** Docker → Cloudflare Workers (future)

---

## Project Structure

```text
├── app/                    # Next.js App Router
│   ├── api/auth/          # Login.gov, ID.me flows
│   ├── api/va/            # VA API proxies
│   ├── dashboard/         # Protected pages
│   ├── claims/
│   ├── benefits/
│   └── service-history/
├── src/
│   ├── app/               # Application layer
│   ├── domain/            # Domain models
│   ├── infra/             # Infrastructure adapters
│   └── ports/             # Port interfaces
├── ARCHITECTURE.md        # System design
├── DOCKER.md              # Docker guide
└── README.md              # This file
```

---

## Development

### Available Scripts

```bash
# Development
npm run dev              # Start dev server
npm run dev:docker       # Start in Docker with hot reload

# Building
npm run build            # Production build
npm run start            # Start production server

# Testing
npm run test             # Run tests
npm run lint             # Run ESLint
npm run type-check       # TypeScript check

# Docker
docker-compose -f docker-compose.dev.yml up      # Dev with hot reload
docker-compose up --build                        # Production build
docker-compose down                              # Stop containers
```

### Hot Reload in Docker

The development Docker setup mounts source files for live updates:

- Changes to `/app`, `/src`, `/api` immediately reflected
- No rebuild needed for code changes
- Restart only needed for `package.json` changes

---

## Authentication Flow

```text
┌──────┐                                    ┌──────────┐
│ User │                                    │ Login.gov│
└──┬───┘                                    └────┬─────┘
   │  1. Click "Sign in"                         │
   ├──────────────────────────────────────────►  │
   │                                              │
   │  2. Redirect to Login.gov (with PKCE)       │
   │  ◄────────────────────────────────────────  │
   │                                              │
   │  3. Complete IAL2 proofing                  │
   │  ────────────────────────────────────────►  │
   │                                              │
   │  4. Redirect back with auth code            │
   │  ◄────────────────────────────────────────  │
   │                                              │
┌──▼───────┐    5. Exchange code    ┌────────────────┐
│ BFF/API  ├─────────────────────────► Profile Service│
└──┬───────┘    6. Resolve identity  └────────────────┘
   │            (idp, sub) → person_id
   │
   │  7. Create session with person_id
   │
┌──▼──────┐
│ Session │ (person_id only)
└─────────┘
```

---

## IAL2 Enforcement

### Middleware Check

```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const session = await getSession(request);

  if (!session?.person_id) {
    return redirect('/login');
  }

  // Enforce IAL2 for protected routes
  if (session.assurance_level !== 'IAL2') {
    return redirect('/error/insufficient-assurance');
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/claims/:path*', '/benefits/:path*', '/service-history/:path*'],
};
```

### Profile Service Integration

```typescript
// src/infra/profile-client.ts
const profile = await profileClient.resolve({
  idp: 'login_gov',
  external_sub: token.sub,
});

// profile.assurance_level must be 'IAL2'
// profile.person_id used for all app data
```

---

## Database Schema

### Local Tables (VeteransConnect-specific)

```sql
-- Only domain data, keyed by person_id
CREATE TABLE benefit_cases (
  id UUID PRIMARY KEY,
  person_id UUID NOT NULL,  -- FK to Profile Service
  claim_id TEXT NOT NULL,
  status TEXT,
  filed_at TIMESTAMPTZ,
  UNIQUE(person_id, claim_id)
);

-- RLS policy
ALTER TABLE benefit_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY benefit_cases_isolation ON benefit_cases
  FOR ALL
  USING (person_id = current_setting('app.person_id')::UUID);
```

### Shared Identity (Profile Service)

Never stored locally:

- `person` table
- `identity_link` table
- `profile` table
- `app_grant` table

Apps call `/v1/profile` API instead.

---

## VA API Integration

### Veteran Confirmation (API Key)

```typescript
// app/api/va/confirmation/route.ts
const confirmationUrl = 'https://sandbox-api.va.gov/services/veteran_confirmation/v0/status';
const response = await fetch(confirmationUrl, {
  headers: {
    apiKey: process.env.VA_CONFIRMATION_API_KEY!,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    ssn: profile.ssn,
    firstName: profile.given_name,
    lastName: profile.family_name,
    birthDate: profile.date_of_birth,
  }),
});
```

### Benefits Claims (OAuth)

```typescript
// Requires user consent OAuth flow
// Token scoped to specific veteran
const claimsUrl = 'https://sandbox-api.va.gov/services/claims/v0/claims';
const claims = await fetch(claimsUrl, {
  headers: {
    Authorization: `Bearer ${vaAccessToken}`,
  },
});
```

**Critical:** VA OAuth token is NOT the app session token.

---

## Security

### 1. Never Store Credentials

❌ **Never:**

- Store passwords
- Store IdP tokens long-term
- Use email as primary key
- Auto-merge accounts on email

✅ **Always:**

- Use `(issuer, sub)` as user key
- Store `person_id` only
- Explicit account linking
- Short-lived session tokens

### 2. RLS Enforcement

```typescript
// Set context before every query
await db.query('SET LOCAL app.person_id = $1', [personId]);

// RLS policies enforce isolation at DB level
```

### 3. IAL2 Gating

```typescript
// Verify assurance level from Profile Service
if (profile.active_link.assurance_level !== 'IAL2') {
  throw new Error('IAL2 required for this action');
}
```

---

## Deployment

### Current: Local Docker

```bash
# Development
docker-compose -f docker-compose.dev.yml up

# Production test
docker-compose up --build
```

### Future: Production Stack

- **BFF/API:** Cloudflare Workers
- **Database:** Supabase (Postgres + RLS)
- **Static:** Cloudflare CDN
- **Profile Service:** Separate deploy (own DB)
- **Monitoring:** Sentry + Datadog

---

## Troubleshooting

### "Module not found" in Docker

```bash
# Rebuild without cache
docker-compose -f docker-compose.dev.yml build --no-cache
docker-compose -f docker-compose.dev.yml up
```

### IAL2 Proofing Failed

- Use Login.gov test accounts from dashboard
- ID.me requires document upload in sandbox
- Check `acr` claim in JWT contains IAL2

### Profile Service Connection Failed

- Verify `PROFILE_SERVICE_URL` is correct
- Check Profile Service is running
- Verify API key is set

### VA API 401 Unauthorized

- Check API key in `.env.local`
- Verify sandbox registration is active
- Check rate limits (VA API throttles requests)

---

## Contributing

### Code Style

- TypeScript strict mode
- ESLint + Prettier
- Hexagonal architecture (ports/adapters)
- Test coverage for domain logic

### Commit Messages

```text
feat: Add VA benefits claims integration
fix: Enforce IAL2 check in middleware
docs: Update authentication flow diagram
```

---

## References

### Architecture Documents

- `ARCHITECTURE.md` - System design
- `DOCKER.md` - Docker setup
- `STACK_SETUP.md` - Full-stack setup (Okta, Neon, Vercel, Prisma, RBAC)
- `GOVCON_LANDING_PAGE.md` - Government contracting site content strategy
- ADR-003 - IAM roles and federation
- ADR-004 - Profile Service design

### Government Contracting Guides

- `docs/GOVCON_SITE_ARCHITECTURE.md` - Complete GovCon website architecture and best practices
- `docs/GOVCON_BUILD_REFERENCE.md` - Consolidated build reference (stack, IA, AI, a11y, pre-launch)
- `docs/PRE_LAUNCH_CHECKLIST.md` - Pre-launch checklist for government contracting sites
- `GOVCON_IMPLEMENTATION_STATUS.md` - Current implementation status and action items
- `GOVCON_LANDING_PAGE.md` - Landing page content strategy
- `HEADER_LAYOUT_FIX.md` - Header layout fix documentation

### Technical Guides

- `docs/NAVIGATION_GUIDE.md` - Type-safe navigation with Next.js App Router
- `docs/AI_INFERENCE_PROVIDERS.md` - Hosted AI/LLM integration (OpenRouter, Groq)
- `docs/UI_UX_DESIGN_REFERENCE.md` - Complete web UI/UX terminology and best practices
- `THEME_AND_AI_GUIDE.md` - Theme toggle and AI agent quick reference

### Company Information

- `docs/COMPANY_INFORMATION.md` - Complete SAM.gov registration details and platform integration
- `src/lib/company.ts` - Centralized company configuration with type safety

**Key identifiers:**

- UEI: `MUGPMK51DFB4`
- CAGE: `11WZ2`
- SAM Status: Active Registration (exp. Apr 2, 2027)
- Socio-Economic: SDVOSB, VOB, SDVOSB JV

### Design System

- `docs/DESIGN_SYSTEM.md` - Complete design system (typography, colors, spacing, components)
- `docs/DESIGN_QUICK_START.md` - 30-minute quick start guide with copy-paste examples
- `DESIGN_SYSTEM_DELIVERED.md` - Implementation summary and next steps
- `src/components/Button.tsx` - Professional button component (5 variants, 3 sizes)
- `src/components/Card.tsx` - Card component family (4 variants, flexible layout)

### Full-Stack Architecture & Identity

- `docs/ENHANCED_ARCHITECTURE.md` - Complete system architecture (identity, authorization, profile, audit)
- `docs/IDENTITY_BROKER_SETUP.md` - **As-built** Okta / Login.gov / ID.me broker CLI, sandbox API, env checklist
- `docs/IDENTITY_BROKER_QUICKSTART.md` - **30-min practical guide** — CLI & API sandbox testing
- `docs/LOGIN_GOV_INTEGRATION_2026.md` - Login.gov OIDC / ACR / partner-portal reference (2026)
- `docs/LOGIN_GOV_QUICKSTART.md` - **30-min Login.gov setup** — Sandbox config, YAML testing, IAL2 verification
- `docs/SETUP_COMPLETE_GUIDE.md` - **⚡ Complete Setup Guide** — Login.gov + Okta final configuration (10 min)
- `docs/QUICKSTART_COMMANDS.md` - **Copy/Paste Commands** — One-line terminal setup for instant start
- `docs/FIX_LOGIN_GOV_REDIRECT_URI.md` - **Fix redirect_uri mismatch** — Partner Portal troubleshooting
- `docs/OKTA_DEVELOPER_SETUP.md` - **Okta CLI & Custom Domain** — login.osakaoaks.org, Gen3 branding, CORS
- `docs/OKTA_CLI_TOKEN_REFRESH.md` - **Token Expired Fix** — HTTP 401 troubleshooting, fresh token setup
- `docs/OKTA_QUICKSTART.md` - **20-min Okta setup** — CLI auth, OIDC app creation, DNS configuration
- `docs/CUSTOMER_PORTAL_SETUP.md` - **Customer Portal Guide** — 16 VA APIs, routing, database setup
- `docs/DOCKER_DEPLOYMENT.md` - **Docker Production Deployment** — Multi-stage build, compose, troubleshooting
- `docs/IDENTITY_IMPLEMENTATION.md` - Pluggable identity layer design notes (see broker setup for VC runtime)
- `docs/PLATFORM_STACK_LOCK.md` - Locked citizen vs workforce IdPs

**Identity Broker CLI:**

```bash
npm run okta:login                     # Refresh Okta CLI token (TTY + browser)
npm run identity:okta-setup            # Okta + login.osakaoaks.org checklist
npm run identity:status                # System overview
npm run identity:discover-all          # Probe all IdPs
npm run identity:simulate -- id_me     # Test claim normalization
npm run identity:keypair               # Generate RSA-2048 for Login.gov
npm run identity:logingov-yaml         # Generate test YAML for IdV
npm run identity:logingov-checklist    # Login.gov sandbox setup checklist
```

**Key Features:**

- Pluggable identity (Keycloak, Okta, Login.gov, ID.me, Azure AD)
- Normalized RBAC (Organizations → Teams → Roles → Permissions)
- Multi-tenancy with PostgreSQL Row-Level Security
- Comprehensive user profiles and preferences
- Enterprise-grade audit logging

### Education Portal (Skills Training)

- `docs/EDUCATION_INTEGRATION.md` - Technical skills training integration guide
- `prisma/migrations/002_education_schema.sql` - Education database schema

**Features:**

- Interactive coding tutorials (Java, HTML, SQL, etc.)
- Progress tracking and certificates
- Live code editor with sandbox execution
- Course catalog and lesson management
- W3Schools-style content structure

### Shipping Tracking (USPS/FedEx/UPS)

- `docs/SHIPPING_TRACKING_INTEGRATION.md` - Complete carrier integration guide
- `docs/QUICK_START_SHIPPING.md` - 30-minute setup guide
- `prisma/migrations/003_shipping_tracking.sql` - Tracking database schema

**Features:**

- Auto-detect carrier from tracking number
- Unified API for all carriers (USPS, FedEx, UPS)
- Token caching (avoid rate limits)
- Normalized event model
- Exception queue for staff console
- Track benefits documents and medical equipment

### Production Deployment

- `docker-compose.prod.yml` - Complete production stack with all services
- `PRODUCTION_DEPLOYMENT.md` - Step-by-step deployment guide
- `nginx.conf` - Production reverse proxy configuration
- `env.production.template` - Environment variables template

**Services included:**

- PostgreSQL 17 (Database)
- Keycloak 26 (Identity & Access Management)
- Valkey 8 (Redis fork - Caching)
- MinIO (S3-compatible storage)
- Meilisearch (Search engine)
- Nginx (Reverse proxy with SSL)

### External Documentation

- [Login.gov Developers](https://developers.login.gov)
- [ID.me Developer Portal](https://developer.id.me)
- [VA API Platform](https://developer.va.gov)
- [NIST SP 800-63-3](https://pages.nist.gov/800-63-3/) - IAL/AAL definitions

---

## License

Proprietary - Osaka Oaks Platform

---

## Support

For questions or issues:

1. Check `ARCHITECTURE.md` for design decisions
2. Review `.env.example` for required credentials
3. See `DOCKER.md` for container troubleshooting
4. Contact platform team

---

**Status:** Development  
**IAL Requirement:** IAL2 (Login.gov or ID.me verified)  
**Last Updated:** 2026-08-03
