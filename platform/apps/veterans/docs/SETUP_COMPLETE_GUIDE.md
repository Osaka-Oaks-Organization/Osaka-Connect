# 🚀 VeteranConnect Setup Completion Guide

**Status:** Final setup steps for Login.gov + Okta integration  
**Date:** August 5, 2026  
**Certificate Expires:** August 5, 2027 ✅

---

## ✅ What's Already Done

1. **RSA Keypair Generated** (from Okta JWK)
   - `private.pem` ✅ (1623 bytes)
   - `public.crt` ✅ (1367 bytes, expires 2027-08-05)
   - `okta-jwk.json` ✅

2. **Docker Configuration** ✅
   - `docker-compose.yml` configured with secret mounts
   - `Dockerfile` multi-stage build ready

3. **Documentation** ✅
   - Login.gov integration guide
   - Okta setup guide
   - Docker deployment guide

---

## 🔧 Step 1: Create/Update .env.local

**Location:** `/Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans/.env.local`

Run this command to create the file:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans

cat > .env.local << 'EOF'
# =============================================================================
# VeteransConnect Production-Like Configuration
# =============================================================================

NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3003
PORT=3003
HOSTNAME=0.0.0.0
ALLOW_DEV_AUTH=true

SESSION_SECRET=change-me-in-production-abc123
SESSION_DURATION_SECONDS=3600

# -----------------------------------------------------------------------------
# Profile Service
# -----------------------------------------------------------------------------
PROFILE_SERVICE_URL=http://localhost:8787
PROFILE_SERVICE_TOKEN=

# -----------------------------------------------------------------------------
# Database
# -----------------------------------------------------------------------------
DATABASE_URL=

# -----------------------------------------------------------------------------
# Login.gov Sandbox Configuration (NEW CERTIFICATE - expires 2027-08-05)
# -----------------------------------------------------------------------------
LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback
LOGIN_GOV_ISSUER=https://idp.int.identitysandbox.gov
LOGIN_GOV_ACR=urn:acr.login.gov:auth-only
LOGIN_GOV_AAL=urn:gov:gsa:ac:classes:sp:PasswordProtectedTransport:duo
LOGIN_GOV_SCOPES=openid email all_emails profile:name profile:verified_at

# Use file path for Docker (avoids multiline env var issues)
LOGIN_GOV_PRIVATE_KEY_PATH=/run/secrets/login_gov_private.pem

# OR use inline private key (for local development without Docker)
# LOGIN_GOV_PRIVATE_KEY="$(cat private.pem)"

# -----------------------------------------------------------------------------
# Okta Workforce Configuration
# -----------------------------------------------------------------------------
OKTA_DOMAIN=login.osakaoaks.org
OKTA_ORG_URL=https://login.osakaoaks.org
OKTA_CLIENT_ID=0oa161j3w34Vhe0Pw698
OKTA_CLIENT_SECRET=your_okta_client_secret_here
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_AUTHORIZE_BASE=https://login.osakaoaks.org/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
OKTA_POST_LOGOUT_REDIRECT_URI=http://localhost:3003
OKTA_SCOPES=openid profile email

# -----------------------------------------------------------------------------
# Public GovCon Identifiers
# -----------------------------------------------------------------------------
NEXT_PUBLIC_UEI=MUGPMK51DFB4
NEXT_PUBLIC_CAGE=11WZ2
NEXT_PUBLIC_SAM_STATUS=Active Registration
EOF

echo "✅ .env.local created!"
```

**Important:** Replace `your_okta_client_secret_here` with your actual Okta client secret if using Okta.

---

## 🌐 Step 2: Update Login.gov Partner Portal

**Portal URL:** https://portal.int.identitysandbox.gov/service_providers/7171

### A. Upload New Certificate

1. Click **Edit** button
2. Scroll to **Public certificates** section
3. Click **Add certificate** (or replace existing)
4. Paste this certificate:

```
-----BEGIN CERTIFICATE-----
MIIDxTCCAq2gAwIBAgIUIr6cQ9juE4bezh2K0ozkNTv9SuwwDQYJKoZIhvcNAQEL
BQAwcjELMAkGA1UEBhMCVVMxDjAMBgNVBAgMBVRleGFzMRMwEQYDVQQHDApSb3Vu
ZCBSb2NrMRcwFQYDVQQKDA5Pc2FrYSBPYWtzIExMQzElMCMGA1UEAwwcdmV0ZXJh
bmNvbm5lY3QtNDY2ZjUud2ViLmFwcDAeFw0yNjA4MDUyMDAwNDlaFw0yNzA4MDUy
MDAwNDlaMHIxCzAJBgNVBAYTAlVTMQ4wDAYDVQQIDAVUZXhhczETMBEGA1UEBwwK
Um91bmQgUm9jazEXMBUGA1UECgwOT3Nha2EgT2FrcyBMTEMxJTAjBgNVBAMMHHZl
dGVyYW5jb25uZWN0LTQ2NmY1LndlYi5hcHAwggEiMA0GCSqGSIb3DQEBAQUAA4IB
DwAwggEKAoIBAQDeyPhiRybcg+2hufO0mFJo4Hf7+VFgiBzYz9Qtk1XXzPurfWpV
nX4hnZSvpiQ1CwCpcI0No7unDeZSTUwJgD8PO6M7Wp5X3iq6XOBLETZ2PVunnQfX
g0r89XMd3r3snZB6+zcslKVY720soFzD5yAWyywBdv47/DxxkUnIbdDApUnVHrSk
Wz/ACv3dGTh5MBPI6S6voYqjKhHNOlGSbjxZiHGJqJIzk9NhRxJoEd0NPEwGcHek
R4EJlEyR7A9ruoVrKKKMymmkO0PuwbJOqyBrayJ2QxCCfxgMotcccPNuzCjDvVdy
+lsuH7widGUF86Lvi4UooSTco3mf2+OlMqblAgMBAAGjUzBRMB0GA1UdDgQWBBSr
4shwDGjOk03GosSToEaG+usD/jAfBgNVHSMEGDAWgBSr4shwDGjOk03GosSToEaG
+usD/jAPBgNVHRMBAf8EBTADAQH/MA0GCSqGSIb3DQEBCwUAA4IBAQB0jrbmOuto
C2NtZxTlXziuxJ02F1sOkAHRB0PyqyLDwA/H5IxIgamh4NdxQOB1jNMY3DIuWvxg
QWwQeVXijob1qp96EaapRfnE2dtkw4HheUglHe2rXmP830eBlkSPPeJy+wYf9l6Q
I03UNPVPh8AzXXXyYIe8V/g5pSC96nff2/ivPqnNh2lCDwakGlZsE35nSwBH88Vo
c+ZMRcy268dje2twxb523znJDnGy3dhZMS6GjE4a85ledAkHQ3HDlxNGrrnDBNJu
4sjn03twSSXqas8e2iMEbW5PlUgQyvuCmSdzdyK6gEeI8m6I6lRCdZG0ogwEz9iD
nE9LGd6u7+zc
-----END CERTIFICATE-----
```

5. **Verify details:**
   - Subject: `/C=US/ST=Texas/L=Round Rock/O=Osaka Oaks LLC/CN=veteranconnect-466f5.web.app`
   - Expires: **2027-08-05** ✅
   - Serial: `22be9c43d8ee1386deced18ad28ce4353bfd4aec`

6. Click **Save**

### B. Update Redirect URIs

In the same edit form, ensure these redirect URIs are present:

```
http://localhost:3003/api/auth/login-gov/callback
http://localhost:5173/auth/callback
http://localhost:8090/api/auth/callback
https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/logingov/callback
https://veteranconnect.vercel.app/api/auth/login-gov/callback
```

**Critical:** Make sure `http://localhost:3003/api/auth/login-gov/callback` is in the list!

### C. Update Attribute Bundle

Select these attributes:

- ✅ `email`
- ✅ `all_emails`
- ✅ `profile:name` (provides `given_name`, `family_name`)
- ✅ `profile:verified_at`
- ✅ `verified_at`

### D. Save Configuration

Click **Save** at the bottom of the form.

---

## 🧪 Step 3: Test OIDC Discovery

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans

# Test Login.gov discovery
npm run identity:discover login_gov

# Expected output:
# 🔍 OIDC discovery — login_gov
# URL:    https://idp.int.identitysandbox.gov/.well-known/openid-configuration
# HTTP:   200 OK ✅
# issuer: https://idp.int.identitysandbox.gov/
```

---

## 🐳 Step 4: Rebuild & Start Docker

```bash
# Stop existing container
docker compose -f docker-compose.yml down

# Rebuild with new configuration
docker compose -f docker-compose.yml up -d --build

# Watch logs
docker logs -f veterans-prod

# Wait for health check (30 seconds)
sleep 30

# Verify health
curl http://localhost:3003/api/health
```

**Expected health response:**

```json
{
  "ok": true,
  "timestamp": "2026-08-05T20:05:00.000Z",
  "app": "veterans",
  "version": "1.0.0",
  "uptime": 15.23
}
```

---

## ✅ Step 5: Test Authentication Flows

### A. Test Login.gov Redirect

```bash
# Test redirect (should return 307)
curl -I http://localhost:3003/api/auth/login-gov

# Should redirect to:
# Location: https://idp.int.identitysandbox.gov/openid_connect/authorize?...
```

**Or open in browser:**

```bash
open http://localhost:3003/api/auth/login-gov
```

**Expected flow:**

1. ✅ Redirect to `idp.int.identitysandbox.gov`
2. ✅ Login.gov sign-in page appears
3. ✅ Sign in with sandbox account
4. ✅ Consent screen (first time only)
5. ✅ Redirect to `http://localhost:3003/api/auth/login-gov/callback?code=...`
6. ✅ Token exchange completes
7. ✅ Session created
8. ✅ Redirect to `/dashboard`

### B. Test Okta Redirect (if configured)

```bash
curl -I http://localhost:3003/api/auth/okta
# Should redirect to: https://login.osakaoaks.org/oauth2/default/v1/authorize?...
```

### C. Test Dev Bypass (no IdP needed)

```bash
open "http://localhost:3003/api/auth/dev-login?plane=citizen&role=user"
```

---

## 🔍 Verification Checklist

Run these commands to verify your setup:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans

# 1. Check files exist
echo "=== File Check ==="
ls -lh private.pem public.crt .env.local
echo ""

# 2. Verify certificate details
echo "=== Certificate Details ==="
openssl x509 -in public.crt -noout -subject -dates
echo ""

# 3. Verify private key matches certificate
echo "=== Key Pair Verification ==="
diff <(openssl x509 -in public.crt -pubkey -noout) <(openssl pkey -in private.pem -pubout)
if [ $? -eq 0 ]; then
  echo "✅ Private key matches certificate!"
else
  echo "❌ Key mismatch!"
fi
echo ""

# 4. Check Docker container status
echo "=== Docker Status ==="
docker compose -f docker-compose.yml ps
echo ""

# 5. Test health endpoint
echo "=== Health Check ==="
curl -s http://localhost:3003/api/health | jq .
echo ""

# 6. Test Login.gov redirect
echo "=== Login.gov Redirect Test ==="
curl -I http://localhost:3003/api/auth/login-gov 2>&1 | grep -E "(HTTP|Location)"
echo ""

# 7. Check environment variables in container
echo "=== Container Env Check ==="
docker exec veterans-prod sh -c 'echo LOGIN_GOV_CLIENT_ID: $LOGIN_GOV_CLIENT_ID'
docker exec veterans-prod sh -c 'echo LOGIN_GOV_PRIVATE_KEY_PATH: $LOGIN_GOV_PRIVATE_KEY_PATH'
docker exec veterans-prod sh -c 'ls -lh /run/secrets/login_gov_private.pem 2>&1'
```

---

## 🚨 Troubleshooting

### Error: "redirect_uri does not match"

**Cause:** Partner Portal missing `http://localhost:3003/api/auth/login-gov/callback`

**Fix:**

1. Go to Partner Portal
2. Edit → Redirect URIs
3. Add `http://localhost:3003/api/auth/login-gov/callback`
4. Save

### Error: "Client assertion signature verification failed"

**Cause:** Private key doesn't match uploaded certificate

**Fix:**

1. Verify key pair match: `diff <(openssl x509 -in public.crt -pubkey -noout) <(openssl pkey -in private.pem -pubout)`
2. Re-upload `public.crt` to Partner Portal
3. Restart Docker: `docker compose -f docker-compose.yml restart`

### Error: "LOGIN_GOV_CLIENT_ID is unset"

**Cause:** `.env.local` not loaded or missing

**Fix:**

1. Verify `.env.local` exists: `cat .env.local | grep LOGIN_GOV_CLIENT_ID`
2. Restart Docker to reload env: `docker compose -f docker-compose.yml restart`

### Error: "Invalid scope"

**Cause:** Requested scope not in Partner Portal attribute bundle

**Fix:**

1. Partner Portal → Edit → Attribute bundle
2. Ensure these are selected: `email`, `all_emails`, `profile:name`, `profile:verified_at`
3. Save

### Error: "Profile Service connection failed"

**Cause:** Profile Service not running

**Fix:**

```bash
# Check if running
curl http://localhost:8787/health

# If not running, start it (see your Profile Service docs)
# Or use dev bypass:
open "http://localhost:3003/api/auth/dev-login?plane=citizen&role=user"
```

---

## 📋 Configuration Summary

| Component        | Status         | Value                                                                             |
| ---------------- | -------------- | --------------------------------------------------------------------------------- |
| **Certificate**  | ✅ Valid       | Expires 2027-08-05                                                                |
| **Private Key**  | ✅ Generated   | `private.pem` (1623 bytes)                                                        |
| **Client ID**    | ✅ Set         | `urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox` |
| **Redirect URI** | ⚠️ Need to add | `http://localhost:3003/api/auth/login-gov/callback`                               |
| **Scopes**       | ✅ Configured  | `openid email all_emails profile:name profile:verified_at`                        |
| **ACR**          | ✅ Set         | `urn:acr.login.gov:auth-only` (Authentication only)                               |
| **Docker**       | ✅ Ready       | Port 3003, secret mount configured                                                |

---

## 🎯 Next Steps After Setup

1. **Test End-to-End:**

   ```bash
   open http://localhost:3003
   # Click "Sign In" → Choose Login.gov
   ```

2. **Create Sandbox Test Account:**
   - Visit https://idp.int.identitysandbox.gov/
   - Click "Create an account"
   - Use real email (sandbox is isolated from production)
   - Complete 2FA setup

3. **Upgrade to IAL2 (Optional):**
   - Change ACR to `urn:acr.login.gov:verified-facial-match-required`
   - Partner Portal: Change Level of Service to "Identity Verification"
   - Test with sandbox SSN: `666-66-1234`

4. **Production Deployment:**
   - Update redirect URIs with production domains
   - Generate new certificate for production
   - Upload to Production Partner Portal
   - Update environment variables in deployment platform

---

## 📚 Documentation References

- **Partner Portal:** https://portal.int.identitysandbox.gov/service_providers/7171
- **Login.gov Integration Guide:** `docs/LOGIN_GOV_INTEGRATION_2026.md`
- **Okta Setup Guide:** `docs/OKTA_DEVELOPER_SETUP.md`
- **Docker Deployment:** `docs/DOCKER_DEPLOYMENT.md`
- **Identity Broker:** `docs/IDENTITY_BROKER_SETUP.md`
- **Redirect URI Fix:** `docs/FIX_LOGIN_GOV_REDIRECT_URI.md`

---

## ✅ Final Status

**Ready to complete:**

1. ✅ Certificates generated
2. ⚠️ Need to create `.env.local` (Step 1)
3. ⚠️ Need to upload certificate to Partner Portal (Step 2A)
4. ⚠️ Need to add redirect URI to Partner Portal (Step 2B)
5. ⚠️ Need to update attribute bundle (Step 2C)
6. ⚠️ Need to rebuild Docker (Step 4)
7. ⚠️ Need to test authentication (Step 5)

**Time to complete:** ~10 minutes  
**Difficulty:** Easy (copy/paste configuration)

🚀 **Let's finish this setup!**
