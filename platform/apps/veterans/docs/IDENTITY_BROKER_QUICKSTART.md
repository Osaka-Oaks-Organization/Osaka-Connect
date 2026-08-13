# Identity Broker Quickstart — CLI & API Sandbox Testing

**30-minute practical guide** to test Okta, Login.gov, and ID.me using the as-built broker CLI and `/api/identity/broker`.

Architecture, env checklist, and gates: **[IDENTITY_BROKER_SETUP.md](./IDENTITY_BROKER_SETUP.md)**.  
Login.gov partner-portal deep dive: **[LOGIN_GOV_INTEGRATION_2026.md](./LOGIN_GOV_INTEGRATION_2026.md)**.

---

## Prerequisites

- App on port 3003 (`npm run docker:up` / `./docker-dev.sh start-bg`, or `npm run dev`)
- Node.js 20+ (this app uses npm + `package-lock.json`)
- Optional: `jq` for JSON formatting

---

## Step 1: Verify System Status (2 minutes)

Check that all identity infrastructure is configured:

```bash
cd /path/to/veterans
npm run identity:status
```

**Expected output:**

```
🔐 Osaka Oaks identity status (this repo)

  Plane          Path                         IdP
  ─────────────  ───────────────────────────  ─────────────────────────
  Workforce      /api/auth/okta               Okta OIDC (broker candidate)
  Citizen        /api/auth/login-gov|id-me    Direct OIDC (ATO exception OK)
  Normalize API  GET/POST /api/identity/broker
  Profile SoR    PROFILE_SERVICE_URL          person_id after resolve

  This week: Okta Dev + ID.me sandbox (self-serve).
  Login.gov: agency IAA required — keep Cloud Function / BFF path when sponsor lands.
```

---

## Step 2: Probe Discovery Documents (5 minutes)

### Test All Providers at Once

```bash
npm run identity:discover-all
```

**Expected output:**

```
🔍 Probing all sandbox discovery documents…

✗ okta       HTTP 401  issuer=—
    https://dev-XXXXXX.okta.com/oauth2/default/.well-known/openid-configuration
✓ login_gov  HTTP 200  issuer=https://idp.int.identitysandbox.gov/
    https://idp.int.identitysandbox.gov/.well-known/openid-configuration
✓ id_me      HTTP 200  issuer=https://api.idmelabs.com/oidc
    https://api.idmelabs.com/oidc/.well-known/openid-configuration
```

**Notes:**

- ✓ **Login.gov sandbox** — Public discovery doc, no auth required
- ✓ **ID.me sandbox** — Public discovery doc, no auth required
- ✗ **Okta** — Returns 401 because `OKTA_DOMAIN` is placeholder (`dev-XXXXXX`)

### Test Individual Providers

Get detailed OIDC metadata for a specific provider:

```bash
# ID.me sandbox
npm run identity:discover -- id_me

# Login.gov sandbox
npm run identity:discover -- login_gov

# Okta (requires valid OKTA_DOMAIN in .env.local)
npm run identity:discover -- okta
```

**Sample ID.me output:**

```
🔍 OIDC discovery — id_me
URL:    https://api.idmelabs.com/oidc/.well-known/openid-configuration
HTTP:   200 OK
issuer: https://api.idmelabs.com/oidc
auth:   https://api.idmelabs.com/oauth/authorize
token:  https://api.idmelabs.com/oauth/token
jwks:   https://api.idmelabs.com/oidc/.well-known/jwks
acr:    http://idmanagement.gov/ns/assurance/loa/1, http://idmanagement.gov/ns/assurance/loa/3…
```

---

## Step 3: Test Claim Normalization (5 minutes)

The broker normalizes conflicting claim structures from different IdPs into a unified schema.

### ID.me Veteran Claims

```bash
npm run identity:simulate -- id_me
```

**Output:**

```json
🔄 Normalized claim — id_me
{
  "sub": "idme_sub_98765",
  "email": "veteran.user@example.com",
  "provider": "id_me",
  "ial": "IAL2",
  "aal": "AAL1",
  "verifiedAt": "2026-08-04T19:59:46.317Z",
  "affiliations": [
    "veteran",
    "usmc_veteran"
  ],
  "rawClaims": {
    "sub": "idme_sub_98765",
    "email": "veteran.user@example.com",
    "verified": true,
    "military": true,
    "groups": [
      "veteran",
      "usmc_veteran"
    ]
  }
}
```

**Key transformations:**

- `military: true` → `affiliations: ['veteran']`
- `verified: true` → `ial: 'IAL2'`
- `groups[]` mapped to `affiliations[]`

### Login.gov IAL2 Claims

```bash
npm run identity:simulate -- login_gov
```

**Output:**

```json
🔄 Normalized claim — login_gov
{
  "sub": "uuid_login_gov_12345",
  "email": "veteran.user@example.gov",
  "provider": "login_gov",
  "ial": "IAL2",
  "aal": "AAL1",
  "verifiedAt": "2026-08-04T12:00:00Z",
  "affiliations": [
    "identity_verified"
  ],
  "rawClaims": {
    "sub": "uuid_login_gov_12345",
    "email": "veteran.user@example.gov",
    "acr": "http://idmanagement.gov/ns/assurance/ial/2",
    "verified_at": "2026-08-04T12:00:00Z"
  }
}
```

**Key transformations:**

- `acr: 'http://idmanagement.gov/ns/assurance/ial/2'` → `ial: 'IAL2'`
- `verified_at` preserved and added to `verifiedAt`
- IAL2 identity proofing → `affiliations: ['identity_verified']`

### Okta Workforce Claims

```bash
npm run identity:simulate -- okta
```

**Output:**

```json
🔄 Normalized claim — okta
{
  "sub": "okta_sub_55555",
  "email": "staff.user@osakaoaks.org",
  "provider": "okta",
  "ial": "IAL1",
  "aal": "AAL2",
  "verifiedAt": "2026-08-04T19:59:46.317Z",
  "affiliations": [
    "staff",
    "admin"
  ],
  "rawClaims": {
    "sub": "okta_sub_55555",
    "email": "staff.user@osakaoaks.org",
    "groups": [
      "vc-staff",
      "vc-admin"
    ],
    "amr": [
      "mfa"
    ]
  }
}
```

**Key transformations:**

- `groups: ['vc-staff', 'vc-admin']` → `affiliations: ['staff', 'admin']`
- `amr: ['mfa']` → `aal: 'AAL2'`

---

## Step 4: Generate Login.gov Keypair (2 minutes)

Login.gov requires `private_key_jwt` client authentication. Generate RSA-2048 keypair:

```bash
npm run identity:keypair
```

**Output:**

```
🔑 Login.gov / private_key_jwt RSA keypair

  openssl genrsa -out private.pem 2048
  openssl rsa -in private.pem -pubout -out public.pem

Upload public.pem to dashboard.int.identitysandbox.gov (agency sponsor required).
Keep private.pem only in LOGIN_GOV_PRIVATE_KEY / secret store — never NEXT_PUBLIC_*.
```

**Execute commands:**

```bash
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
```

**Security:**

- ✅ Store `private.pem` in `LOGIN_GOV_PRIVATE_KEY` env var (Base64 or PEM format)
- ✅ Upload `public.pem` to Login.gov partner dashboard
- ❌ **Never** commit private keys to Git
- ❌ **Never** use `NEXT_PUBLIC_*` for private keys

---

## Step 5: Test HTTP API Endpoints (10 minutes)

The broker exposes REST API endpoints for discovery and claim normalization.

### 5.1 Discovery Endpoint (GET)

Return discovery URL only (no live fetch):

```bash
curl -s 'http://localhost:3003/api/identity/broker?action=discover&provider=id_me' | jq
```

**Response:**

```json
{
  "provider": "id_me",
  "discoveryUrl": "https://api.idmelabs.com/oidc/.well-known/openid-configuration"
}
```

**Try other providers:**

```bash
curl -s 'http://localhost:3003/api/identity/broker?action=discover&provider=login_gov' | jq
curl -s 'http://localhost:3003/api/identity/broker?action=discover&provider=okta' | jq
```

### 5.2 Live Discovery Fetch (GET)

Fetch and return the actual OIDC discovery document:

```bash
curl -s 'http://localhost:3003/api/identity/broker?action=fetch&provider=login_gov' | jq
```

**Response:**

```json
{
  "provider": "login_gov",
  "httpStatus": 200,
  "document": {
    "issuer": "https://idp.int.identitysandbox.gov/",
    "authorization_endpoint": "https://idp.int.identitysandbox.gov/openid_connect/authorize",
    "token_endpoint": "https://idp.int.identitysandbox.gov/api/openid_connect/token",
    "jwks_uri": "https://idp.int.identitysandbox.gov/api/openid_connect/certs",
    "scopes_supported": [
      "openid",
      "email",
      "profile",
      "address",
      "phone",
      "social_security_number"
    ],
    "acr_values_supported": [
      "http://idmanagement.gov/ns/assurance/ial/1",
      "http://idmanagement.gov/ns/assurance/ial/2"
    ]
  }
}
```

**Extract specific fields:**

```bash
# Get issuer and token endpoint
curl -s 'http://localhost:3003/api/identity/broker?action=fetch&provider=id_me' \
  | jq '{issuer: .document.issuer, token: .document.token_endpoint}'
```

### 5.3 Normalize Claims (POST)

Send raw OIDC claims and receive normalized output:

**ID.me veteran claims:**

```bash
curl -s -X POST http://localhost:3003/api/identity/broker \
  -H 'content-type: application/json' \
  -d '{
    "provider": "id_me",
    "claims": {
      "sub": "test_veteran_123",
      "email": "veteran@example.com",
      "verified": true,
      "military": true,
      "groups": ["veteran", "usmc_veteran"]
    }
  }' | jq
```

**Response:**

```json
{
  "provider": "id_me",
  "normalized": {
    "sub": "test_veteran_123",
    "email": "veteran@example.com",
    "provider": "id_me",
    "ial": "IAL2",
    "aal": "AAL1",
    "verifiedAt": "2026-08-04T20:15:30.123Z",
    "affiliations": ["veteran", "usmc_veteran"],
    "rawClaims": { ... }
  }
}
```

**Login.gov IAL2 claims:**

```bash
curl -s -X POST http://localhost:3003/api/identity/broker \
  -H 'content-type: application/json' \
  -d '{
    "provider": "login_gov",
    "claims": {
      "sub": "uuid-login-gov-456",
      "email": "citizen@example.gov",
      "acr": "http://idmanagement.gov/ns/assurance/ial/2",
      "verified_at": "2026-08-01T10:00:00Z"
    }
  }' | jq '.normalized | {provider, ial, affiliations}'
```

**Response:**

```json
{
  "provider": "login_gov",
  "ial": "IAL2",
  "affiliations": ["identity_verified"]
}
```

---

## Step 6: Environment Configuration (5 minutes)

### 6.1 Okta Developer Setup

1. **Sign up:** https://developer.okta.com/signup (Integrator Free Plan)
2. **Create App Integration:**
   - Admin Console → Applications → Create App Integration
   - **Type:** OIDC - Web Application
   - **Name:** VeteransConnect Local Dev
   - **Sign-in redirect URI:** `http://localhost:3003/api/auth/okta/callback`
   - **Sign-out redirect URI:** `http://localhost:3003`
   - **Assignments:** Everyone (for dev)

3. **Add to `.env.local`:**

```bash
OKTA_DOMAIN=dev-XXXXXX.okta.com
OKTA_ORG_URL=https://dev-XXXXXX.okta.com
OKTA_ISSUER=https://dev-XXXXXX.okta.com/oauth2/default
OKTA_CLIENT_ID=0oa...
OKTA_CLIENT_SECRET=...
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
```

4. **Test:**

```bash
npm run identity:discover -- okta
# Should now show HTTP 200 OK
```

### 6.2 ID.me Sandbox Setup

1. **Register:** https://developers.id.me/register
2. **Create Application:**
   - Application name: VeteransConnect Local
   - Redirect URI: `http://localhost:3003/api/auth/callback`
   - Scopes: `openid`, `email`, `profile`, `military` (if agreement allows)

3. **Add to `.env.local`:**

```bash
ID_ME_CLIENT_ID=...
ID_ME_CLIENT_SECRET=...
ID_ME_REDIRECT_URI=http://localhost:3003/api/auth/callback
ID_ME_ISSUER=https://api.idmelabs.com/oidc
```

4. **Test:**

```bash
# Discovery already works (public endpoint)
npm run identity:discover -- id_me

# Test normalization with real client ID
curl -s 'http://localhost:3003/api/identity/broker?action=fetch&provider=id_me' | jq '.document.issuer'
```

### 6.3 Login.gov Sandbox (Agency Sponsor Required)

**Important:** Login.gov sandbox access requires:

- ✅ Agency sponsor with existing IAA
- ✅ `.gov` or `.mil` email (for self-service sandbox account)
- ✅ Contractors must request access through agency partner

**Setup (when sponsor is available):**

1. **Generate keypair:**

```bash
npm run identity:keypair
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
```

2. **Upload `public.pem`:**
   - Portal: https://dashboard.int.identitysandbox.gov
   - Agency sponsor creates app
   - Upload your public key

3. **Add to `.env.local`:**

```bash
LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect:profiles:sp:sso:...
LOGIN_GOV_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
...
-----END PRIVATE KEY-----"
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/callback
LOGIN_GOV_ISSUER=https://idp.int.identitysandbox.gov
```

4. **Test:**

```bash
# Discovery works without auth
npm run identity:discover -- login_gov

# Full integration requires agency sponsor
```

---

## Step 7: Broker Integration Architecture (5 minutes)

### Current State (Direct Integration)

```
VeteransConnect ──┬── /api/auth/login-gov ──> Login.gov (direct)
                  ├── /api/auth/id-me ──> ID.me (direct)
                  └── /api/auth/okta ──> Okta (workforce)
```

### Target State (Brokered)

```
VeteransConnect ──> /api/auth/okta ──> Okta Central Broker
                                          │
                                          ├── Login.gov (federated)
                                          ├── ID.me (federated)
                                          ├── PIV/CAC
                                          └── LINE / Google
                                                 │
                                          Authentik (audit SoR)
```

**Benefits:**

- **1 client secret** per IdP (not N apps × M IdPs)
- **Add IdP once** (Okta config, not every app)
- **Single audit stream** (Okta System Log → Authentik)
- **Unified session policy** (step-up, timeout)

**Exception:** VeteransConnect citizen plane may stay **direct** if ATO reviewer requires no broker intermediary.

---

## Troubleshooting

### CLI Returns "Unknown provider"

**Error:**

```
Unknown provider "okta_dev". Use: okta | login_gov | id_me | authentik
```

**Fix:** Use underscore-separated provider names:

```bash
npm run identity:discover -- login_gov  # ✓
npm run identity:discover -- login.gov  # ✗
```

### Okta Discovery Returns 401

**Cause:** `OKTA_DOMAIN` is placeholder (`dev-XXXXXX`) or not set

**Fix:**

1. Sign up at https://developer.okta.com/signup
2. Get your actual domain (e.g., `dev-12345678.okta.com`)
3. Update `.env.local`:

```bash
OKTA_DOMAIN=dev-12345678.okta.com
OKTA_ORG_URL=https://dev-12345678.okta.com
OKTA_ISSUER=https://dev-12345678.okta.com/oauth2/default
```

### Docker Container Not Responding

**Symptoms:**

```
curl: (7) Failed to connect to localhost port 3003
```

**Fix:**

```bash
# Check container status
docker ps | grep veterans

# Restart if needed
docker restart veterans-dev

# Or use local dev server
npm run dev
```

### Login.gov Sandbox Access Denied

**Cause:** Login.gov requires agency IAA and `.gov`/`.mil` email

**Fix:** This is expected behavior:

- ✅ Discovery endpoint works (public)
- ❌ Actual authentication requires agency sponsor
- 📋 Frame as contract deliverable, not product feature
- 🎯 Target: Pathfinder / ITVMO agency relationships

---

## Next Steps

### This Week (Self-Serve)

1. ✅ **Okta Dev account** — Create OIDC app, test workforce login
2. ✅ **ID.me sandbox** — Register app, test veteran verification scope
3. ✅ **CLI testing** — Verify all commands work (`discover-all`, `simulate`, `keypair`)
4. ✅ **API testing** — Test discovery and normalization endpoints

### Next 2-4 Weeks (Agency Dependent)

1. 📋 **Login.gov sponsor** — Pathfinder/ITVMO agency relationship
2. 📋 **IAA coordination** — Agency adds integration to existing IAA
3. 📋 **Sandbox access** — Upload public key to partner dashboard
4. 📋 **Production approval** — ATO review, dedicated `.gov`/`.mil`/`.com` domain

### Broker Implementation

1. **Okta hub config** — Add ID.me/Login.gov as external IdPs
2. **Routing rules** — Auto-select IdP based on `login_hint` or app
3. **Claim pipeline** — Normalize → Profile Service `/v1/resolve` → `person_id`
4. **Audit sink** — Okta System Log API → Authentik (out-of-band, not inline)

---

## Reference

**Documentation:**

- Full architecture: `docs/IDENTITY_BROKER_SETUP.md`
- Provider details: `docs/IDENTITY_IMPLEMENTATION.md`
- Claim normalization: `src/ports/identity.ts`

**Implementation:**

- Broker class: `src/infra/identity-broker.ts`
- CLI tool: `scripts/identity-cli.ts`
- API endpoint: `app/api/identity/broker/route.ts`
- Tests: `src/infra/identity-broker.test.ts`

**Commands:**

```bash
npm run identity:status        # System overview
npm run identity:discover-all  # Probe all providers
npm run identity:simulate --      # Test claim normalization
npm run identity:keypair       # Login.gov RSA guidance
npx tsx scripts/identity-cli.ts help       # Full command list
```

**API Endpoints:**

```bash
GET  /api/identity/broker?action=discover&provider=<provider>
GET  /api/identity/broker?action=fetch&provider=<provider>
POST /api/identity/broker  {provider, claims}
```

---

**Last Updated:** 2026-08-04  
**Status:** ✅ CLI operational, API operational, Okta/ID.me self-serve ready  
**Blockers:** Login.gov requires agency IAA (expected)
