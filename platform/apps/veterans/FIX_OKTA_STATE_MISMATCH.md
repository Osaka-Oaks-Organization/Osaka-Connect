# 🔧 Fix Okta State Mismatch - CLI Guide

## ✅ Verified Environment (Current Status)

```bash
# ✅ Your current configuration (correct):
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default
OKTA_CLIENT_ID=0oa161j3w34Vhe0Pw698
NEXT_PUBLIC_APP_URL=http://localhost:3003
NODE_ENV=production
```

---

## 🎯 **Root Cause: Okta Configuration Mismatch**

Your redirect URI in Okta dashboard **must exactly match** what's in your environment variables.

---

## 🔍 **Step 1: Verify Okta Redirect URIs (CRITICAL)**

The Okta application must have this **exact** callback URL configured:

```
http://localhost:3003/api/auth/okta/callback
```

**From your earlier screenshot, I saw these URIs:**

```
❌ http://localhost:3003/api/auth/callback (WRONG - missing 'okta')
✅ http://localhost:3003/api/auth/okta/callback (CORRECT)
http://localhost:5173/login/callback
http://localhost:8090/api/auth/callback
https://veteranconnect.vercel.app/login/callback
https://veteranconnect.vercel.app/api/auth/okta/callback
```

**Action Required:**

1. Go to Okta Admin Console: https://login.osakaoaks.org/admin
2. Applications → VeteransConnect → General → Edit
3. **Sign-in redirect URIs** section
4. Verify `http://localhost:3003/api/auth/okta/callback` is in the list
5. Remove any incorrect variants like `/api/auth/callback` (without okta)
6. Save

---

## 🔧 **Step 2: Fix Using CLI Commands**

### **A. Restart Docker Container (Fresh Start)**

```bash
# Stop and remove old container
docker stop veterans-prod
docker rm veterans-prod

# Rebuild and start fresh
docker compose up --build -d

# Wait for health check
sleep 10

# Verify it's running
docker ps | grep veterans-prod

# Check logs
docker logs -f veterans-prod
```

### **B. Test OAuth Flow from CLI**

```bash
# Test 1: Health check
curl -s http://localhost:3003/api/health | jq

# Test 2: Start OAuth flow (get redirect URL)
curl -v http://localhost:3003/api/auth/okta 2>&1 | grep -i location

# This should redirect to: https://login.osakaoaks.org/oauth2/default/v1/authorize?...
```

### **C. Clear All OAuth Cookies**

If you have `httpie` or `curl` with cookies, clear them:

```bash
# Using browser (recommended)
open http://localhost:3003

# Then open DevTools (F12) → Application → Cookies
# Delete all cookies starting with: vc_oauth_
```

---

## 🧪 **Step 3: Test Complete Flow (Browser)**

### **Test Script:**

```bash
#!/bin/bash
echo "🧪 Testing OAuth Flow..."

# 1. Check container
echo "1. Container status:"
docker ps | grep veterans-prod

# 2. Check health
echo -e "\n2. Health check:"
curl -s http://localhost:3003/api/health | jq

# 3. Open login (in browser)
echo -e "\n3. Opening Okta login in browser..."
open http://localhost:3003/api/auth/okta

echo -e "\n✅ Browser opened. Complete these steps:"
echo "  1. Login with your Okta credentials"
echo "  2. Should redirect to: http://localhost:3003/okta-dashboard"
echo "  3. Then redirect to: https://login.osakaoaks.org"
echo ""
echo "⚠️  If you see 'state mismatch':"
echo "  - Check DevTools Console (F12)"
echo "  - Verify cookies were set on /api/auth/okta"
echo "  - Clear cookies and try again"
```

Save this as `test-oauth.sh` and run:

```bash
chmod +x test-oauth.sh
./test-oauth.sh
```

---

## 🔍 **Step 4: Debug with Browser DevTools**

### **Check Cookies Are Being Set:**

1. Open: http://localhost:3003/api/auth/okta
2. **Before redirect**, open DevTools (F12)
3. Network tab → Click on `/api/auth/okta` request
4. Check **Response Headers** → Should see:
   ```
   Set-Cookie: vc_oauth_state=...; Path=/; HttpOnly; SameSite=Lax
   Set-Cookie: vc_oauth_verifier=...; Path=/; HttpOnly; SameSite=Lax
   Set-Cookie: vc_oauth_nonce=...; Path=/; HttpOnly; SameSite=Lax
   ```
5. Application tab → Cookies → http://localhost:3003
6. Verify cookies exist: `vc_oauth_state`, `vc_oauth_verifier`, `vc_oauth_nonce`

### **Check Callback Receives Cookies:**

1. After Okta login redirects back
2. Network tab → Click on `/api/auth/okta/callback` request
3. Check **Request Headers** → Should see:
   ```
   Cookie: vc_oauth_state=...; vc_oauth_verifier=...; vc_oauth_nonce=...
   ```

**If cookies are missing in callback:**

- ❌ Cookie secure flag issue
- ❌ SameSite attribute issue
- ❌ Domain mismatch

---

## 🛠️ **Step 5: Advanced Debugging (CLI)**

### **Check if Cookies Work:**

```bash
# Test cookie setting manually
curl -v http://localhost:3003/api/auth/okta 2>&1 | grep -i "set-cookie"

# Expected output (multiple Set-Cookie headers):
# < Set-Cookie: vc_oauth_state=...
# < Set-Cookie: vc_oauth_verifier=...
# < Set-Cookie: vc_oauth_nonce=...
```

### **Inspect Container Environment:**

```bash
# Check all Okta environment variables
docker exec veterans-prod printenv | grep OKTA

# Check Node environment
docker exec veterans-prod printenv | grep NODE_ENV

# Check app URL
docker exec veterans-prod printenv | grep NEXT_PUBLIC_APP_URL
```

### **Test Inside Container:**

```bash
# Execute shell inside container
docker exec -it veterans-prod sh

# Inside container:
cd /app
node -e "console.log(process.env.OKTA_REDIRECT_URI)"
node -e "console.log(process.env.NEXT_PUBLIC_APP_URL)"
exit
```

---

## 🔐 **Step 6: Verify Okta Application Settings**

### **Using Okta CLI (if installed):**

```bash
# Install Okta CLI (if not installed)
brew install okta

# Login to Okta
okta login --org https://login.osakaoaks.org

# List applications
okta apps list

# Get application details
okta apps get 0oa161j3w34Vhe0Pw698

# Check redirect URIs
okta apps get 0oa161j3w34Vhe0Pw698 | jq '.settings.oauthClient.redirect_uris'
```

### **Expected Redirect URIs in Okta:**

```json
[
  "http://localhost:3003/api/auth/okta/callback",
  "https://veteranconnect.vercel.app/api/auth/okta/callback"
]
```

**Remove any incorrect URIs like:**

- ❌ `http://localhost:3003/api/auth/callback` (missing /okta/)

---

## 🎯 **Step 7: Fix Cookie Issue (If Still Failing)**

If cookies still don't work on localhost, explicitly set secure to false:

```bash
# Edit the route file
nano app/api/auth/okta/route.ts

# Change line 11 to:
secure: false,  // Force insecure for localhost testing

# Rebuild
docker compose up --build -d
```

Or use this sed command:

```bash
# Backup original
cp app/api/auth/okta/route.ts app/api/auth/okta/route.ts.backup

# Replace the secure line
sed -i '' 's/secure: process.env.NODE_ENV.*$/secure: false, \/\/ TEMP: Force insecure for localhost/' app/api/auth/okta/route.ts

# Verify the change
grep "secure:" app/api/auth/okta/route.ts

# Rebuild
docker compose up --build -d
```

---

## ✅ **Step 8: Final Verification Checklist**

Run this checklist:

```bash
#!/bin/bash
echo "=== OAuth State Mismatch Verification ==="

# 1. Container running
echo "✓ Container status:"
docker ps | grep veterans-prod && echo "  ✅ Running" || echo "  ❌ Not running"

# 2. Environment variables
echo -e "\n✓ Okta configuration:"
docker exec veterans-prod printenv | grep -q "OKTA_CLIENT_ID" && echo "  ✅ OKTA_CLIENT_ID set" || echo "  ❌ Missing"
docker exec veterans-prod printenv | grep -q "OKTA_REDIRECT_URI" && echo "  ✅ OKTA_REDIRECT_URI set" || echo "  ❌ Missing"

# 3. Health endpoint
echo -e "\n✓ Health check:"
curl -s http://localhost:3003/api/health | grep -q "ok" && echo "  ✅ Healthy" || echo "  ❌ Unhealthy"

# 4. OAuth endpoint responds
echo -e "\n✓ OAuth endpoint:"
curl -s -o /dev/null -w "%{http_code}" http://localhost:3003/api/auth/okta | grep -q "307" && echo "  ✅ Redirects" || echo "  ❌ Error"

echo -e "\n=== All checks complete ==="
echo "Next: Open browser and test login"
echo "URL: http://localhost:3003/api/auth/okta"
```

---

## 🎉 **Expected Successful Flow**

```
1. Browser → http://localhost:3003/api/auth/okta
   ✅ Sets cookies: vc_oauth_state, vc_oauth_verifier, vc_oauth_nonce
   ✅ Redirects to: https://login.osakaoaks.org/oauth2/default/v1/authorize?...

2. User logs in at Okta

3. Okta → http://localhost:3003/api/auth/okta/callback?code=...&state=...
   ✅ Reads cookies: vc_oauth_state (matches state param)
   ✅ Exchanges code for tokens
   ✅ Creates session
   ✅ Redirects to: http://localhost:3003/okta-dashboard?redirect=...

4. Client-side redirect → https://login.osakaoaks.org

SUCCESS! 🎉
```

---

## ❌ **Common Errors and CLI Fixes**

### **Error: "state mismatch"**

**Cause:** Cookies not preserved between request and callback

**CLI Fix:**

```bash
# 1. Clear cookies (use incognito/private browsing)
# 2. Restart container
docker restart veterans-prod

# 3. Test again immediately
open http://localhost:3003/api/auth/okta
```

### **Error: "expected okta idp cookie"**

**Cause:** Cookie `vc_oauth_idp` not set

**CLI Fix:**

```bash
# Check if cookies are being set at all
curl -v http://localhost:3003/api/auth/okta 2>&1 | grep "Set-Cookie"

# If no Set-Cookie headers, rebuild:
docker compose up --build -d
```

### **Error: "missing PKCE verifier"**

**Cause:** Cookie `vc_oauth_verifier` not preserved

**CLI Fix:**

```bash
# Force rebuild with clean cache
docker compose build --no-cache
docker compose up -d
```

---

## 📞 **Still Not Working? Debug Output**

Run this and share the output:

```bash
echo "=== Debug Information ==="
echo "1. Container:"
docker ps | grep veterans-prod

echo -e "\n2. Environment:"
docker exec veterans-prod printenv | grep -E "OKTA|NODE_ENV|NEXT_PUBLIC"

echo -e "\n3. OAuth endpoint test:"
curl -v http://localhost:3003/api/auth/okta 2>&1 | head -30

echo -e "\n4. Logs:"
docker logs veterans-prod --tail 50
```

---

## 🔑 **Key Takeaway**

The most common cause is **Okta redirect URI mismatch**:

```
Your .env.local:  http://localhost:3003/api/auth/okta/callback
Okta Dashboard:   Must have EXACT same URI
```

**CLI command to verify your env:**

```bash
grep OKTA_REDIRECT_URI .env.local
```

**Expected output:**

```
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
```

**This MUST match exactly in Okta dashboard!**
