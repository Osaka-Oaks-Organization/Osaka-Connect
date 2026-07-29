# ⚠️ Critical: Missing Environment Variables

## 🚨 Errors Found

### **1. Missing OKTA_REDIRECT_URI** ❌
Your `.env.local` is missing the `OKTA_REDIRECT_URI` variable that the auth package requires.

### **2. Placeholder Client Secret** ❌
Your `.env.local` still has `OKTA_CLIENT_SECRET=PASTE_YOUR_CLIENT_SECRET_HERE` (not a real secret).

---

## ✅ Quick Fix

### **Step 1: Add OKTA_REDIRECT_URI**

Add this line to your `.env.local`:

```bash
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
```

### **Step 2: Get Real Client Secret**

You need to get the actual client secret from Okta admin console.

**Remember:** Your app is currently configured as SPA (Single Page App) which has **NO client secret**. You must change it to **Web Application** first!

---

## 🔧 Complete Fix Process

### **Option A: Use Web Console (Recommended)**

**1. Open Okta Admin Console:**
```bash
open https://integrator-6797994-admin.okta.com/admin/apps/active
```

**2. Find your LedgerLens app:**
- Look for app with Client ID: `0oa14t502f2DZLSuu698`

**3. Check/Change App Type:**
- Click on the app
- General Settings → Edit
- **Application type:** Change from "Single Page App" to **"Web Application"**
- **Client authentication:** Change from "None" to **"Client Secret"**
- Save

**4. Fix Redirect URIs:**
- Still in Edit mode
- **Sign-in redirect URIs:**
  - Remove: `http://localhost:3000/login/oauth2/code/okta`
  - Remove: `http://localhost:8080,`
  - Add: `http://localhost:3001/api/auth/callback/okta` ✅
- **Sign-out redirect URIs:**
  - Add: `http://localhost:3001` ✅
- Save

**5. Get Client Secret:**
- Click **Client Credentials** tab
- Copy the **Client Secret**

**6. Update .env.local:**
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Edit .env.local
code .env.local  # or nano .env.local
```

**Correct .env.local should look like:**
```bash
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=Ipb//IiASGLNZsnmUNjglUf72EEZCX+uoGZ5VJXBeaA=

OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=0oa14t502f2DZLSuu698
OKTA_CLIENT_SECRET=<paste-actual-secret-here>
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta

DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
```

---

## 📋 Complete .env.local Template

```bash
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=Ipb//IiASGLNZsnmUNjglUf72EEZCX+uoGZ5VJXBeaA=

# Okta Configuration (Osaka Oaks)
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=0oa14t502f2DZLSuu698
OKTA_CLIENT_SECRET=<get-from-okta-admin-console>
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta

# Optional: Okta scopes (default: openid profile email groups)
# OKTA_SCOPES=openid profile email groups

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
```

---

## 🧪 Test After Fix

```bash
# Restart dev server
pnpm dev

# Open browser
open http://localhost:3001/login

# Should work now (no env errors)
```

---

## 🔍 Verify Environment Variables Loaded

Add this temporarily to check:

```typescript
// In any server component or API route
console.log('OKTA_REDIRECT_URI:', process.env.OKTA_REDIRECT_URI);
console.log('OKTA_CLIENT_SECRET exists:', !!process.env.OKTA_CLIENT_SECRET);
```

**Should show:**
```
OKTA_REDIRECT_URI: http://localhost:3001/api/auth/callback/okta
OKTA_CLIENT_SECRET exists: true
```

---

## ⚠️ Important Notes

### **1. App Type Must Be "Web Application"**
- SPA (Single Page App) = No client secret ❌
- Web Application = Has client secret ✅
- NextAuth requires Web Application

### **2. Redirect URI Must Match Exactly**
```
✅ Correct: http://localhost:3001/api/auth/callback/okta
❌ Wrong: http://localhost:3000/api/auth/callback/okta (wrong port)
❌ Wrong: http://localhost:3001/api/auth/callback (missing /okta)
❌ Wrong: http://localhost:3001/login/callback (wrong path)
```

### **3. Required Environment Variables**

**For NextAuth:**
- `NEXTAUTH_URL` - Base URL of app
- `NEXTAUTH_SECRET` - Secret for JWT signing

**For Okta:**
- `OKTA_ORG_URL` - Your Okta org domain
- `OKTA_CLIENT_ID` - From app configuration
- `OKTA_CLIENT_SECRET` - From Web app (not SPA!)
- `OKTA_ISSUER` - OAuth issuer URL
- `OKTA_REDIRECT_URI` - Where Okta redirects after login

---

## 🐛 Common Errors

### Error: "Missing env OKTA_REDIRECT_URI"
**Cause:** Variable not in .env.local  
**Fix:** Add `OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta`

### Error: "Invalid client credentials"
**Cause:** Wrong or placeholder client secret  
**Fix:** Get real secret from Okta admin console

### Error: "redirect_uri_mismatch"
**Cause:** Redirect URI in .env.local doesn't match Okta app config  
**Fix:** Must match exactly in both places

### Error: "Client authentication not enabled"
**Cause:** App is SPA, not Web Application  
**Fix:** Change app type to Web Application in Okta console

---

## 🚀 Quick Commands

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Edit .env.local
nano .env.local

# Add this line:
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta

# Replace placeholder secret with real one
# (Get from Okta admin console)

# Save (Ctrl+O, Enter, Ctrl+X in nano)

# Restart server
pnpm dev
```

---

## ✅ Checklist

Before restarting server:

- [ ] App type changed to **Web Application** (not SPA)
- [ ] Client secret exists in Okta (not "None")
- [ ] Redirect URI in Okta: `http://localhost:3001/api/auth/callback/okta`
- [ ] `.env.local` has `OKTA_REDIRECT_URI`
- [ ] `.env.local` has real `OKTA_CLIENT_SECRET` (not placeholder)
- [ ] All URIs use port **3001** (not 3000 or 8080)

---

## 📚 Related Docs

- **`FIX_APP_TYPE.md`** - How to change SPA to Web Application
- **`FIX_VIA_WEB_CONSOLE.md`** - Detailed Okta console instructions
- **`OSAKA_OAKS_OKTA_SETUP.md`** - Complete setup guide

---

## 🎯 Summary

**Two issues to fix:**
1. ✅ Add `OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta` to .env.local
2. ✅ Replace placeholder client secret with real one from Okta

**After fixing:**
```bash
pnpm dev
open http://localhost:3001/login
```

Should work! 🚀
