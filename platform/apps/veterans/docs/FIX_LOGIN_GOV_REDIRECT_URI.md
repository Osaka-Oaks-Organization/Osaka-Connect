# 🚨 Fix Login.gov Redirect URI Mismatch

**Error:** `redirect_uri does not match registered redirect_uri`

**Cause:** Your Partner Portal has `http://localhost:3003/api/auth/callback` but your app is trying to use `http://localhost:3003/api/auth/login-gov/callback`

---

## 🔧 Quick Fix (2 minutes)

### Step 1: Edit Partner Portal Configuration

1. Visit: https://portal.int.identitysandbox.gov/service_providers/7171
2. Click the **Edit** button (top right or bottom of page)
3. Scroll down to **Redirect URIs** section

### Step 2: Add Missing Redirect URI

**Current redirect URIs in your Portal:**

```
http://localhost:3003/api/auth/callback          ← Generic (remove or keep)
http://localhost:3003/api/auth/okta/callback     ← Okta-specific ✅
http://localhost:5173/auth/callback
http://localhost:5173/login/callback
http://localhost:8090/api/auth/callback
https://integrator-6797994.okta.com/oauth2/v1/authorize/callback
https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/logingov/callback
https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/okta/callback
https://veteranconnect.vercel.app/api/auth/okta/callback
https://veteranconnect.vercel.app/auth/callback
https://veteranconnect.vercel.app/login/callback
```

**Add this line:**

```
http://localhost:3003/api/auth/login-gov/callback
```

**Recommended final list:**

```
http://localhost:3003/api/auth/login-gov/callback    ← ADD THIS! (local Docker)
http://localhost:5173/auth/callback                  ← Dev server
http://localhost:8090/api/auth/callback              ← Alternate local port
https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/logingov/callback  ← Firebase/GCP
https://veteranconnect.vercel.app/api/auth/login-gov/callback  ← Production Vercel
```

**You can remove these (duplicates or Okta-specific):**

```
http://localhost:3003/api/auth/callback              ← Generic (not used)
http://localhost:3003/api/auth/okta/callback         ← Okta only (not Login.gov)
http://localhost:5173/login/callback                 ← Duplicate
https://integrator-6797994.okta.com/oauth2/v1/authorize/callback  ← Okta only
https://veteranconnect.vercel.app/auth/callback      ← Generic
https://veteranconnect.vercel.app/login/callback     ← Duplicate
```

### Step 3: Save Configuration

1. Scroll to the bottom of the form
2. Click **Save** button
3. Wait for confirmation message

---

## ✅ Verify the Fix

### Test the Redirect

```bash
# Restart your Docker container
docker compose -f docker-compose.yml restart

# Wait for health check
sleep 15

# Test Login.gov authentication
curl -I http://localhost:3003/api/auth/login-gov
```

**Expected result:**

```
HTTP/1.1 307 Temporary Redirect
Location: https://idp.int.identitysandbox.gov/openid_connect/authorize?...
Set-Cookie: vc_oauth_idp=login_gov; ...
```

### Test in Browser

```bash
open http://localhost:3003/api/auth/login-gov
```

**Should:**

1. ✅ Redirect to `idp.int.identitysandbox.gov`
2. ✅ Show Login.gov sign-in page
3. ✅ After sign-in → redirect to `http://localhost:3003/api/auth/login-gov/callback`
4. ✅ Create session and redirect to `/dashboard`

---

## 🔍 Detailed Explanation

### Why the Error Happened

Your `.env.local` correctly has:

```bash
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback
```

Your Partner Portal had:

```
http://localhost:3003/api/auth/callback  ← Missing /login-gov/ part!
```

When Login.gov receives the authorization request, it validates:

1. Client ID matches ✅
2. Redirect URI is in the registered list ❌ **FAILED!**

### Difference Between Callbacks

**Login.gov uses provider-specific callbacks for security:**

```
/api/auth/login-gov/callback  ← Login.gov IdP
/api/auth/okta/callback       ← Okta IdP
/api/auth/id-me/callback      ← ID.me IdP
```

This prevents:

- Cross-provider token injection
- State parameter confusion
- CSRF attacks across IdPs

---

## 📋 Complete Redirect URI Checklist

### Local Development

- [x] `http://localhost:3003/api/auth/login-gov/callback` ← Docker production
- [ ] `http://localhost:5173/auth/callback` ← Vite dev server (if using)

### Firebase/GCP Functions

- [x] `https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/logingov/callback`

### Production (Vercel)

- [ ] `https://veteranconnect.vercel.app/api/auth/login-gov/callback` (recommended)
- [ ] `https://your-custom-domain.com/api/auth/login-gov/callback` (if using custom domain)

---

## 🧪 Testing After Fix

### 1. Check Configuration

```bash
# View current redirect URI in env
grep LOGIN_GOV_REDIRECT_URI .env.local

# Should show:
# LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback
```

### 2. Restart Container

```bash
docker compose -f docker-compose.yml restart
docker logs -f veterans-prod
```

### 3. Test Discovery

```bash
npm run identity:discover login_gov

# Expected:
# 🔍 OIDC discovery — login_gov
# URL:    https://idp.int.identitysandbox.gov/.well-known/openid-configuration
# HTTP:   200 OK ✅
```

### 4. Test Authentication Flow

```bash
# Generate authorization URL
curl -I http://localhost:3003/api/auth/login-gov 2>&1 | grep Location

# Should include:
# redirect_uri=http%3A%2F%2Flocalhost%3A3003%2Fapi%2Fauth%2Flogin-gov%2Fcallback
```

### 5. End-to-End Browser Test

```bash
open http://localhost:3003/api/auth/login-gov
```

**Expected flow:**

1. Browser redirects to Login.gov
2. Sign in with sandbox account
3. Consent screen (if first time)
4. Redirect back to `http://localhost:3003/api/auth/login-gov/callback?code=...`
5. Your app exchanges code for tokens
6. Session created
7. Redirect to `/dashboard`

---

## 🚨 Common Mistakes

### ❌ Wrong: Using Generic Callback

```
http://localhost:3003/api/auth/callback  ← Missing provider prefix!
```

### ✅ Correct: Provider-Specific Callback

```
http://localhost:3003/api/auth/login-gov/callback  ← Includes /login-gov/
```

### ❌ Wrong: URL Encoding Issues

```
http://localhost:3003/api/auth/login-gov/callback?param=value  ← No query params!
```

### ✅ Correct: Clean Callback URL

```
http://localhost:3003/api/auth/login-gov/callback  ← No trailing slash or params
```

---

## 📚 Related Documentation

- **Login.gov Developer Docs:** https://developers.login.gov/oidc/
- **Redirect URI Guide:** https://developers.login.gov/support/#oidc-redirect-match
- **Partner Portal:** https://portal.int.identitysandbox.gov/service_providers/7171
- **Your Setup Guide:** `docs/LOGIN_GOV_SETUP_COMPLETE.md`

---

## ✅ Summary

**Problem:** Redirect URI mismatch  
**Root Cause:** Partner Portal missing `/login-gov/` in callback URL  
**Fix:** Add `http://localhost:3003/api/auth/login-gov/callback` to Partner Portal  
**Time:** 2 minutes

After adding the URI and saving, restart your container and test immediately! 🚀
