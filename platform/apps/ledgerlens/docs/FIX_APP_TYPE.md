# 🚨 Critical: Fix Okta App Type

## ❌ Current Problem

**LedgerLens is registered as a Single Page App (SPA):**
- ❌ Client authentication: **None** (public client)
- ❌ No client secret (uses PKCE instead)
- ❌ Redirect URIs: Wrong ports (3000, 5173, not 3001)

**NextAuth/Auth.js Okta provider needs:**
- ✅ **Web Application** (confidential client)
- ✅ **Client secret** (for server-side Authorization Code exchange)
- ✅ Redirect URI: `http://localhost:3001/api/auth/callback/okta`

---

## ✅ Solution: Two Options

### **Option A: Change LedgerLens App Type (Recommended)**

Convert the existing SPA to a Web Application.

**Steps:**

1. **Open admin console:**
   ```bash
   open https://integrator-6797994-admin.okta.com/admin/apps/active
   ```

2. **Find LedgerLens app** (Client ID: `0oa14t502f2DZLSuu698`)

3. **Click on the app name**

4. **Check current type:**
   - Look at **General** tab
   - Under **Application type** or **Client authentication**
   - Should currently show: **Single Page App** or **None**

5. **Change to Web Application:**
   - Click **Edit** in General Settings
   - Find **Application type** or **Client Credentials** section
   - Change from "Single Page App" to **"Web Application"**
   - Or change "Client authentication" from "None" to **"Client Secret"**
   - Click **Save**

6. **Fix Redirect URIs:**
   - Still in Edit mode (or click Edit again)
   - **Sign-in redirect URIs:**
     - Keep existing if needed (localhost:3000, 5173, Vercel URLs)
     - Add: `http://localhost:3001/api/auth/callback/okta`
   - **Sign-out redirect URIs:**
     - Add: `http://localhost:3001`
   - Click **Save**

7. **Get Client Secret:**
   - Click **Client Credentials** tab
   - You should now see a **Client Secret** (newly generated)
   - Copy it

---

### **Option B: Create New Web App (Separate)**

Create a dedicated "LedgerLens Web" app for server-side auth.

**Steps:**

1. **Open admin console:**
   ```bash
   open https://integrator-6797994-admin.okta.com/admin/apps/active
   ```

2. **Click "Create App Integration"**

3. **Sign-in method:** OIDC - OpenID Connect

4. **Application type:** **Web Application**

5. **App integration name:** `LedgerLens Web` (or similar)

6. **Grant type:**
   - ✅ Authorization Code
   - ✅ Refresh Token (optional)
   - ❌ Uncheck others

7. **Sign-in redirect URIs:**
   ```
   http://localhost:3001/api/auth/callback/okta
   ```

8. **Sign-out redirect URIs:**
   ```
   http://localhost:3001
   ```

9. **Controlled access:** 
   - Choose who can access (e.g., "Allow everyone in your organization")

10. **Click "Save"**

11. **Copy credentials:**
    - Client ID (new, different from SPA)
    - Client Secret (newly generated)

---

## 🔍 Verify App Type

After making changes, verify the app is correctly configured:

### Check in Admin Console

**Look for these indicators:**

✅ **Web Application:**
- Application type: **Web Application** (not SPA)
- Client authentication: **Client Secret** (not None)
- Has a **Client Secret** in Client Credentials tab
- Grant types: Authorization Code

❌ **SPA (Wrong):**
- Application type: **Single Page App**
- Client authentication: **None**
- No client secret
- Grant types: Authorization Code with PKCE

---

## 📝 Create .env.local (After Fix)

**Only after you've fixed the app type:**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Generate NextAuth secret locally
openssl rand -base64 32
# Copy the output

# Create .env.local
cat > .env.local << 'EOF'
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=<paste-openssl-output-here>

# Okta Configuration (Osaka Oaks)
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=<paste-client-id-from-web-app>
OKTA_CLIENT_SECRET=<paste-client-secret-from-web-app>
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default

# Database (Update with your actual credentials)
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
EOF

# Edit the file to replace placeholders
code .env.local  # or nano .env.local
```

---

## ⚠️ Important Notes

### NextAuth Secret
- **Generate yourself:** `openssl rand -base64 32`
- **Keep it private:** Don't share or commit to git
- **Different for each environment:** Dev, staging, prod should have different secrets

### Database URL
- **Replace placeholders:** `user:password` with your actual Postgres credentials
- **Format:** `postgresql://username:password@host:port/database`
- **Example:** `postgresql://postgres:mypassword@localhost:5432/ledgerlens`

### Client Secret
- **Only exists for Web apps:** SPAs don't have secrets
- **Keep it private:** Server-side only, never expose to browser
- **Regenerate if leaked:** Can regenerate in admin console

---

## 🎯 Current State vs Required State

### Current (Wrong) ❌
```
App Type:     Single Page App (SPA)
Auth:         None (public client, PKCE)
Secret:       ❌ No secret
Redirect:     localhost:3000/login/callback
              localhost:5173/login/callback
              Vercel URLs
Client ID:    0oa14t502f2DZLSuu698
```

### Required (Correct) ✅
```
App Type:     Web Application
Auth:         Client Secret (confidential client)
Secret:       ✅ Generated secret
Redirect:     localhost:3001/api/auth/callback/okta
              (+ keep existing if needed)
Logout:       localhost:3001
Client ID:    Same or new (depending on option chosen)
```

---

## 🧪 After Fixing - Verification

### 1. Check App Type

```bash
# In admin console
Application → LedgerLens → General tab
Should show: "Web Application" or "Client Secret"
```

### 2. Check Client Secret Exists

```bash
# In admin console
Application → LedgerLens → Client Credentials tab
Should show: Client ID and Client Secret (click "Show")
```

### 3. Check Redirect URIs

```bash
# In admin console
Application → LedgerLens → General tab
Sign-in redirect URIs should include:
✅ http://localhost:3001/api/auth/callback/okta

Sign-out redirect URIs should include:
✅ http://localhost:3001
```

### 4. Test .env.local

```bash
cat .env.local

# Should have:
# - NEXTAUTH_SECRET (32+ chars, no placeholder)
# - OKTA_CLIENT_ID (from Web app)
# - OKTA_CLIENT_SECRET (from Web app, no placeholder)
# - DATABASE_URL (actual credentials, no "user:password")
```

### 5. Start Dev Server

```bash
pnpm dev

# Should start without errors
# Should show: Local: http://localhost:3001
```

### 6. Test Login

```bash
open http://localhost:3001/login

# Expected flow:
# 1. Click "Sign in with Okta"
# 2. Redirect to: https://login.osakaoaks.org
# 3. Enter credentials
# 4. Redirect back to: http://localhost:3001
# 5. Successfully logged in
```

---

## 🐛 Troubleshooting

### Error: "The client is not authorized to use this authorization grant type"

**Cause:** App is still SPA or grant types not configured

**Fix:**
1. Admin console → App → General Settings → Edit
2. Change Application type to **Web Application**
3. Ensure **Authorization Code** grant type is enabled
4. Save

### Error: "redirect_uri_mismatch"

**Cause:** Redirect URI not registered in Okta

**Fix:**
1. Admin console → App → General Settings → Edit
2. Add exact URI: `http://localhost:3001/api/auth/callback/okta`
3. No trailing slash
4. Must match exactly
5. Save

### Error: "Invalid client credentials"

**Cause:** Wrong client secret or client ID

**Fix:**
1. Admin console → App → Client Credentials
2. Copy Client Secret again (click "Show")
3. Update .env.local
4. Restart dev server

### No Client Secret Available

**Cause:** App is still configured as SPA

**Fix:**
1. Change app type to Web Application (Option A)
2. Or create new Web app integration (Option B)
3. Web apps generate client secrets automatically

---

## ✅ Action Checklist

Complete these in order:

- [ ] Open Okta admin console
- [ ] Find LedgerLens app (or create new Web app)
- [ ] **Change app type from SPA to Web Application**
- [ ] Verify Client Secret now exists
- [ ] Add redirect URI: `http://localhost:3001/api/auth/callback/okta`
- [ ] Add logout URI: `http://localhost:3001`
- [ ] Copy Client ID
- [ ] Copy Client Secret
- [ ] Generate NextAuth secret: `openssl rand -base64 32`
- [ ] Create .env.local with real values (no placeholders)
- [ ] Update DATABASE_URL with actual Postgres credentials
- [ ] Test: `pnpm dev`
- [ ] Test: Login at http://localhost:3001/login

---

## 🚀 Next Steps

**Do this now:**

1. **Open admin console**
   ```bash
   open https://integrator-6797994-admin.okta.com/admin/apps/active
   ```

2. **Choose your option:**
   - **Option A:** Change LedgerLens to Web Application (easier)
   - **Option B:** Create new "LedgerLens Web" app (cleaner separation)

3. **Let me know when done:**
   - Share the Client ID (safe to share)
   - Don't share the Client Secret (keep it private)
   - I can help verify the configuration

4. **Then we'll create .env.local with correct values**

---

## 📚 Why This Matters

**SPA vs Web Application:**

| Feature | SPA (Current) | Web App (Needed) |
|---------|---------------|------------------|
| **Client Type** | Public | Confidential |
| **Secret** | None (uses PKCE) | Has secret |
| **Token Exchange** | Client-side | Server-side |
| **Use Case** | Browser-only apps | Apps with backend |
| **NextAuth Support** | ❌ No | ✅ Yes |

**NextAuth needs Web Application because:**
- Tokens are exchanged **server-side** (more secure)
- Client secret proves the server's identity to Okta
- Tokens never exposed to browser
- SPA approach (PKCE only) doesn't work with server-side auth

---

**Ready to fix? Open the admin console and change the app type!** 🚀
