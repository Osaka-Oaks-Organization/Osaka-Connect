# 🔒 Session Management - Force Re-Login

## ✅ **Changes Applied**

### **1. Logout Button Added** ✅

- **Location:** Homepage → VeteransConnect section
- **Color:** Red button labeled "Sign Out"
- **Action:** Clears session cookie and forces re-login

### **2. Session Duration Reduced** ✅

- **Before:** 3600 seconds (1 hour)
- **After:** 300 seconds (5 minutes)
- **Effect:** Users must re-login after 5 minutes of inactivity

---

## 🧹 **Clear Existing Session (Right Now)**

### **Method 1: Click Logout Button** (Easiest)

```bash
# Open homepage
open http://localhost:3003/

# Click the red "Sign Out" button
# This clears your session immediately
```

### **Method 2: Clear Browser Cookies** (Manual)

```
1. Open http://localhost:3003/
2. Press F12 (DevTools)
3. Application tab → Cookies → http://localhost:3003
4. Right-click on "vc_session" → Delete
5. Refresh the page
```

### **Method 3: Use Incognito/Private Window**

```bash
# Chrome
open -na "Google Chrome" --args --incognito http://localhost:3003/

# Safari
open -na "Safari" --args --private http://localhost:3003/
```

### **Method 4: CLI Clear Cookies**

```bash
# Clear all browser cookies (nuclear option)
# macOS Chrome:
rm -rf ~/Library/Application\ Support/Google/Chrome/Default/Cookies

# macOS Safari:
rm -rf ~/Library/Cookies/*

# Then restart browser
```

---

## 🔐 **New Authentication Flow**

### **How It Works Now:**

```
1. User opens: http://localhost:3003/
   ├─ If NO session cookie → Shows login buttons
   └─ If session exists → Shows content (but expires in 5 min)

2. Click "Staff — Sign in with Okta"
   ├─ Redirects to Okta login
   └─ Sets session cookie (expires in 5 minutes)

3. After 5 minutes of inactivity:
   ├─ Session expires automatically
   └─ Next protected page visit → Forced to re-login

4. Click "Sign Out" button:
   ├─ Clears session immediately
   └─ Returns to homepage (logged out)
```

---

## 📊 **Session Configuration**

### **Current Settings:**

| Setting              | Value                                       | Location                      |
| -------------------- | ------------------------------------------- | ----------------------------- |
| **Session Duration** | 300 seconds (5 min)                         | `docker-compose.yml:27`       |
| **Cookie Name**      | `vc_session`                                | `src/infra/session.ts:3`      |
| **Cookie Flags**     | HttpOnly, Secure (HTTPS only), SameSite=Lax | `src/infra/session.ts:97-106` |
| **Logout Endpoint**  | `/api/auth/logout`                          | Auto-clears cookie            |

### **Environment Variable:**

```bash
# In docker-compose.yml
SESSION_DURATION_SECONDS=300  # 5 minutes

# To change (in seconds):
# 60 = 1 minute
# 300 = 5 minutes (current)
# 900 = 15 minutes
# 3600 = 1 hour
```

---

## 🎯 **Test the New Behavior**

### **Test 1: Fresh Login (No Cache)**

```bash
# 1. Clear existing session
curl http://localhost:3003/api/auth/logout

# 2. Open homepage
open http://localhost:3003/

# 3. You should see login buttons (not logged in)

# 4. Click "Staff — Sign in with Okta"

# 5. After login, session lasts 5 minutes
```

### **Test 2: Session Expiration**

```bash
# 1. Login via Okta
open http://localhost:3003/api/auth/okta

# 2. After successful login, visit a protected page
open http://localhost:3003/staff

# 3. Wait 6 minutes (session expires after 5 min)

# 4. Try to access protected page again
open http://localhost:3003/staff

# Expected: Redirects to Okta login (session expired)
```

### **Test 3: Manual Logout**

```bash
# 1. Login via Okta
open http://localhost:3003/api/auth/okta

# 2. Return to homepage
open http://localhost:3003/

# 3. Click the red "Sign Out" button

# Expected: Session cleared immediately
```

---

## 🔧 **Adjust Session Duration**

### **Make Sessions Even Shorter (1 minute):**

```bash
# Edit docker-compose.yml
nano docker-compose.yml

# Change line 27 to:
- SESSION_DURATION_SECONDS=60

# Rebuild
docker compose up --build -d
```

### **Make Sessions Longer (15 minutes):**

```bash
# Edit docker-compose.yml
nano docker-compose.yml

# Change line 27 to:
- SESSION_DURATION_SECONDS=900

# Rebuild
docker compose up --build -d
```

### **Using Environment Variable:**

```bash
# Set in your shell (temporary)
export SESSION_DURATION_SECONDS=60

# Restart container
docker compose down
docker compose up -d

# Verify
docker exec veterans-prod printenv SESSION_DURATION_SECONDS
```

---

## 🧪 **Verify Session Behavior**

### **Check Current Session Duration:**

```bash
# Inside container
docker exec veterans-prod printenv SESSION_DURATION_SECONDS

# Expected output: 300
```

### **Check Session Cookie:**

```bash
# Login first
open http://localhost:3003/api/auth/okta

# Then check cookie (DevTools)
# Application → Cookies → vc_session
# Max-Age should show: 300
```

### **Test Session Expiry:**

```bash
#!/bin/bash
echo "Testing session expiration..."

# 1. Login
echo "1. Opening Okta login..."
open http://localhost:3003/api/auth/okta

echo "2. Complete login in browser, then press Enter"
read

# 2. Test protected page
echo "3. Testing protected page (should work)..."
open http://localhost:3003/staff

echo "4. Waiting 6 minutes for session to expire..."
sleep 360

# 3. Test again (should redirect to login)
echo "5. Testing protected page again (should redirect to login)..."
open http://localhost:3003/staff

echo "Done! Check browser - you should be redirected to Okta login."
```

---

## 📋 **Homepage Buttons**

### **Current Buttons:**

```
┌─────────────────────────────────────────────────┐
│  Flagship product — VeteransConnect             │
├─────────────────────────────────────────────────┤
│                                                 │
│  [Veterans — Sign in with Login.gov] (gray)    │
│  [Staff — Sign in with Okta] (blue)            │
│  [Sign Out] (red) ← NEW!                       │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## ⚙️ **Advanced: Disable Session Persistence Entirely**

If you want to require login **every single time** (no session at all):

### **Option A: Set Duration to 0**

```bash
# docker-compose.yml
- SESSION_DURATION_SECONDS=0
```

⚠️ **Warning:** This will break the app because the session cookie is required for authentication flows.

### **Option B: Use Single-Use Tokens**

Requires code changes to implement token-based auth instead of session cookies.

---

## 🔐 **Security Notes**

### **Current Security:**

✅ **HttpOnly** - Cookie not accessible via JavaScript (XSS protection)  
✅ **Secure** - Cookie only sent over HTTPS in production  
✅ **SameSite=Lax** - CSRF protection  
✅ **Short Duration** - 5-minute sessions reduce risk  
✅ **HMAC Signed** - Tampering protection

### **What This Prevents:**

- ✅ Session hijacking (short duration)
- ✅ XSS attacks (httpOnly flag)
- ✅ CSRF attacks (sameSite flag)
- ✅ Cookie tampering (HMAC signature)

---

## 📝 **Summary**

| Feature              | Status                  |
| -------------------- | ----------------------- |
| **Logout Button**    | ✅ Added to homepage    |
| **Session Duration** | ✅ Reduced to 5 minutes |
| **Auto-Expiration**  | ✅ Enabled              |
| **Manual Logout**    | ✅ Available            |
| **Force Re-Login**   | ✅ Working              |

---

## 🚀 **Quick Start**

**To force logout and clear cache right now:**

```bash
# Method 1: Click logout
open http://localhost:3003/
# Click the red "Sign Out" button

# Method 2: CLI logout
curl http://localhost:3003/api/auth/logout

# Method 3: Incognito window
open -na "Google Chrome" --args --incognito http://localhost:3003/
```

**Your changes are LIVE! Test at: http://localhost:3003/** 🎉
