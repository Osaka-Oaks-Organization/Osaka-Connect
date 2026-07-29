# 🎛️ Okta Admin Console Configuration Guide

## 📍 You Are Here: Sign On Tab

Based on your screenshot, you're viewing:
- **App:** LedgerLens
- **Client ID:** 0oa14t502f2DZLSuu698
- **Status:** Active ✅
- **Tab:** Sign On (token credentials and authentication policy)

---

## 🔑 Get Client Secret (Most Important!)

### **Step 1: Go to General Tab**

Click the **"General"** tab (first tab after overview)

### **Step 2: Scroll to Client Credentials**

Look for a section called **"Client Credentials"** which should show:
```
Client ID: 0oa14t502f2DZLSuu698
Client authentication: [value here]
```

**If it says "None":**
- Click **Edit**
- Change **Client authentication** to **"Client secret"**
- Save

**If it shows "Client secret":**
- You'll see a section to view/copy the secret
- Click **"Show"** or similar button
- **Copy the entire secret**

---

## 🔧 Check/Fix Redirect URIs

### **In General Tab:**

Scroll to **"Sign-in redirect URIs"** section

**Should have:**
```
✅ http://localhost:3001/api/auth/callback/okta
```

**Should NOT have (remove these if present):**
```
❌ http://localhost:3000/login/oauth2/code/okta
❌ http://localhost:8080,
❌ http://localhost:5173/login/callback
```

**Also check "Sign-out redirect URIs":**
```
✅ http://localhost:3001
```

---

## 📋 Using Okta CLI to Get Info

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Check if logged in
okta org get

# View app configuration
okta apps config --app=0oa14t502f2DZLSuu698
```

**CLI Output Will Show:**
```
Name:          LedgerLens
Client Id:     0oa14t502f2DZLSuu698
Issuer:        https://integrator-6797994.okta.com/oauth2/default
```

**Note:** CLI won't show the client secret for security. You must get it from the web console.

---

## ✅ Add to Your Codebase

### **Step 1: Get Values from Admin Console**

From the tabs you see:

**General Tab:**
- Client ID: `0oa14t502f2DZLSuu698` ✅ (you have this)
- Client Secret: `[copy from Client Credentials section]` ⚠️ (need this!)
- Grant types: Should include "Authorization Code"
- Redirect URIs: Should include `http://localhost:3001/api/auth/callback/okta`

**Sign On Tab (where you are now):**
- Issuer: Dynamic or `https://integrator-6797994.okta.com/oauth2/default`
- Token claims: (optional, custom claims for app_permissions, app_role, etc.)

### **Step 2: Update .env.local**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Edit .env.local
nano .env.local
```

**Complete configuration:**
```bash
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=Ipb//IiASGLNZsnmUNjglUf72EEZCX+uoGZ5VJXBeaA=

# Okta Configuration (Osaka Oaks)
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=0oa14t502f2DZLSuu698
OKTA_CLIENT_SECRET=<paste-from-general-tab-client-credentials>
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
```

---

## 🎯 Step-by-Step: What to Click

### **From Your Current Screen (Sign On tab):**

**1. Click "General" tab** (top of the page, first tab)

**2. Scroll down to find these sections:**

#### **Application Section**
```
Application type: [check if it's "Web Application" or "Single Page App"]
```
- If "Single Page App" → Click Edit → Change to "Web Application"

#### **Client Credentials Section**
```
Client ID: 0oa14t502f2DZLSuu698
Client authentication: [check value]
```
- If "None" → Click Edit → Change to "Client secret"
- If "Client secret" → Look for secret field → Click "Show" → Copy it

#### **Sign-in redirect URIs Section**
```
List of URIs...
```
- Click Edit
- Remove wrong URIs (port 3000, 8080, 5173)
- Add: `http://localhost:3001/api/auth/callback/okta`
- Save

#### **Sign-out redirect URIs Section**
```
List of URIs...
```
- Click Edit
- Add: `http://localhost:3001`
- Save

**3. Copy the Client Secret**

**4. Paste it into .env.local** (replace placeholder)

---

## 🔍 Verification with CLI

After updating .env.local, verify everything:

```bash
# Check Okta app config
okta apps config --app=0oa14t502f2DZLSuu698

# Should show:
# Name:          LedgerLens
# Client Id:     0oa14t502f2DZLSuu698
# Issuer:        https://integrator-6797994.okta.com/oauth2/default

# Check your .env.local
cat .env.local | grep OKTA

# Should show all OKTA_* variables with real values (no placeholders)
```

---

## 🧪 Test the Configuration

```bash
# Start dev server
pnpm dev

# In another terminal, check if env vars loaded
curl http://localhost:3001/api/health 2>/dev/null || echo "Server starting..."

# Open login page
open http://localhost:3001/login

# Click "Sign in with Okta"
# Should redirect to: https://login.osakaoaks.org
# After login, should redirect back to: http://localhost:3001
```

---

## 📊 What Each Tab Shows

### **General Tab** (MOST IMPORTANT)
- ✅ Client ID
- ✅ Client Secret
- ✅ Redirect URIs
- ✅ Application type
- ✅ Grant types

### **Sign On Tab** (Where you are now)
- Token credentials
- Issuer configuration
- Token claims
- Authentication policy

### **Assignments Tab**
- Who can access the app
- User/group assignments

### **Okta API Scopes Tab**
- API access permissions

---

## 🚨 Common Issues

### Issue: "Can't find Client Secret"

**Cause:** App is configured as Single Page App (SPA)

**Solution:**
1. General tab → Edit
2. Change Application type to "Web Application"
3. Change Client authentication to "Client secret"
4. Save
5. Now Client Secret will appear

### Issue: "Client Secret shows but can't copy"

**Solution:**
- Look for "Show" or "Reveal" button
- Click it to display the secret
- Copy the entire value (usually long alphanumeric string)

### Issue: "Redirect URI mismatch error"

**Solution:**
- General tab → Sign-in redirect URIs
- Must exactly match: `http://localhost:3001/api/auth/callback/okta`
- No trailing slash
- Correct port (3001)
- Correct path

---

## 📝 Quick Checklist

**In Okta Admin Console:**
- [ ] General tab opened
- [ ] Application type: "Web Application" (not SPA)
- [ ] Client authentication: "Client secret" (not None)
- [ ] Client Secret copied
- [ ] Sign-in redirect URI: `http://localhost:3001/api/auth/callback/okta`
- [ ] Sign-out redirect URI: `http://localhost:3001`

**In Your Codebase:**
- [ ] .env.local has OKTA_CLIENT_SECRET (real value, not placeholder)
- [ ] .env.local has OKTA_REDIRECT_URI
- [ ] All OKTA_* variables set
- [ ] No placeholders remaining

**Testing:**
- [ ] Dev server starts without env errors
- [ ] Can access /login page
- [ ] "Sign in with Okta" button works
- [ ] Redirects to Okta login
- [ ] Redirects back after login

---

## 🎯 Next Action: Click "General" Tab

**Right now:**
1. Click the **"General"** tab at the top
2. Scroll to **"Client Credentials"** section
3. Find and copy the **Client Secret**
4. Come back and I'll help you update .env.local

---

## 💡 Pro Tip

If you want to use CLI to check app details:

```bash
# Get current org
okta org get

# View app config (won't show secret)
okta apps config --app=0oa14t502f2DZLSuu698

# List all apps (to verify it exists)
okta apps list | grep -i ledgerlens
```

But **you must use the web console** to get the Client Secret!

---

**Navigate to General tab → Find Client Credentials → Copy Secret → Update .env.local** 🔑
