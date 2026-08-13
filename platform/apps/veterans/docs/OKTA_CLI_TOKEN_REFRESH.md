# Okta CLI Token Refresh & App Creation Fix

**Problem:** `okta apps create` failed with `HTTP 401 E0000011 "Invalid token provided"` — your API token expired.

**Root Cause:** Okta API tokens expire after 30 days of inactivity. Your `~/.okta/okta.yaml` has a stale token.

---

## 🔑 Fresh API Token Created

**Token Value:** `00VvhgTqD98el02uTU4iYuwGjQKix6-W95SC5LOEgT`

⚠️ **Save this immediately** — it's only shown once. After this guide, store it securely (1Password, etc.)

**Where it was created:**  
Admin Console → Security → API → Tokens → Create Token

---

## ✅ Fix Steps (Execute in Order)

### Step 1: Re-authenticate Okta CLI

```bash
# Start fresh authentication
okta login

# When prompted:
# Okta Org URL: https://integrator-6797994.okta.com
# Okta API token: 00VvhgTqD98el02uTU4iYuwGjQKix6-W95SC5LOEgT
#
# Answer YES to overwrite ~/.okta/okta.yaml
```

**Verify the token works:**

```bash
# Test API access
curl -s -H "Authorization: SSWS 00VvhgTqD98el02uTU4iYuwGjQKix6-W95SC5LOEgT" \
  https://integrator-6797994.okta.com/api/v1/users/me | jq '.status, .profile.login'

# Expected output:
# "ACTIVE"
# "your-admin@email.com"
```

---

### Step 2: Verify Custom Domain is Live

Your DNS is healthy:

```
login.osakaoaks.org → integrator-6797994.customdomains.okta.com
                    → ok14-custom-crtrs.oktaedge.okta.com
                    → AWS Global Accelerator (76.223.112.12, 13.248.245.245)
```

**Test OIDC discovery:**

```bash
# Custom domain (preferred)
curl -s https://login.osakaoaks.org/oauth2/default/.well-known/openid-configuration | jq '.issuer, .authorization_endpoint'

# Expected:
# "https://login.osakaoaks.org/oauth2/default"
# "https://login.osakaoaks.org/oauth2/default/v1/authorize"

# If 404, try without /oauth2/default (some integrator orgs don't have it enabled)
curl -s https://login.osakaoaks.org/.well-known/openid-configuration | jq '.issuer'
```

**If custom domain 404s,** use the org URL until custom domain is fully activated:

```bash
curl -s https://integrator-6797994.okta.com/oauth2/default/.well-known/openid-configuration | jq .issuer
```

---

### Step 3: Pin Down Your Callback URIs

You have **3 ports** in play:

- `3003` — Next.js (VeteransConnect)
- `5173` — Vite (if frontend separate)
- `8090` — BFF (if backend separate)

**Pinned convention for this repo (Next.js on :3003):**

- **Only** `http://localhost:3003/api/auth/okta/callback`  
  Do **not** use `/api/auth/callback/okta` — that path does not exist here.
- Vite (:5173) / legacy BFF (:8090) use their own apps or shared redirects listed below.

```bash
ls -la app/api/auth/okta/callback/route.ts
```

---

### Step 4: Create OIDC App (Admin Console — Recommended)

**CLI method has rough edges** with multi-line URIs. Use Admin Console for reliability:

#### Admin Console UI (Preferred)

1. **Applications → Create App Integration**
2. **Sign-in method:** OIDC — OpenID Connect
3. **Application type:** Web Application
4. **App integration name:** `VeteransConnect`
5. **Grant type:** ✓ Authorization Code
6. **Sign-in redirect URIs:**

   ```
   http://localhost:3003/api/auth/okta/callback
   http://localhost:5173/login/callback
   https://veteranconnect.vercel.app/login/callback
   https://veteranconnect.vercel.app/api/auth/okta/callback
   ```

   _(Add each on separate line in UI — it works correctly)_

7. **Sign-out redirect URIs:**

   ```
   http://localhost:3003
   http://localhost:5173
   https://veteransconnect.vercel.app
   ```

8. **Controlled access:**
   - Allow Everyone AND the following groups → **vc-admin**, **vc-staff**
   - (Create groups first if they don't exist: Directory → Groups → Add Group)

9. **Save**

10. **Copy credentials:**
    - Client ID (starts with `0oa...`)
    - Client Secret (click Show → copy)

#### CLI Alternative (If You Insist)

**⚠️ URIs must be comma-separated on ONE line:**

```bash
okta apps create \
  --app-name veterans \
  --redirect-uri "http://localhost:3003/api/auth/okta/callback,http://localhost:5173/login/callback,https://veteranconnect.vercel.app/login/callback,https://veteranconnect.vercel.app/api/auth/okta/callback" \
  --post-logout-redirect-uri "http://localhost:3003,http://localhost:5173,https://veteransconnect.vercel.app"
```

**If this fails,** use the Admin Console UI instead.

---

### Step 5: Configure Groups Claim

**Sign On → OpenID Connect ID Token → Edit:**

1. **Add claim:**
   - Name: `groups`
   - Include in: ID Token (Always)
   - Value type: Groups
   - Filter: Matches regex `.*`
   - Include in: Any scope

2. **Save**

**Test the claim:**

```bash
# After logging in, decode your ID token at jwt.io
# Should see:
{
  "groups": ["vc-admin", "vc-staff", "Everyone"],
  "sub": "00u...",
  "email": "user@example.com"
}
```

---

### Step 6: Update Environment Variables

**Use custom domain if discovery succeeded in Step 2:**

```bash
# .env.local
OKTA_DOMAIN=login.osakaoaks.org
OKTA_ORG_URL=https://login.osakaoaks.org
OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default
OKTA_CLIENT_ID=0oa...  # From Step 4
OKTA_CLIENT_SECRET=... # From Step 4 (never commit)
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
OKTA_POST_LOGOUT_REDIRECT_URI=http://localhost:3003

# Disable dev bypass now that Okta is configured
ALLOW_DEV_AUTH=false
```

**If custom domain still 404s,** use org URL temporarily:

```bash
OKTA_DOMAIN=integrator-6797994.okta.com
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
```

**Restart dev server** after changing env:

```bash
npm run dev
```

---

### Step 7: Test Authentication Flow

#### Check 1: API route redirects to Okta (not dev-login)

```bash
# Should redirect to Okta authorize endpoint
curl -s -o /dev/null -w "%{http_code} -> %{redirect_url}\n" \
  http://localhost:3003/api/auth/okta

# Success looks like:
# 302 -> https://login.osakaoaks.org/oauth2/default/v1/authorize?client_id=0oa...

# FAILURE (still in stub mode):
# 307 -> http://localhost:3003/api/auth/dev-login?plane=workforce
```

**If still redirecting to `dev-login`:**

- Check `ALLOW_DEV_AUTH=false` in `.env.local`
- Verify `OKTA_CLIENT_ID` and `OKTA_CLIENT_SECRET` are set
- Restart dev server: `npm run dev`

#### Check 2: Browser login flow

```bash
# Open in browser
open http://localhost:3003/api/auth/okta

# Should:
# 1. Redirect to login.osakaoaks.org
# 2. Show Osaka Oaks branded sign-in page
# 3. After login, redirect back to localhost:3003/api/auth/okta/callback
# 4. Exchange code for tokens
# 5. Redirect to /dashboard with session
```

#### Check 3: Identity broker CLI

```bash
# Should now show real Okta config (not dev-XXXXXX)
npm run identity:discover -- okta

# Expected output:
# ✓ Okta OIDC Discovery
#   Issuer: https://login.osakaoaks.org/oauth2/default
#   Authorization: https://login.osakaoaks.org/oauth2/default/v1/authorize
#   Token: https://login.osakaoaks.org/oauth2/default/v1/token
#   UserInfo: https://login.osakaoaks.org/oauth2/default/v1/userinfo
#   JWKS: https://login.osakaoaks.org/oauth2/default/v1/keys

# Test claim normalization
npm run identity:simulate -- okta
```

---

## 🛠️ Troubleshooting

### "Invalid token provided" (still 401)

**Cause:** Token not updated in `~/.okta/okta.yaml`

**Fix:**

```bash
# Manually edit config
nano ~/.okta/okta.yaml

# Replace:
okta:
  client:
    orgUrl: https://integrator-6797994.okta.com
    token: 00VvhgTqD98el02uTU4iYuwGjQKix6-W95SC5LOEgT  # New token

# Test
okta apps list  # Should return empty [] not 401
```

### "okta apps list: command not found"

**Cause:** CLI only has `okta apps create`, `okta apps delete`, not `list`

**Fix:** Use Admin Console or API:

```bash
# Via API
curl -H "Authorization: SSWS 00VvhgTqD98el02uTU4iYuwGjQKix6-W95SC5LOEgT" \
  https://integrator-6797994.okta.com/api/v1/apps | jq '.[].name'
```

### "Still redirects to dev-login"

**Cause:** App is detecting missing Okta config

**Check:**

```bash
# Verify env vars are loaded
node -e "console.log('CLIENT_ID:', process.env.OKTA_CLIENT_ID?.slice(0,8))"

# If undefined, check .env.local exists and dev server restarted
ls -la .env.local
npm run dev
```

### "CORS error" or "redirect_uri_mismatch"

**Cause:** Callback URI in code doesn't match Okta app config

**Fix:**

1. Check actual callback in code:

   ```bash
   grep -r "redirect_uri" app/api/auth/okta
   ```

2. Compare to Okta app settings (Admin Console → Applications → VeteransConnect → General)

3. Must match exactly (including trailing slash)

### "Custom domain 404"

**Cause:** Custom domain not fully activated

**Temporary fix:** Use org URL until DNS/cert completes:

```bash
# .env.local
OKTA_DOMAIN=integrator-6797994.okta.com
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
```

**Check status:**
Admin Console → Customizations → Brands → [brand] → Domains → login.osakaoaks.org

- Should show: Status = Active, Certificate = Valid

---

## 📋 Post-Setup Checklist

- [x] Fresh API token created
- [ ] `okta login` completed with new token
- [ ] Token verified via API call
- [ ] Custom domain discovery tested
- [ ] Callback URI pattern chosen and verified in code
- [ ] OIDC app created (Admin Console or CLI)
- [ ] Groups claim configured (vc-admin, vc-staff)
- [ ] `.env.local` updated with CLIENT_ID, CLIENT_SECRET, ISSUER
- [ ] Dev server restarted
- [ ] `/api/auth/okta` redirects to login.osakaoaks.org (not dev-login)
- [ ] Browser login flow works end-to-end
- [ ] `identity:discover okta` shows real config
- [ ] User authenticated with groups in session

---

## 📚 Related Documentation

- `docs/OKTA_DEVELOPER_SETUP.md` — Full custom domain setup
- `docs/OKTA_QUICKSTART.md` — 20-minute setup guide
- `docs/IDENTITY_BROKER_SETUP.md` — Centralized identity broker architecture
- `.env.example` — All environment variables

**Okta Admin Console:**  
https://integrator-6797994.okta.com/admin/dashboard

**Okta Developer Docs:**  
https://developer.okta.com/docs/guides/sign-into-web-app-redirect/nodeexpress/main/

---

**Last Updated:** 2026-08-05  
**Status:** 🔧 Token refreshed, app creation ready  
**Next:** Create OIDC app (Step 4) and update env vars (Step 6)
