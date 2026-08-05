# ✅ FINAL FIX: Add Redirect URI (30 seconds)

## What You've Already Completed:

✅ **API Token:** Created and configured  
✅ **User Assignment:** You're already assigned to VeteranConnect!  
✅ **OAuth Config:** Your `.env.local` is correct

---

## ❌ The ONLY Missing Piece:

Your dev server runs on **port 8090**, but Okta only knows about **port 5173**.

---

## 🚀 Add Redirect URI (Visual Guide)

### **Step 1: Open App Settings**

Click this link:
```
https://integrator-6797994.okta.com/admin/app/oidc_client/instance/0oa14pikj76Hfj5gS698/#tab-general
```

You'll see the **VeteranConnect** app page.

---

### **Step 2: Click Edit**

Scroll down to find the **"General Settings"** section.

Click the **"Edit"** button (top right of that section).

---

### **Step 3: Find Sign-in Redirect URIs**

Scroll down until you see:

```
Sign-in redirect URIs
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
https://veteranconnect.vercel.app/login/callback
http://localhost:5173/login/callback
https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/okta/callback

[+ Add URI]
```

---

### **Step 4: Add the Missing URI**

Click **"+ Add URI"**

A new text field appears. Type:
```
http://localhost:8090/login/callback
```

**Also add** (for flexibility):
```
http://localhost:3000/login/callback
```

Your list should now look like:
```
Sign-in redirect URIs
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
https://veteranconnect.vercel.app/login/callback
http://localhost:5173/login/callback
http://localhost:8090/login/callback    ← NEW!
http://localhost:3000/login/callback    ← NEW!
https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/okta/callback
```

---

### **Step 5: Save**

Scroll to the bottom of the page.

Click **"Save"** button.

You'll see a green success message: ✅ "Application updated successfully"

---

## 🧪 Test Your Fix

### **1. Start Dev Server:**
```bash
cd /Users/jarrel/Documents/Jarrel-knowleedge-HUB/CODE/osaka-oaks-platform/platform/apps/veterans
npm run dev
```

Expected output:
```
> next dev

   ▲ Next.js 14.2.0
   - Local:        http://localhost:8090
```

---

### **2. Open Login Page:**
```bash
open http://localhost:8090/login
```

OR manually go to: `http://localhost:8090/`

---

### **3. Expected Flow:**

1. **Click** "Request a Consultation" button
2. **Redirects** to Okta login page: `https://integrator-6797994.okta.com/oauth2/default/v1/authorize...`
3. **Enter credentials:**
   - Username: `jarrel.spiller@osakaoaks.org`
   - Password: (your password)
4. **Click** "Sign In"
5. **Redirects back** to: `http://localhost:8090/login/callback?code=...`
6. **Success!** ✅ No more 400 error!

---

## 📊 What Should Happen vs. What Was Happening

### **BEFORE (with 400 error):**
```
Browser → Okta login → Enter credentials → Click "Sign In"
  ↓
Okta checks: "Is http://localhost:8090/login/callback allowed?"
  ↓
❌ NO! Only http://localhost:5173/login/callback is configured
  ↓
🚨 400 Bad Request: "Policy evaluation failed"
```

### **AFTER (with redirect URI added):**
```
Browser → Okta login → Enter credentials → Click "Sign In"
  ↓
Okta checks: "Is http://localhost:8090/login/callback allowed?"
  ↓
✅ YES! It's in the redirect URIs list
  ↓
✅ Redirect back with auth code
  ↓
🎉 Success! You're logged in
```

---

## 🔍 Verify Configuration

After adding the URI, you can verify with the API:

```bash
curl -s -H "Authorization: SSWS 00A6LERUGZiZ6YukpkVhc9sRdCLNs_hztUq_3BU9hG" \
  -H "Accept: application/json" \
  "https://integrator-6797994.okta.com/api/v1/apps/0oa14pikj76Hfj5gS698" \
  | python3 -c "import sys, json; app = json.load(sys.stdin); uris = app['settings']['oauthClient']['redirect_uris']; print('Redirect URIs:'); [print(f'  ✓ {uri}') for uri in uris]"
```

Should output:
```
Redirect URIs:
  ✓ https://veteranconnect.vercel.app/login/callback
  ✓ http://localhost:5173/login/callback
  ✓ http://localhost:8090/login/callback    ← NEW!
  ✓ http://localhost:3000/login/callback    ← NEW!
  ✓ https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/okta/callback
```

---

## 📋 Complete Checklist

- [x] API token created and saved
- [x] User assigned to VeteranConnect app
- [x] `.env.local` has correct OAuth config
- [ ] **Redirect URI added** ← **DO THIS NOW!**
- [ ] Test login flow
- [ ] Celebrate! 🎉

---

## 🎯 Quick Reference

**App Settings URL:**
```
https://integrator-6797994.okta.com/admin/app/oidc_client/instance/0oa14pikj76Hfj5gS698/#tab-general
```

**URIs to Add:**
```
http://localhost:8090/login/callback
http://localhost:3000/login/callback
```

**Test URL:**
```
http://localhost:8090/login
```

---

## 🚨 Troubleshooting

### Still Getting 400 Error?

1. **Check the redirect URI was saved:**
   - Go back to app settings → General tab
   - Verify `http://localhost:8090/login/callback` is in the list

2. **Check your dev server port:**
   ```bash
   # Make sure it's actually running on 8090
   npm run dev
   # Should show: Local: http://localhost:8090
   ```

3. **Clear browser cache:**
   - Hard refresh: Cmd+Shift+R (Mac) or Ctrl+Shift+R (Windows)
   - OR use incognito/private window

4. **Check Okta system log:**
   ```
   https://integrator-6797994.okta.com/reports/system-log
   ```
   Filter by your user and look for any errors

---

## ✅ Success Criteria

After fixing, you should see:

1. **No 400 error** ✅
2. **Redirected back to your app** with a `code` parameter ✅
3. **User authenticated** and can access protected routes ✅

---

**That's it! Just add those two redirect URIs and you're done!** 🚀
