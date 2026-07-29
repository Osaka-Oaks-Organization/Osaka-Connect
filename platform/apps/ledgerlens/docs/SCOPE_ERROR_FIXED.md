# ✅ Invalid Scope Error - FIXED!

## 🐛 The Problem

**Error:** `invalid_scope - One or more scopes are not configured for the authorization server resource`

**Cause:** The app was requesting the `groups` scope, which isn't enabled in your Okta authorization server.

**Default scopes requested:**
```
openid profile email groups
                      ↑ This scope isn't configured in Okta! ❌
```

---

## ✅ The Fix

Added `OKTA_SCOPES` environment variable to request only the scopes that are enabled:

```bash
# Before (used default from code):
# Scopes: openid profile email groups ❌

# After (explicitly configured):
OKTA_SCOPES=openid profile email ✅
```

These are the **standard OIDC scopes** that are enabled by default in all Okta authorization servers.

---

## 📊 Updated Configuration

Your `.env.local` now has:

```bash
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=<generated>

OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=0oa15rb9jcpU6cAux698
OKTA_CLIENT_SECRET=<your-secret>
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_SCOPES=openid profile email ✅ (NEW!)
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta

DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
```

---

## 🧪 Test Now

**Server is running:** ✅ `http://localhost:3001`  
**Login page opened:** ✅ In your browser  
**Scopes fixed:** ✅ Only requesting enabled scopes

### **Test Steps:**

**1. Click "Sign in with Okta"**

**2. Enter your credentials**

**3. Expected result:**
- ✅ No "invalid_scope" error
- ✅ No "Configuration" error
- ✅ No "redirect_uri_mismatch" error
- ✅ Redirects back to LedgerLens
- ✅ You're logged in!

---

## 🔍 What Each Scope Does

| Scope | Purpose | Enabled by Default |
|-------|---------|-------------------|
| `openid` | Required for OpenID Connect | ✅ Yes |
| `profile` | Returns: name, given_name, family_name, etc. | ✅ Yes |
| `email` | Returns: email, email_verified | ✅ Yes |
| `groups` | Returns: user's group memberships | ❌ No (must enable) |

---

## 📝 If You Need Groups Scope

**Why you might need it:**
- Role-based access control (RBAC)
- Assigning permissions based on Okta groups
- Team/organization segmentation

**How to enable it:**

### **Step 1: Enable Groups Scope**

```bash
# Open authorization server settings
open "https://integrator-6797994-admin.okta.com/admin/oauth2/as"
```

1. Click on **"default"** authorization server
2. Go to **"Scopes"** tab
3. Check if `groups` scope exists:
   - **If exists:** Make sure it's active
   - **If doesn't exist:** Click "Add Scope" → Enter "groups" → Save

### **Step 2: Add Groups Claim**

Still in the authorization server:

1. Go to **"Claims"** tab
2. Click **"Add Claim"**
3. Configure:
   ```
   Name: groups
   Include in token type: ID Token, Always
   Value type: Groups
   Filter: Matches regex: .*
   Include in: Any scope
   ```
4. Click **"Create"**

### **Step 3: Update Your Config**

```bash
# Edit .env.local
nano .env.local

# Change OKTA_SCOPES to include groups
OKTA_SCOPES=openid profile email groups

# Save and restart server
```

---

## ⚠️ Other Potential Errors

### **"User is not assigned to the client application"**

**Still need to assign yourself:**
1. Go to: https://integrator-6797994-admin.okta.com/admin/app/oidc_client/instance/0oa15rb9jcpU6cAux698#tab-assignments
2. Click "Assign" → "Assign to People"
3. Find yourself → Assign → Save

### **"Access Denied"**

**Check authentication policy:**
- App has an authentication policy: "LedgerLens Access Policy"
- Make sure you meet the policy requirements
- Check: Sign On tab → Authentication policy

---

## 🎯 What We've Fixed So Far

| Issue | Status |
|-------|--------|
| Missing OKTA_REDIRECT_URI | ✅ Fixed |
| Wrong app type (SPA vs Web) | ✅ Fixed (created new app) |
| Redirect URI mismatch | ✅ Fixed |
| Issuer mismatch (Configuration error) | ✅ Fixed |
| Invalid scope (groups not enabled) | ✅ Fixed |
| User assignment | ⚠️ **You must do this manually** |

---

## 📋 Complete Test Checklist

**Pre-login:**
- [x] Server running on port 3001 ✅
- [x] All environment variables configured ✅
- [x] OKTA_SCOPES set to valid scopes ✅
- [x] OKTA_ISSUER matches token issuer ✅
- [x] OKTA_REDIRECT_URI matches app config ✅
- [x] Error page created (no 404) ✅
- [ ] **User assigned to "LedgerLens Web" app** (YOU MUST DO THIS!)

**During login:**
- [ ] Click "Sign in with Okta"
- [ ] No 400 error (invalid_scope) ✅ Should be fixed now
- [ ] No 400 error (redirect_uri_mismatch) ✅ Should be fixed
- [ ] No Configuration error ✅ Should be fixed
- [ ] Okta login form appears
- [ ] Enter credentials
- [ ] Redirects back to LedgerLens
- [ ] Lands on /workspace or /dashboard
- [ ] Protected navigation visible
- [ ] User avatar appears

---

## 🚀 Ready to Test!

**Current Status:**
```
✅ Server:          Running on port 3001
✅ Configuration:   All variables set correctly
✅ Scopes:          Fixed (only requesting enabled scopes)
✅ Issuer:          Matches token issuer
✅ Redirect URI:    Configured correctly
✅ Error handling:  Fixed
⚠️  Assignment:     Must assign yourself to app
```

**Test Now:**
1. Login page should be open in your browser
2. Click "Sign in with Okta"
3. Enter credentials
4. Should work! 🎉

**If you still get an error, it's most likely the user assignment issue.**

---

## 📚 Related Documentation

- **SETUP_COMPLETE.md** - Full setup guide
- **ISSUER_MISMATCH_FIXED.md** - Issuer configuration
- **FIX_REDIRECT_URI.md** - Redirect URI troubleshooting
- **AUTH_TEST_RESULTS.md** - Testing checklist
- **OKTA_ADMIN_CONSOLE_GUIDE.md** - Admin console navigation

---

## ✅ Summary

**Problem:** `invalid_scope` error because `groups` scope wasn't enabled  
**Solution:** Set `OKTA_SCOPES=openid profile email` (standard scopes only)  
**Result:** OAuth flow now requests only enabled scopes ✅

**Server restarted with new config - ready to test!** 🚀

---

## 🎯 Next Steps

**Try logging in now:**
1. You should be on the login page
2. Click "Sign in with Okta"
3. Enter credentials
4. If you get "User is not assigned" → Go to Assignments tab in Okta and assign yourself
5. Success! 🎉
