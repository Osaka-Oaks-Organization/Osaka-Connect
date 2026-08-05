# 🔧 Okta VeteranConnect CLI Setup

## Step-by-Step Instructions

### **STEP 1: Create Okta API Token**

1. **Open Okta Admin Console:**
   ```
   https://integrator-6797994.okta.com/admin/access/api/tokens
   ```

2. **Click "Create token"**

3. **Token Name:** `VeteranConnect CLI`

4. **Click "Create"**

5. **COPY THE TOKEN** (it only shows once!)
   - Keep it safe temporarily
   - You'll paste it in Step 2

---

### **STEP 2: Login with Okta CLI**

```bash
okta login
```

**Prompts:**
1. `Overwrite configuration file? [Y/n]` → Type **Y**
2. `Okta Org URL:` → Should show `https://integrator-6797994.okta.com` → Press **Enter**
3. `API Token:` → **PASTE your new token** → Press **Enter**

**Expected Output:**
```
New Okta Account created, configuration has been written to: /Users/jarrel/.okta/okta.yaml
```

---

### **STEP 3: Verify CLI Works**

```bash
okta apps config --app=0oa14pikj76Hfj5gS698
```

**Expected Output:**
Should show app details (NOT a 401 error):
```
Client ID: 0oa14pikj76Hfj5gS698
...
```

---

### **STEP 4: Inspect Configuration**

#### **A. Check User Assignment**

```bash
# Try to view app assignments
okta apps config --app=0oa14pikj76Hfj5gS698 | grep -i user
```

**Manual Check in Admin Console:**
1. Go to: https://integrator-6797994.okta.com/admin/apps/active
2. Search: `0oa14pikj76Hfj5gS698`
3. Click the app → **"Assignments" tab**
4. **Check if `jarrel.spiller@osakaoaks.org` is listed**

**If NOT assigned:**
```bash
# Assign yourself
okta apps assign --app=0oa14pikj76Hfj5gS698 \
  --username=jarrel.spiller@osakaoaks.org
```

OR in Admin Console:
- Click **"Assign" → "Assign to People"**
- Find your user → Click **"Assign"**
- Click **"Save and Go Back" → "Done"**

---

#### **B. Check Group Assignment** (if applicable)

**In Admin Console:**
1. Go to app → **"Assignments" tab**
2. Check **"Groups"** section
3. If you're using groups, verify your user is in the assigned group

**Check your groups:**
```bash
# In Admin Console:
# Directory → Groups → find "VeteranConnect Admins" or similar
# Click group → "People" tab → verify you're a member
```

---

#### **C. Check Authentication Policy**

**In Admin Console:**
1. Go to app: https://integrator-6797994.okta.com/admin/app/oidc_client/instance/0oa14pikj76Hfj5gS698
2. Click **"Sign On" tab**
3. Scroll to **"Sign On Policy"** section
4. Click the policy name (e.g., "Default Policy")

**Verify:**
- ✅ At least one rule is **Active**
- ✅ Rule allows access (not too restrictive)
- ✅ No IP/location/device restrictions blocking you

**If too restrictive:**
- Edit rule → loosen conditions
- OR create new rule for development

---

#### **D. Check Redirect URI**

**In Admin Console:**
1. Go to app → **"General" tab** → scroll to **"General Settings"**
2. Find **"Sign-in redirect URIs"**

**Must include:**
```
http://localhost:8090/login/callback
```

**If missing:**
- Click **"Edit"**
- Add the URI
- Click **"Save"**

---

### **STEP 5: Test Login Flow**

```bash
# Start dev server
npm run dev

# Open browser
open http://localhost:8090/login
```

**Expected Flow:**
1. Click "Request a Consultation" or go to `/login`
2. Redirect to Okta login page
3. Enter credentials
4. Redirect back to `http://localhost:8090/login/callback`
5. **Success!** No 400 error

---

## 🧪 Verification Checklist

Run these commands to verify everything:

```bash
# 1. CLI is authenticated
okta apps config --app=0oa14pikj76Hfj5gS698

# 2. Check .env.local has correct values
grep VITE_OKTA .env.local

# 3. Check Okta CLI config
cat ~/.okta/okta.yaml
```

**Expected .env.local:**
```
VITE_OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
VITE_OKTA_CLIENT_ID=0oa14pikj76Hfj5gS698
```

**Expected okta.yaml:**
```yaml
okta:
  client:
    orgUrl: 'https://integrator-6797994.okta.com'
    token: YOUR_NEW_TOKEN_HERE
```

---

## 📋 Configuration Checklist

- [ ] New API token created (name: "VeteranConnect CLI")
- [ ] `okta login` completed successfully
- [ ] `okta apps config` works (no 401 error)
- [ ] User `jarrel.spiller@osakaoaks.org` assigned to app
- [ ] Authentication policy allows access
- [ ] Redirect URI includes `http://localhost:8090/login/callback`
- [ ] `.env.local` has correct VITE_OKTA values
- [ ] Test login flow works (no 400 error)

---

## 🚨 Troubleshooting

### Error: `HTTP 401 - Invalid token`
**Fix:** Token expired or wrong. Create new token and run `okta login` again.

### Error: `400 - Policy evaluation failed`
**Fix:** User not assigned OR policy blocking. Check Steps 4A and 4C.

### Error: `400 - redirect_uri mismatch`
**Fix:** Add `http://localhost:8090/login/callback` to app's redirect URIs (Step 4D).

### Error: `access_denied`
**Fix:** Check authentication policy (Step 4C). May be too restrictive.

---

## 🎯 Quick Reference

**Your App Details:**
- **App ID:** `0oa14pikj76Hfj5gS698`
- **Okta Org:** `https://integrator-6797994.okta.com`
- **Issuer:** `https://integrator-6797994.okta.com/oauth2/default`
- **User:** `jarrel.spiller@osakaoaks.org`
- **Redirect URI:** `http://localhost:8090/login/callback`

**Important URLs:**
- **API Tokens:** https://integrator-6797994.okta.com/admin/access/api/tokens
- **Applications:** https://integrator-6797994.okta.com/admin/apps/active
- **Your App:** https://integrator-6797994.okta.com/admin/app/oidc_client/instance/0oa14pikj76Hfj5gS698
- **System Log:** https://integrator-6797994.okta.com/reports/system-log

---

**Status After Setup:**
- ✅ CLI authenticated with new token
- ✅ User assigned to app
- ✅ Redirect URI configured
- ✅ Policy allows access
- ✅ Login flow works!

🚀 **Ready to develop!**
