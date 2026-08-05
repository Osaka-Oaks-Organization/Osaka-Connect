# 🔧 Add Missing Redirect URI

## Problem Found!

Your Okta app is configured for these redirect URIs:
- ✅ `http://localhost:5173/login/callback`
- ✅ `https://veteranconnect.vercel.app/login/callback`

But your dev server runs on **port 8090**, which is NOT configured:
- ❌ `http://localhost:8090/login/callback` ← **MISSING!**

This is why you get the 400 error!

---

## ✅ Quick Fix: Add Redirect URI in Admin Console

### **Option A: Admin Console (Easiest - 30 seconds)**

1. **Open this URL:**
   ```
   https://integrator-6797994.okta.com/admin/app/oidc_client/instance/0oa14pikj76Hfj5gS698/#tab-general
   ```

2. **Scroll to "General Settings" section**

3. **Click "Edit"** button

4. **Find "Sign-in redirect URIs"**

5. **Add these URIs:**
   ```
   http://localhost:8090/login/callback
   http://localhost:3000/login/callback
   ```

6. **Click "Save"** at the bottom

---

### **Option B: Via API (if you prefer command line)**

Run this script:

```bash
#!/bin/bash
# add-redirect-uri.sh

OKTA_TOKEN="00A6LERUGZiZ6YukpkVhc9sRdCLNs_hztUq_3BU9hG"
OKTA_ORG="https://integrator-6797994.okta.com"
APP_ID="0oa14pikj76Hfj5gS698"

# Get current app settings
APP_JSON=$(curl -s -H "Authorization: SSWS $OKTA_TOKEN" \
  -H "Accept: application/json" \
  "$OKTA_ORG/api/v1/apps/$APP_ID")

# Extract and update redirect URIs
echo "$APP_JSON" | python3 << 'PYTHON'
import json, sys

app = json.load(sys.stdin)

# Add new redirect URIs
current_uris = app['settings']['oauthClient']['redirect_uris']
new_uris = [
    "https://veteranconnect.vercel.app/login/callback",
    "http://localhost:5173/login/callback",
    "http://localhost:8090/login/callback",
    "http://localhost:3000/login/callback",
    "https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/okta/callback"
]

# Keep all settings but update redirect_uris
app['settings']['oauthClient']['redirect_uris'] = new_uris

print(json.dumps(app, indent=2))
PYTHON
```

Then apply:
```bash
# Save output and PUT back
chmod +x add-redirect-uri.sh
./add-redirect-uri.sh > /tmp/app-update.json

curl -X PUT \
  -H "Authorization: SSWS 00A6LERUGZiZ6YukpkVhc9sRdCLNs_hztUq_3BU9hG" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  "https://integrator-6797994.okta.com/api/v1/apps/0oa14pikj76Hfj5gS698" \
  -d @/tmp/app-update.json
```

---

## 🧪 Test After Adding URI

1. **Verify redirect URIs:**
   ```bash
   curl -s -H "Authorization: SSWS 00A6LERUGZiZ6YukpkVhc9sRdCLNs_hztUq_3BU9hG" \
     -H "Accept: application/json" \
     "https://integrator-6797994.okta.com/api/v1/apps/0oa14pikj76Hfj5gS698" \
     | python3 -m json.tool | grep -A 10 "redirect_uris"
   ```

   Should now include `http://localhost:8090/login/callback`

2. **Start dev server:**
   ```bash
   npm run dev
   ```

3. **Test login:**
   ```bash
   open http://localhost:8090/login
   ```

4. **Expected result:**
   - Redirects to Okta ✅
   - Login with jarrel.spiller@osakaoaks.org ✅
   - Redirects back to http://localhost:8090/login/callback ✅
   - **No more 400 error!** ✅

---

## 📊 Summary of Your Setup

**Current Status:**
- ✅ Management API Token: Working
- ✅ User Assignment: `jarrel.spiller@osakaoaks.org` is assigned
- ✅ OAuth Config (.env.local): Correct
  ```
  VITE_OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
  VITE_OKTA_CLIENT_ID=0oa14pikj76Hfj5gS698
  ```
- ❌ Redirect URI: Missing `http://localhost:8090/login/callback`

**After adding redirect URI:**
- ✅ Everything should work!

---

## 🚀 Quick Steps Recap

1. Open: https://integrator-6797994.okta.com/admin/app/oidc_client/instance/0oa14pikj76Hfj5gS698/#tab-general
2. Click "Edit"
3. Add `http://localhost:8090/login/callback` to redirect URIs
4. Save
5. Test: `npm run dev` → open http://localhost:8090/login
6. Success! 🎉
