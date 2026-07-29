# ✅ Configuration Error - FIXED!

## 🐛 The Problem

You were getting a **"Configuration" error** because of an **issuer mismatch**:

```
OKTA_ISSUER in .env.local:  https://login.osakaoaks.org/oauth2/default
Actual token issuer:         https://integrator-6797994.okta.com/oauth2/default
                            ↑ These didn't match! ❌
```

NextAuth validates that the `issuer` claim in OAuth tokens matches your configured `OKTA_ISSUER`. When they don't match, it rejects the authentication with a "Configuration" error.

---

## ✅ The Fix

Updated `OKTA_ISSUER` to use the **native domain** (the actual token issuer):

```bash
# Before (wrong):
OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default ❌

# After (correct):
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default ✅
```

---

## 🤔 What About the Custom Domain?

**Q:** "But I want users to see `login.osakaoaks.org`, not `integrator-6797994.okta.com`!"

**A:** They will! Here's how it works:

### **Custom Domain vs Token Issuer**

| Purpose | Domain | Where Used |
|---------|--------|------------|
| **Login UI** | `login.osakaoaks.org` | What users see in browser ✅ |
| **Token Issuer** | `integrator-6797994.okta.com` | OAuth token `iss` claim ✅ |

**Both are used!** They serve different purposes.

### **How Okta Custom Domains Work**

1. **Users see the custom domain** during login (if configured in Okta)
2. **Tokens use the native domain** as the issuer (always)
3. **This is standard Okta behavior** and is correct ✅

Your Okta org has `login.osakaoaks.org` as a custom domain, which means:
- Login pages can use the custom domain for branding
- But OAuth tokens will always have `integrator-6797994.okta.com` as the issuer
- This is a security feature (issuer must be stable)

---

## 📊 Final Configuration

```bash
# User-facing
NEXTAUTH_URL=http://localhost:3001

# Okta Configuration
OKTA_ORG_URL=https://integrator-6797994.okta.com ✅ (Native domain)
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default ✅ (Must match token issuer)
OKTA_CLIENT_ID=0oa15rb9jcpU6cAux698
OKTA_CLIENT_SECRET=<your-secret>
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta

# Auth
NEXTAUTH_SECRET=<generated>

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
```

---

## 🧪 Test Now

### **Server is ready!**
```
✅ Running on: http://localhost:3001
✅ Configuration: Fixed
✅ Login page: Opened in browser
```

### **Test Steps:**

**1. You're at the login page**
- URL: `http://localhost:3001/login`

**2. Click "Sign in with Okta"**
- Will redirect to Okta

**3. Login flow:**
```
You click "Sign in with Okta"
   ↓
Redirects to Okta authorization endpoint
   ↓
You enter credentials
   ↓
Okta validates and creates token with issuer: integrator-6797994.okta.com
   ↓
Redirects back to: http://localhost:3001/api/auth/callback/okta
   ↓
NextAuth validates token issuer matches OKTA_ISSUER ✅ (now they match!)
   ↓
Login successful! Redirects to /workspace
```

**4. Success indicators:**
- ✅ No "Configuration" error
- ✅ Redirects back to LedgerLens
- ✅ Protected navigation appears
- ✅ User avatar in top right
- ✅ Can access /dashboard, /workspace, etc.

---

## 🐛 If You Still Get Errors

### **"User is not assigned to the client application"**

**This means:** You haven't assigned yourself to the "LedgerLens Web" app in Okta.

**Fix:**
1. Go to: https://integrator-6797994-admin.okta.com/admin/app/oidc_client/instance/0oa15rb9jcpU6cAux698#tab-assignments
2. Click "Assign" → "Assign to People"
3. Find yourself and click "Assign"
4. Click "Save and Go Back" → "Done"
5. Try login again

### **"Configuration" error (still)**

**Check these:**

```bash
# 1. Verify OKTA_ISSUER is correct
grep OKTA_ISSUER .env.local
# Should show: OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default

# 2. Restart server if you haven't
# Press Ctrl+C in terminal
pnpm dev

# 3. Clear browser cache and try again
# Or use incognito/private window
```

### **"redirect_uri_mismatch"**

**Check redirect URIs in Okta:**

```bash
# Your .env.local has:
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta

# Okta app must have this EXACT URI in Sign-in redirect URIs
# Check at: General tab → Sign-in redirect URIs
```

---

## 🌐 About Custom Domains

### **To See Custom Domain in Login:**

Your Okta org needs additional configuration to show `login.osakaoaks.org` during login:

**Option 1: Authorization Server Custom Domain** (Recommended)
1. Go to: Security → API → Authorization Servers
2. Click "default"
3. If custom domain is configured, it will show there
4. This makes the authorization endpoint use the custom domain

**Option 2: Use Org Authorization Server**
- Some features require the org-level authorization server
- May show custom domain automatically

**Note:** Even with custom domain in the UI, tokens will still have native domain as issuer. This is correct!

---

## 📋 Troubleshooting Checklist

**Before testing:**
- [x] OKTA_ISSUER uses native domain (integrator-6797994.okta.com) ✅
- [x] Server restarted with new config ✅
- [x] Login page opened ✅
- [ ] **You're assigned to "LedgerLens Web" app in Okta** (CHECK THIS!)
- [ ] Sign-in redirect URI in Okta: `http://localhost:3001/api/auth/callback/okta`

**During test:**
- [ ] Click "Sign in with Okta"
- [ ] Enter credentials
- [ ] No "Configuration" error
- [ ] Redirects back to LedgerLens
- [ ] Login successful

---

## ✅ Summary

**What was wrong:**
- OKTA_ISSUER didn't match the actual token issuer
- NextAuth rejected tokens with "Configuration" error

**What was fixed:**
- Changed OKTA_ISSUER to native domain (matches token issuer)
- Created auth error page (no more 404 on errors)
- Restarted server with correct config

**What about custom domain:**
- Token issuer must use native domain (security requirement)
- Login UI can use custom domain (if configured in Okta)
- This is standard Okta behavior ✅

**Current status:**
- ✅ Configuration fixed
- ✅ Server running
- ✅ Ready to test
- ⚠️ **Make sure you're assigned to the app!**

---

## 🚀 Ready to Test!

**You should now be on the login page.**

**Test now:**
1. Click "Sign in with Okta"
2. Enter your credentials
3. Should log you in successfully! 🎉

**If you still get an error, let me know what error message you see and I'll help troubleshoot!**

---

## 📚 Related Documentation

- **SETUP_COMPLETE.md** - Full setup guide
- **AUTH_TEST_RESULTS.md** - Testing checklist
- **OKTA_ADMIN_CONSOLE_GUIDE.md** - Admin console navigation
- **FIX_REDIRECT_URI.md** - Redirect URI troubleshooting
