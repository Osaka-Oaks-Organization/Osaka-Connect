# 🚨 FIX OKTA 400 ERROR: Policy Evaluation Failed

## Error Details
```
400 Bad Request
Your request resulted in an error. Policy evaluation failed for this request, 
please check the policy configurations.

Identity Provider: Unknown, Error Code: access_denied
```

---

## 🔍 Root Cause

Your Okta CLI **API token has expired** (HTTP 401). This prevents us from checking if you're assigned to the app.

**The 400 error means:**
1. ❌ Your user account is **NOT assigned** to app `0oa14pikj76Hfj5gS698`
2. ❌ OR the app's authentication policy is denying access

---

## ✅ SOLUTION: Create New API Token & Assign User

### **Step 1: Generate New Okta API Token**

1. **Go to Okta Admin Console:**
   ```
   https://integrator-6797994.okta.com/admin/access/api/tokens
   ```

2. **Click "Create token"**
   - Name: `okta-cli-veterans-app`
   - Click **"Create"**

3. **Copy the token** (it only shows once!)

4. **Update Okta CLI config:**
   ```bash
   # Edit the config file
   nano ~/.okta/okta.yaml
   ```

   Replace the token:
   ```yaml
   okta:
     client:
       orgUrl: 'https://integrator-6797994.okta.com'
       token: YOUR_NEW_TOKEN_HERE
   ```

   Save and exit (Ctrl+X, then Y)

---

### **Step 2: Assign Your User to the App**

#### **Option A: Using Okta Admin Console (Recommended)**

1. **Go to Applications:**
   ```
   https://integrator-6797994.okta.com/admin/apps/active
   ```

2. **Find your app:**
   - Search for app ID: `0oa14pikj76Hfj5gS698`
   - OR search for "VeteransConnect" or "Veterans"

3. **Click the app name**

4. **Go to "Assignments" tab**

5. **Click "Assign" → "Assign to People"**

6. **Find your user:**
   - Search: `jarrel.spiller@osakaoaks.org`
   - Click **"Assign"**
   - Click **"Save and Go Back"**
   - Click **"Done"**

#### **Option B: Using Okta CLI (After Token Update)**

```bash
# Verify new token works
okta apps config --app=0oa14pikj76Hfj5gS698

# Assign your user
okta apps assign --app=0oa14pikj76Hfj5gS698 \
  --username=jarrel.spiller@osakaoaks.org
```

---

### **Step 3: Verify App Configuration**

Check that your redirect URI matches:

1. **In Okta Admin Console:**
   ```
   https://integrator-6797994.okta.com/admin/app/oidc_client/instance/0oa14pikj76Hfj5gS698
   ```

2. **Go to "Sign On" tab**

3. **Verify "Sign-in redirect URIs":**
   ```
   http://localhost:8090/login/callback
   http://localhost:3000/login/callback
   ```

4. **If missing, add it:**
   - Click "Edit"
   - Add the URI
   - Save

---

### **Step 4: Check Authentication Policy**

1. **In app settings, go to "Sign On" tab**

2. **Scroll to "Sign On Policy"**

3. **Click the policy name** (usually "Default Policy")

4. **Check the rules:**
   - Must have at least one rule that allows access
   - Rule should NOT have restrictive conditions (IP, device, etc.)

5. **If too restrictive:**
   - Edit the rule
   - Change conditions to allow your IP/location
   - OR create a new rule for development

---

## 🧪 Test After Fixing

### **1. Verify CLI Token Works:**
```bash
okta apps config --app=0oa14pikj76Hfj5gS698
```

Should show app details, not 401 error.

### **2. Verify User Assignment:**
```bash
# Check if you're assigned
okta apps config --app=0oa14pikj76Hfj5gS698 | grep -i assign
```

### **3. Test Login Flow:**
```bash
# Start dev server
npm run dev

# Open browser
open http://localhost:8090/

# Click "Request a Consultation" or go to:
open http://localhost:8090/login
```

Should redirect to Okta → authenticate → redirect back **without** 400 error.

---

## 🔍 Debugging Commands

### **Check Current Config:**
```bash
# Your .env.local
grep VITE_OKTA .env.local

# Okta CLI config
cat ~/.okta/okta.yaml

# Test API token
okta apps config --app=0oa14pikj76Hfj5gS698 --verbose
```

### **Expected Output:**
```
VITE_OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
VITE_OKTA_CLIENT_ID=0oa14pikj76Hfj5gS698
```

---

## 📋 Quick Checklist

- [ ] New API token created
- [ ] `~/.okta/okta.yaml` updated with new token
- [ ] CLI command works (no 401 error)
- [ ] User assigned to app `0oa14pikj76Hfj5gS698`
- [ ] Redirect URI includes `http://localhost:8090/login/callback`
- [ ] Authentication policy allows access
- [ ] Test login flow works

---

## ⚠️ Common Issues

### **Issue 1: Token Expired**
**Error:** `HTTP 401, Okta E0000011 (Invalid token provided)`

**Fix:** Create new API token (Step 1 above)

### **Issue 2: User Not Assigned**
**Error:** `400 Bad Request - Policy evaluation failed`

**Fix:** Assign user to app (Step 2 above)

### **Issue 3: Wrong Redirect URI**
**Error:** `400 Bad Request - redirect_uri mismatch`

**Fix:** Add correct redirect URI (Step 3 above)

### **Issue 4: Policy Denies Access**
**Error:** `400 Bad Request - access_denied`

**Fix:** Check authentication policy (Step 4 above)

---

## 🚀 Next Steps After Fix

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **Test login at:**
   ```
   http://localhost:8090/login
   ```

3. **Should see:**
   - Redirect to Okta login
   - Enter credentials
   - Redirect back to app
   - **Success!** 🎉

---

## 📞 Need Help?

If still not working after these steps:

1. **Check Okta system log:**
   ```
   https://integrator-6797994.okta.com/reports/system-log
   ```
   Filter by your user and app to see detailed error messages.

2. **Run verbose CLI:**
   ```bash
   okta apps config --app=0oa14pikj76Hfj5gS698 --verbose
   ```

3. **Check browser network tab:**
   - Open DevTools → Network
   - Try login again
   - Look for `/authorize` request
   - Check response details

---

**Current Status:**
- ✅ Client ID: `0oa14pikj76Hfj5gS698`
- ✅ Issuer: `https://integrator-6797994.okta.com/oauth2/default`
- ❌ API Token: **EXPIRED** (needs regeneration)
- ❓ User Assignment: **UNKNOWN** (check after token fix)

**Priority:** Generate new API token, then verify user assignment.
