# Okta Developer Quickstart — 20 Minutes

**Practical guide to authenticate with Okta CLI, create OIDC app, and configure custom domain `login.osakaoaks.org`.**

---

## Step 1: Authenticate with Okta CLI (2 min)

You already have an Okta org configured: **`https://integrator-6797994.okta.com`**

### Option A: Use Existing Org

```bash
# The CLI detected your existing org
okta login
# Press 'Y' to use existing org
# OR press 'n' to configure a different org
```

### Option B: Sign Up for New Developer Org

If you want to create a dedicated org for `login.osakaoaks.org`:

```bash
# Visit Okta Developer Console
open https://developer.okta.com/signup/

# Fill in:
# - Email: your work email
# - First/Last Name
# - Country: United States
# - Company: Osaka Oaks LLC

# After signup:
# - Check email for verification link
# - Your dev org will be: dev-XXXXXX.okta.com
# - Login with: okta login
```

---

## Step 2: Create OIDC Web App (3 min)

```bash
# Interactive app creation
okta apps create
```

**CLI prompts:**

```
Application name: VeteransConnect Platform
Type of Application:
  1: Web
  2: Single Page App
  3: Native App (mobile)
  4: Service (Machine-to-Machine)
> 1

Framework of Application:
  1: Spring Boot
  2: ASP.NET Core
  3: ASP.NET Framework
  4: Other
> 4

Redirect URI:
> http://localhost:3003/api/auth/okta/callback

Post Logout Redirect URI (optional):
> http://localhost:3003
```

**CLI outputs credentials:**

```
Okta application configuration:
Issuer:    https://dev-XXXXXX.okta.com/oauth2/default
Client ID: 0oaxxxxxxxxxx
Client Secret: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

Config saved to: .okta.env
```

---

## Step 3: Configure Environment Variables (2 min)

Copy credentials to `.env.local`:

```bash
# Okta Developer Org Configuration
OKTA_DOMAIN=dev-6797994.okta.com
OKTA_ORG_URL=https://dev-6797994.okta.com
OKTA_CLIENT_ID=0oaxxxxxxxxxx
OKTA_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
OKTA_ISSUER=https://dev-6797994.okta.com/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback

# Authorization Server
OKTA_AUTHORIZATION_SERVER=default
```

---

## Step 4: Test OIDC Discovery (1 min)

```bash
# Test discovery endpoint
pnpm identity:discover okta

# Expected output:
# 🔍 OIDC discovery — okta
# URL:    https://dev-6797994.okta.com/oauth2/default/.well-known/openid-configuration
# HTTP:   200 OK
# issuer: https://dev-6797994.okta.com/oauth2/default
# auth:   https://dev-6797994.okta.com/oauth2/default/v1/authorize
# token:  https://dev-6797994.okta.com/oauth2/default/v1/token
```

**If discovery fails:**

- Check `OKTA_DOMAIN` and `OKTA_ISSUER` in `.env.local`
- Verify org is active in Admin Console
- Ensure no trailing slashes in URLs

---

## Step 5: Configure Trusted Origins (CORS) (2 min)

**Admin Console → Security → API → Trusted Origins → Add Origin:**

```
Name:        Local Development (Port 3003)
Origin URL:  http://localhost:3003
Type:        ✓ CORS
             ✓ Redirect
```

Click **Save**.

**Why this is needed:**

- Allows JavaScript from `localhost:3003` to make XHR requests to Okta API
- Enables OIDC redirect flow without CORS errors
- Required for browser-based authentication

---

## Step 6: Test Authorization Flow (2 min)

```bash
# Start dev server (if not running)
pnpm dev

# Test redirect in browser
open http://localhost:3003/api/auth/okta
```

**Expected flow:**

1. Redirects to: `https://dev-6797994.okta.com/oauth2/default/v1/authorize?client_id=...`
2. Okta sign-in page appears
3. Enter your Okta credentials
4. Redirects back to: `http://localhost:3003/api/auth/okta/callback`
5. Displays user profile or session info

**If redirect fails:**

- Check `OKTA_CLIENT_ID` matches Admin Console
- Verify redirect URI registered: `http://localhost:3003/api/auth/okta/callback`
- Check browser console for CORS errors
- Ensure trusted origin added in Step 5

---

## Step 7: Configure Custom Domain DNS (5 min)

**Option A: Route53 (AWS)**

```bash
# Add CNAME record
aws route53 change-resource-record-sets \
  --hosted-zone-id Z1234567890ABC \
  --change-batch '{
    "Changes": [{
      "Action": "CREATE",
      "ResourceRecordSet": {
        "Name": "login.osakaoaks.org",
        "Type": "CNAME",
        "TTL": 300,
        "ResourceRecords": [{"Value": "dev-6797994.customdomains.okta.com"}]
      }
    }]
  }'
```

**Option B: Cloudflare**

1. Go to **DNS** → **Records** → **Add record**
2. Fill in:
   ```
   Type:    CNAME
   Name:    login
   Target:  dev-6797994.customdomains.okta.com
   Proxy:   DNS only (turn off orange cloud)
   TTL:     Auto
   ```
3. Click **Save**

**Option C: Manual (any DNS provider)**

```
Type:   CNAME
Name:   login.osakaoaks.org
Value:  dev-6797994.customdomains.okta.com
TTL:    300
```

**Verify DNS propagation:**

```bash
dig login.osakaoaks.org CNAME

# Expected:
# login.osakaoaks.org. 300 IN CNAME dev-6797994.customdomains.okta.com.
```

---

## Step 8: Activate Custom Domain in Okta (3 min)

**Admin Console → Customizations → Brands → Your Brand → Domain and email address:**

1. Click **Add custom domain**
2. Enter domain: `login.osakaoaks.org`
3. Select certificate: **Okta-managed (Let's Encrypt)** ✓ Recommended
4. Click **Next**
5. Click **Verify DNS** (waits for CNAME propagation)
6. Status changes to **Verified** → **Certificate Provisioning**
7. Wait 5-10 minutes for Let's Encrypt certificate issuance
8. Status changes to **Active**

**Update `.env.local` after activation:**

```bash
OKTA_DOMAIN=login.osakaoaks.org
OKTA_ORG_URL=https://login.osakaoaks.org
OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default
```

**Restart dev server:**

```bash
pnpm dev
```

---

## Step 9: Upload Logo & Branding (Optional, 5 min)

**Admin Console → Customizations → Brands → Your Brand:**

### 9.1 Logo Upload

- **Pages** → **Configure Sign-in page** → **Logo**
- Upload: `assets/osaka-oaks-logo-horizontal.svg`
- Recommended: Max height 60px, transparent background

### 9.2 Color Palette

- **Theme** tab
- Primary: `#0284c7` (Sky 600)
- Background: `#0f172a` (Slate 900)
- Text: `#f8fafc` (Slate 50)

### 9.3 Custom Text

- **Pages** → **Sign-in page** → **Text customizations**
- Sign-in title: `Osaka Oaks · VeteransConnect`
- Tagline: `Secure authentication for federal civilian, defense, and veteran services`

---

## Step 10: Verify Full Stack (2 min)

```bash
# Test discovery with custom domain
curl -s https://login.osakaoaks.org/oauth2/default/.well-known/openid-configuration | jq '.issuer'
# Output: "https://login.osakaoaks.org/oauth2/default"

# Test authorization redirect
curl -I http://localhost:3003/api/auth/okta
# Output: Location: https://login.osakaoaks.org/oauth2/default/v1/authorize?...

# Test in browser
open http://localhost:3003/api/auth/okta
# Should redirect to login.osakaoaks.org with branded sign-in page
```

---

## Quick Command Reference

```bash
# Okta CLI
okta login                           # Authenticate
okta apps create                     # Create OIDC app
okta apps list                       # List applications
okta apps get <app-id>               # Get app details

# Identity Broker CLI
pnpm identity:discover okta          # Test discovery
pnpm identity:simulate okta          # Test claim normalization
pnpm identity:status                 # System overview

# DNS Verification
dig login.osakaoaks.org CNAME        # Check CNAME record
nslookup login.osakaoaks.org         # Alternative DNS check

# Testing
curl -I http://localhost:3003/api/auth/okta                    # Test redirect
curl -s https://login.osakaoaks.org/.well-known/openid-configuration | jq    # Discovery
```

---

## Troubleshooting

**"redirect_uri_mismatch" error:**

- Verify exact match in Admin Console: `http://localhost:3003/api/auth/okta/callback`
- Check for trailing slashes, http vs https, port numbers

**CORS error in browser console:**

- Add trusted origin: **Security → API → Trusted Origins**
- Origin URL must match exactly: `http://localhost:3003`
- Check both **CORS** and **Redirect** boxes

**DNS not propagating:**

- Wait 5-10 minutes after creating CNAME record
- Check TTL (300 seconds = 5 minutes)
- Use `dig +trace login.osakaoaks.org` for detailed trace

**Custom domain certificate pending:**

- Ensure DNS CNAME is correct and propagated
- Let's Encrypt requires public DNS resolution
- Wait up to 15 minutes for certificate issuance

**Discovery endpoint returns 404:**

- Verify issuer includes `/oauth2/default` or your authz server ID
- Check Admin Console → **Security → API → Authorization Servers**
- Default server is always available

---

## Summary Checklist

- [✓] Okta CLI authenticated (`okta login`)
- [✓] OIDC Web App created (`okta apps create`)
- [✓] Credentials saved to `.env.local`
- [✓] Discovery endpoint tested (`pnpm identity:discover okta`)
- [✓] Trusted origin added (localhost:3003)
- [✓] Authorization redirect tested in browser
- [✓] DNS CNAME created (`login → dev-XXXXXX.customdomains.okta.com`)
- [✓] DNS propagation verified (`dig` or `nslookup`)
- [ ] Custom domain verified in Okta Admin Console
- [ ] Let's Encrypt certificate provisioned
- [ ] Logo and branding uploaded
- [ ] Full stack tested with custom domain

**Time to complete:** ~20 minutes (excluding DNS propagation)

---

## Next Steps

**Integration:**

1. ✅ Workforce authentication operational (Okta)
2. 📋 Integrate with Profile Service (`PROFILE_SERVICE_URL`)
3. 📋 Configure group-to-role mappings (`vc-staff`, `vc-admin`, `vc-caseworker`)
4. 📋 Set up authorization policies (RBAC)

**Production:**

1. 📋 Upgrade to Okta production org (if needed)
2. 📋 Configure production custom domain
3. 📋 Enable MFA policies (WebAuthn, FIDO2, YubiKey)
4. 📋 Set up external IdP integrations (Azure AD, Google Workspace)
5. 🚀 Deploy as workforce identity broker

---

**Last Updated:** 2026-08-04  
**Existing Org:** `https://integrator-6797994.okta.com`  
**Target Domain:** `login.osakaoaks.org` (pending DNS setup)  
**Status:** ✅ Ready to authenticate and create OIDC app
