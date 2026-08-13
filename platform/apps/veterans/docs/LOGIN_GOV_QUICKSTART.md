# Login.gov Integration Quickstart — 30 Minutes

**Practical guide to set up Login.gov OIDC integration with VeteransConnect using CLI tools and sandbox testing.**

---

## Prerequisites

- Docker container running on port 3003 (or `pnpm dev`)
- Terminal access
- Agency partner with .gov/.mil email OR contractor added to agency Team

**Time:** 30 minutes for sandbox setup and testing

---

## Step 1: Verify Identity Broker Status (2 min)

Check that Login.gov integration is configured:

```bash
cd /path/to/veterans
pnpm identity:status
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

## Step 2: Test Login.gov Discovery Document (2 min)

Verify connectivity to Login.gov sandbox:

```bash
pnpm identity:discover login_gov
```

**Expected output:**

```
🔍 OIDC discovery — login_gov
URL:    https://idp.int.identitysandbox.gov/.well-known/openid-configuration
HTTP:   200 OK
issuer: https://idp.int.identitysandbox.gov/
auth:   https://idp.int.identitysandbox.gov/openid_connect/authorize
token:  https://idp.int.identitysandbox.gov/api/openid_connect/token
jwks:   https://idp.int.identitysandbox.gov/api/openid_connect/certs
acr:    urn:acr.login.gov:auth-only, http://idmanagement.gov/ns/assurance/ial/2…
```

✅ **Success:** Login.gov sandbox is accessible  
❌ **Failure:** Check VPN or network connectivity

---

## Step 3: Generate RSA-2048 Keypair (3 min)

Login.gov requires `private_key_jwt` client authentication with RSA-2048 keys.

```bash
pnpm identity:keypair
```

**Output shows OpenSSL commands:**

```
🔑 Login.gov / private_key_jwt RSA keypair & X.509 Certificate Generator

  openssl req -nodes -x509 -days 365 -newkey rsa:2048 -keyout private.pem -out public.crt

Upload public.crt to portal.int.identitysandbox.gov (Partner Portal).
Keep private.pem in LOGIN_GOV_PRIVATE_KEY secret store — never in client bundles.
```

**Execute the command:**

```bash
openssl req -nodes -x509 -days 365 -newkey rsa:2048 -keyout private.pem -out public.crt
```

**Fill in certificate details** (or press Enter for defaults):

```
Country Name: US
State: Texas
Locality: Austin
Organization Name: Osaka Oaks LLC
Common Name: VeteransConnect Sandbox
Email: tech@osakaoaks.org
```

**Verify files created:**

```bash
ls -lh private.pem public.crt
# Should show two files created
```

**Security checklist:**

- ✅ `private.pem` created (keep secret)
- ✅ `public.crt` created (upload to Portal)
- ❌ Do NOT commit `private.pem` to Git
- ❌ Do NOT use `NEXT_PUBLIC_*` env vars for private key

---

## Step 4: Create Sandbox Account & Configuration (8 min)

### 4.1 Access Partner Portal

**Agency Partner (.gov / .mil email):**

```bash
open https://portal.int.identitysandbox.gov/
```

**Government Contractor:**

- Ask agency partner to create sandbox account
- Agency creates Team → Manage Users → Add your email

**Create Login.gov sandbox account:**

1. Click "Sign in with Login.gov"
2. Click "Create an account" (separate from production account)
3. Complete MFA setup (email + authenticator app)

**Notes:**

- Sandbox account is separate from production Login.gov
- Spam domains blocked: aol.com, bellsouth.net, outlook.com, yahoo.com
- Limitation does not apply to production

### 4.2 Create Team (Agency Partner Only)

1. Navigate to **Teams** in top navigation
2. Click "Create your first team"
3. Enter team name: `Osaka Oaks LLC`
4. Click "Continue"

### 4.3 Add Contractors to Team

1. Teams → Your team → **Manage users**
2. Enter contractor email address
3. Click "Add user"
4. Contractor receives invite email

### 4.4 Create Application Configuration

1. Navigate to **Configurations** tab
2. Click "Create a new configuration"

**Configuration form:**

| Field                    | Value                                                     |
| ------------------------ | --------------------------------------------------------- |
| **Dashboard**            | Sandbox (test environment)                                |
| **Configuration name**   | `VeteransConnect Sandbox`                                 |
| **Friendly name**        | `VeteransConnect` (user-facing name)                      |
| **Protocol**             | OpenID Connect Private Key JWT                            |
| **Service Level (IAL)**  | `urn:acr.login.gov:verified-facial-match-required` (IAL2) |
| **Default AAL**          | `http://idmanagement.gov/ns/assurance/aal/2` (AAL2)       |
| **Issuer**               | `urn:gov:gsa:openidconnect:sp:veterans-connect`           |
| **Redirect URIs**        | `http://localhost:3003/api/auth/login-gov/callback`       |
| **Failure to Proof URL** | `http://localhost:3003/auth/failure-to-proof`             |

**Upload `public.crt`:**

- Click "Choose file" under Public Certificate
- Select `public.crt` generated in Step 3
- Click "Upload"

**OIDC Scopes:**

```
openid email profile:name profile:birthdate address phone social_security_number profile:verified_at
```

3. Click "Create configuration"
4. Save the **Client ID** (issuer) for next step

---

## Step 5: Configure Environment Variables (3 min)

Add to `.env.local`:

```bash
# Login.gov Sandbox Configuration
LOGIN_GOV_ISSUER=https://idp.int.identitysandbox.gov
LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect:sp:veterans-connect
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback

# Private Key (DO NOT use NEXT_PUBLIC_*)
# Option 1: Inline (escape newlines)
LOGIN_GOV_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...
-----END PRIVATE KEY-----"

# Option 2: File path (local dev only)
LOGIN_GOV_PRIVATE_KEY_PATH=./private.pem

# Service Levels (defaults)
LOGIN_GOV_ACR_VALUES=urn:acr.login.gov:verified-facial-match-required
LOGIN_GOV_AAL_VALUES=http://idmanagement.gov/ns/assurance/aal/2

# Optional
LOGIN_GOV_FAILURE_TO_PROOF_URL=http://localhost:3003/auth/failure-to-proof
```

**Get private key as Base64** (if using inline format):

```bash
cat private.pem | base64 | tr -d '\n'
# Copy output to LOGIN_GOV_PRIVATE_KEY (wrapped in quotes)
```

**Restart development server:**

```bash
docker restart veterans-dev
# Or if using pnpm dev:
# Press Ctrl+C and run: pnpm dev
```

---

## Step 6: Verify Configuration Checklist (2 min)

Run the built-in checklist:

```bash
pnpm identity:logingov-checklist
```

**Output:**

```
📋 Login.gov Partner Portal checklist (VeteransConnect)

  Portal:     https://portal.int.identitysandbox.gov/
  Discovery:  https://idp.int.identitysandbox.gov/.well-known/openid-configuration
  Guide:      docs/LOGIN_GOV_INTEGRATION_2026.md

  [✓] Team created (.gov/.mil) + contractors added
  [✓] Configuration: OIDC private_key_jwt
  [✓] Redirect URI:  http://localhost:3003/api/auth/callback
  [✓] Failure URL:   http://localhost:3003/auth/failure-to-proof
  [✓] public.crt uploaded (npm run identity:keypair)
  [✓] LOGIN_GOV_CLIENT_ID + LOGIN_GOV_PRIVATE_KEY in .env.local
  [✓] ACR facial-match-required + AAL aal2 (defaults in code)
  [✓] npm run identity:discover -- login_gov → HTTP 200
  [ ] GET /api/auth/login-gov → 302 to idp.int.identitysandbox.gov

  Prod blocker: signed IAA listing this integration + ATO HTTPS domain.
```

Check off each item before proceeding.

---

## Step 7: Test Authentication Flow (5 min)

### 7.1 Test Authorization Endpoint

```bash
curl -I http://localhost:3003/api/auth/login-gov
```

**Expected:**

```
HTTP/1.1 302 Found
Location: https://idp.int.identitysandbox.gov/openid_connect/authorize?client_id=urn:gov:gsa:openidconnect:sp:veterans-connect&response_type=code&scope=openid...
```

✅ **Success:** Redirects to Login.gov authorize endpoint  
❌ **Failure:** Check `LOGIN_GOV_CLIENT_ID` and `LOGIN_GOV_ISSUER`

### 7.2 Test Full Flow in Browser

```bash
open http://localhost:3003/api/auth/login-gov
```

**Expected flow:**

1. Redirect to Login.gov sign-in page
2. Create sandbox account (if first time)
3. Complete MFA (email + authenticator)
4. Consent to share attributes
5. Redirect back to `/api/auth/login-gov/callback`
6. Display user attributes

---

## Step 8: Test Identity Verification (IAL2) (10 min)

### 8.1 Generate Test YAML File

```bash
pnpm tsx scripts/identity-cli.ts logingov-yaml pass > test-id-pass.yml
```

**Verify YAML created:**

```bash
cat test-id-pass.yml
```

**Output:**

```yaml
document:
  first_name: Susan
  last_name: Smith
  middle_name: Q
  address1: 1 Microsoft Way
  city: Bayside
  state: NY
  zipcode: '11364'
  dob: '1938-10-06'
  phone: +1 314-555-1212
  state_id_number: '123456789'
  state_id_type: drivers_license
  state_id_jurisdiction: 'NY'
doc_auth_result: Passed
portrait_match_results:
  FaceMatchResult: Pass
  FaceErrorMessage: 'Successful. Liveness: Live'
```

### 8.2 Upload Test YAML to Login.gov

**Start identity verification:**

```bash
open http://localhost:3003/api/auth/login-gov
# Select "Verify your identity" option
```

**Identity proofing flow:**

1. **Choose verification method:**
   - Online (facial match)
   - In-person at USPS

2. **Upload state ID:**
   - **Front of ID:** Upload `test-id-pass.yml`
   - **Back of ID:** Upload `test-id-pass.yml` (same file)
   - **Selfie:** Upload `test-id-pass.yml` OR use real face

**Note:** For facial match testing, selfie requires real face. For quick testing, choose "In-person" which auto-verifies in sandbox after phone step.

3. **Enter SSN:**
   - Use: `900-12-3456` (sandbox accepts 900/666 prefix)
   - Avoid: Real SSN or invalid prefixes

4. **Enter phone number:**
   - Use: `+1 314-555-1212` (any normal number)
   - Test failures: `+1 703-555-5555` (unverified)

5. **Enter address:**
   - Use mock data from YAML or any fake address
   - Avoid: Real personal information

6. **Complete verification:**
   - Sandbox auto-verifies immediately
   - Receive confirmation email

### 8.3 Test Error Scenarios

**Generate failure YAML:**

```bash
pnpm tsx scripts/identity-cli.ts logingov-yaml fail > test-id-fail.yml
```

**Test vendor timeout:**

```bash
pnpm tsx scripts/identity-cli.ts logingov-yaml mva > test-id-mva-timeout.yml
```

**Test specific failures:**

| Test Case          | Value             | Result                   |
| ------------------ | ----------------- | ------------------------ |
| SSN (fail)         | `123-45-6789`     | Invalid prefix           |
| SSN (timeout)      | `000-00-0000`     | Vendor outage            |
| Phone (unverified) | `+1 703-555-5555` | Not associated with user |
| Phone (timeout)    | `+1 703-555-5888` | Verification timeout     |
| Zipcode (fail)     | `00000`           | Invalid zipcode          |

---

## Step 9: Test Claim Normalization (3 min)

Test the identity broker's claim normalization:

```bash
pnpm identity:simulate login_gov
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
- `verified_at` preserved as ISO timestamp
- Added `affiliations: ['identity_verified']`

**Test via HTTP API:**

```bash
curl -s -X POST http://localhost:3003/api/identity/broker \
  -H 'content-type: application/json' \
  -d '{
    "provider": "login_gov",
    "claims": {
      "sub": "test-uuid-123",
      "email": "veteran@example.gov",
      "acr": "http://idmanagement.gov/ns/assurance/ial/2",
      "verified_at": "2026-08-04T12:00:00Z"
    }
  }' | jq
```

---

## Step 10: Troubleshooting & Next Steps (2 min)

### Common Issues

**"Cannot create sandbox account"**

- **Cause:** Spam email domain (aol.com, outlook.com, yahoo.com)
- **Fix:** Use agency .gov/.mil or Gmail

**"Team creation disabled"**

- **Cause:** Only .gov/.mil users can create Teams
- **Fix:** Ask agency partner to create Team and add you

**"redirect_uri_mismatch"**

- **Cause:** Redirect URI doesn't match Portal configuration
- **Fix:** Verify exact match (including trailing slashes, http/https, port)

**"invalid_client" on token endpoint**

- **Cause:** Private key mismatch or wrong format
- **Fix:** Verify `public.crt` uploaded matches `private.pem`

**"SSN verification failed"**

- **Cause:** Real SSN or invalid prefix in sandbox
- **Fix:** Use `900-12-3456` or `666-12-3456`

### Next Steps

**For Sandbox Testing:**

- ✅ Test authentication-only flow (`auth-only` ACR)
- ✅ Test IAL2 identity verification
- ✅ Test error scenarios with mock YAML
- ✅ Verify claim normalization
- ✅ Test user attribute retrieval

**For Production:**

- 📋 Identify agency sponsor with existing IAA
- 📋 Ensure integration listed in signed IAA (Forms 7600A/7600B)
- 📋 Create separate production configuration
- 📋 Point to ATO-approved environment (.gov/.mil/.com)
- 📋 Upload agency logo to production config
- 📋 Submit deployment request via Partner Support (2 weeks notice)

---

## Quick Command Reference

```bash
# Status & Discovery
pnpm identity:status
pnpm identity:discover login_gov
pnpm identity:discover-all

# Keypair Generation
pnpm identity:keypair
openssl req -nodes -x509 -days 365 -newkey rsa:2048 -keyout private.pem -out public.crt

# Test YAML Generation
pnpm tsx scripts/identity-cli.ts logingov-yaml pass > test-id-pass.yml
pnpm tsx scripts/identity-cli.ts logingov-yaml fail > test-id-fail.yml
pnpm tsx scripts/identity-cli.ts logingov-yaml mva > test-id-mva.yml

# Claim Normalization Testing
pnpm identity:simulate login_gov

# Configuration Checklist
pnpm identity:logingov-checklist

# Browser Testing
open http://localhost:3003/api/auth/login-gov
```

---

## Key Resources

| Resource                     | URL                                                                  |
| ---------------------------- | -------------------------------------------------------------------- |
| **Partner Portal (Sandbox)** | https://portal.int.identitysandbox.gov/                              |
| **Discovery Document**       | https://idp.int.identitysandbox.gov/.well-known/openid-configuration |
| **Developer Guide**          | https://developers.login.gov/                                        |
| **Testing Guide**            | https://developers.login.gov/testing/                                |
| **VeteransConnect Docs**     | `docs/LOGIN_GOV_INTEGRATION_2026.md`                                 |
| **Identity Broker Guide**    | `docs/IDENTITY_BROKER_SETUP.md`                                      |
| **Quickstart (this doc)**    | `docs/LOGIN_GOV_QUICKSTART.md`                                       |

---

## Summary Checklist

- [✓] Identity broker status verified
- [✓] Login.gov discovery document accessible
- [✓] RSA-2048 keypair generated
- [✓] Sandbox account created
- [✓] Team created (agency) or added to Team (contractor)
- [✓] Application configuration created in Portal
- [✓] Public certificate uploaded
- [✓] Environment variables configured
- [✓] Authentication flow tested
- [✓] IAL2 identity verification tested with mock YAML
- [✓] Claim normalization verified
- [ ] Agency sponsor identified for production IAA

**Time to complete:** ~30 minutes for sandbox setup and testing

---

**Last Updated:** 2026-08-04  
**Status:** ✅ Sandbox operational, CLI tools ready, IAL2 testing supported  
**Production Blocker:** Signed IAA with agency sponsor (expected, 6+ weeks)
