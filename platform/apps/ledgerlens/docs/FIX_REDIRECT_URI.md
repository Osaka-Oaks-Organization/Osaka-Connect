# 🔧 Fix Redirect URI Mismatch

## 🚨 Current Error

```
400 Bad Request
The 'redirect_uri' parameter must be a Login redirect URI in the client app settings
```

**What this means:** Your Okta app doesn't have the correct redirect URI configured.

---

## ✅ Quick Fix (5 minutes)

### **Step 1: Open Okta Admin Console**

I've opened it for you, or click this link:
```
https://integrator-6797994-admin.okta.com/admin/app/oidc_client/instance/0oa14t502f2DZLSuu698#tab-general
```

### **Step 2: Scroll to "Sign-in redirect URIs"**

Look for a section that says:
```
Sign-in redirect URIs
──────────────────────
[List of current URIs]
```

**You'll probably see wrong URIs like:**
- `http://localhost:3000/login/oauth2/code/okta` ❌ (wrong port & path)
- `http://localhost:8080,` ❌ (wrong port, has comma)
- `http://localhost:5173/login/callback` ❌ (wrong port & path)

### **Step 3: Click "Edit" Button**

Near the General Settings section, click the **"Edit"** button.

### **Step 4: Add the Correct URI**

**Add this exact URI:**
```
http://localhost:3001/api/auth/callback/okta
```

**IMPORTANT:**
- ✅ Port: `3001` (not 3000, 8080, or 5173)
- ✅ Path: `/api/auth/callback/okta` (NextAuth standard)
- ✅ No trailing slash
- ✅ Exact match required

**You can keep the old URIs or remove them** - they won't hurt anything, but you must add this new one.

### **Step 5: Add Sign-out URI**

Scroll to **"Sign-out redirect URIs"** section.

**Add this:**
```
http://localhost:3001
```

### **Step 6: Save Changes**

Click the **"Save"** button at the bottom.

---

## 🔍 What Your Configuration Should Look Like

### **In Okta Admin Console (General Tab):**

```
Application type: Web Application ✅

Client authentication: Client secret ✅

Sign-in redirect URIs:
✅ http://localhost:3001/api/auth/callback/okta
   (old ones can stay but aren't needed)

Sign-out redirect URIs:
✅ http://localhost:3001

Grant types:
✅ Authorization Code
✅ Refresh Token (optional)
```

### **In Your .env.local:**

```bash
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta ✅
```

**They must match EXACTLY!**

---

## 🧪 Test Again After Saving

```bash
# Server should still be running on port 3001
# If not, restart:
pnpm dev

# Open login page
open http://localhost:3001/login

# Click "Sign in with Okta"
# Should work now! ✅
```

---

## 📋 Verification Checklist

**Before clicking "Sign in with Okta" again:**

- [ ] Opened Okta admin console (General tab)
- [ ] Clicked "Edit" in General Settings
- [ ] Added: `http://localhost:3001/api/auth/callback/okta` to Sign-in redirect URIs
- [ ] Added: `http://localhost:3001` to Sign-out redirect URIs
- [ ] Clicked "Save"
- [ ] Changes saved successfully (green checkmark or success message)

**Now test:**
- [ ] Go to http://localhost:3001/login
- [ ] Click "Sign in with Okta"
- [ ] Should redirect to Okta (no 400 error)
- [ ] Enter credentials
- [ ] Should redirect back to LedgerLens
- [ ] Should be logged in!

---

## 🎯 Visual Guide

### **What to Look For in Admin Console:**

```
┌─────────────────────────────────────────────────┐
│ General Settings                          [Edit]│
├─────────────────────────────────────────────────┤
│                                                 │
│ Application type: Web Application               │
│                                                 │
│ Sign-in redirect URIs:                          │
│  ┌───────────────────────────────────────────┐ │
│  │ http://localhost:3001/api/auth/callback/  │ │ ← ADD THIS!
│  │ okta                                      │ │
│  └───────────────────────────────────────────┘ │
│  [+ Add URI]                                    │
│                                                 │
│ Sign-out redirect URIs:                         │
│  ┌───────────────────────────────────────────┐ │
│  │ http://localhost:3001                     │ │ ← ADD THIS!
│  └───────────────────────────────────────────┘ │
│  [+ Add URI]                                    │
│                                                 │
│                                          [Save] │ ← CLICK THIS!
└─────────────────────────────────────────────────┘
```

---

## 🐛 Common Mistakes to Avoid

### **❌ Wrong Port**
```
http://localhost:3000/api/auth/callback/okta  ❌ (port 3000)
http://localhost:8080/api/auth/callback/okta  ❌ (port 8080)
```

### **❌ Wrong Path**
```
http://localhost:3001/login/oauth2/code/okta   ❌ (Spring Boot path)
http://localhost:3001/login/callback           ❌ (generic path)
http://localhost:3001/api/auth/callback        ❌ (missing /okta)
```

### **❌ Trailing Slash**
```
http://localhost:3001/api/auth/callback/okta/  ❌ (has trailing /)
```

### **✅ Correct**
```
http://localhost:3001/api/auth/callback/okta   ✅ PERFECT!
```

---

## 🔍 Debugging: Compare Both Sides

### **Your .env.local says:**
```bash
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
```

### **Okta admin console must have:**
```
Sign-in redirect URIs:
http://localhost:3001/api/auth/callback/okta
```

**They MUST match character-for-character!**

---

## 📊 Why This Happens

When you click "Sign in with Okta":

1. **Your app sends:** "After login, redirect back to `http://localhost:3001/api/auth/callback/okta`"
2. **Okta checks:** "Is this URI in my allowed list?"
3. **If NO:** Returns 400 error ❌
4. **If YES:** Proceeds with login ✅

**Currently:** Okta's allowed list doesn't include this URI, so it rejects the request.

**After fix:** Okta will recognize the URI and allow the redirect.

---

## 🚀 After Fixing - Complete Test

```bash
# 1. Make sure changes are saved in Okta
# 2. Refresh your browser (or go back to login page)
open http://localhost:3001/login

# 3. Click "Sign in with Okta"
# Expected: Redirects to Okta login (no 400 error)

# 4. Enter your credentials
# Expected: Redirects back to http://localhost:3001

# 5. Should land on /workspace or /dashboard
# Expected: You're logged in! Protected navigation visible.
```

---

## ✅ Success Criteria

**You'll know it worked when:**
1. ✅ No 400 error after clicking "Sign in with Okta"
2. ✅ Okta login form appears
3. ✅ After entering credentials, redirects back to LedgerLens
4. ✅ Landing on /workspace or /dashboard
5. ✅ User avatar appears in top right
6. ✅ Can access protected pages

---

## 📞 If Still Not Working

### **Double-check these:**

```bash
# 1. URI in .env.local
grep OKTA_REDIRECT_URI .env.local
# Must output: OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta

# 2. Dev server restarted (if you changed .env.local)
pnpm dev

# 3. Okta changes saved (green checkmark in admin console)

# 4. No typos in URI (copy-paste recommended)
```

### **Still getting 400?**
- Clear browser cache
- Try incognito/private window
- Wait 30 seconds for Okta to propagate changes
- Double-check spelling in Okta admin console

---

## 🎯 Summary

**Problem:** Okta app missing redirect URI  
**Solution:** Add `http://localhost:3001/api/auth/callback/okta` in admin console  
**Where:** General tab → Sign-in redirect URIs → Add URI → Save  
**Time:** 2 minutes  

**Go fix it now, then test again!** 🚀

---

## 📚 Related Docs

- **OKTA_ADMIN_CONSOLE_GUIDE.md** - Admin console navigation
- **ENV_FIX.md** - Environment setup
- **AUTH_TEST_RESULTS.md** - Testing checklist
