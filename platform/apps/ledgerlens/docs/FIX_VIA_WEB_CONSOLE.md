# 🌐 Fix LedgerLens App Via Web Console

Your Okta CLI doesn't support `apps update` or `apps get` commands.  
**Solution:** Fix the redirect URIs using the web admin console (easier anyway!)

---

## ✅ Your App Details

```
App Name:   LedgerLens
Client ID:  0oa14t502f2DZLSuu698
Issuer:     https://integrator-6797994.okta.com/oauth2/default
Status:     Created (needs redirect URI fix)
```

---

## 🔧 Fix Steps (5 minutes)

### Step 1: Open Admin Console

```bash
open https://integrator-6797994-admin.okta.com/admin/apps/active
```

Or manually navigate to:
- https://integrator-6797994-admin.okta.com/admin
- Click **Applications** → **Applications** in left sidebar

### Step 2: Find LedgerLens App

1. Look for app named **"LedgerLens"**
2. Or search for Client ID: `0oa14t502f2DZLSuu698`
3. Click on the app name

### Step 3: Fix Sign-in Redirect URIs

1. Scroll to **General Settings** section
2. Click **Edit** button (top right of General Settings)
3. Find **Sign-in redirect URIs** section
4. **Remove these incorrect URIs:**
   - ❌ `http://localhost:3000/login/oauth2/code/okta`
   - ❌ `http://localhost:8080,` (if present)
5. **Add correct URI:**
   - ✅ Click **+ Add URI**
   - ✅ Enter: `http://localhost:3001/api/auth/callback/okta`
6. Click **Save** at bottom

### Step 4: Fix Sign-out Redirect URIs

1. Still in **Edit** mode (if you saved, click Edit again)
2. Find **Sign-out redirect URIs** section
3. **Remove incorrect URIs** (if any)
4. **Add correct URI:**
   - ✅ Click **+ Add URI**
   - ✅ Enter: `http://localhost:3001`
5. Click **Save** at bottom

### Step 5: Get Client Secret

1. Still on the LedgerLens app page
2. Click **Client Credentials** tab (near top)
3. You'll see:
   - **Client ID:** `0oa14t502f2DZLSuu698`
   - **Client Secret:** Click **Show** to reveal it
4. **Copy the Client Secret** (you'll need it next)

---

## 🔑 Create .env.local

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Generate NextAuth secret
NEXTAUTH_SECRET=$(openssl rand -base64 32)

# Show the secret
echo "Your NextAuth Secret: $NEXTAUTH_SECRET"
echo ""
echo "Now creating .env.local..."
echo ""

# Create .env.local (you'll need to paste the client secret)
cat > .env.local << EOF
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=${NEXTAUTH_SECRET}

# Okta Configuration (Osaka Oaks)
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=0oa14t502f2DZLSuu698
OKTA_CLIENT_SECRET=PASTE_YOUR_CLIENT_SECRET_HERE
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default

# Database (Update with your connection string)
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
EOF

echo "✅ .env.local created"
echo ""
echo "⚠️  Now edit .env.local and replace:"
echo "   PASTE_YOUR_CLIENT_SECRET_HERE"
echo "   with the Client Secret you copied from Okta admin console"
```

**Or manually create `.env.local`:**

```bash
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=<paste the generated secret>

# Okta Configuration (Osaka Oaks)
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_CLIENT_ID=0oa14t502f2DZLSuu698
OKTA_CLIENT_SECRET=<paste from admin console>
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ledgerlens
```

---

## ✅ Verify Your Configuration

### Check Admin Console

**Sign-in redirect URIs should show:**
```
✅ http://localhost:3001/api/auth/callback/okta
❌ NOT http://localhost:3000/...
❌ NOT http://localhost:8080/...
```

**Sign-out redirect URIs should show:**
```
✅ http://localhost:3001
```

### Check .env.local

```bash
cat .env.local

# Should have:
# - Port 3001 (not 3000 or 8080)
# - Path /api/auth/callback/okta
# - Client secret (not placeholder)
# - NextAuth secret (32 chars)
```

---

## 🧪 Test Your Setup

### 1. Start Dev Server

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

pnpm dev
```

**Should see:**
```
▲ Next.js 14.x.x
- Local:        http://localhost:3001
- Ready in X seconds
```

### 2. Test Login

```bash
# Open login page
open http://localhost:3001/login
```

**Expected flow:**
1. ✅ Page loads with "Sign in with Okta" button
2. ✅ Click button
3. ✅ Redirects to `https://login.osakaoaks.org`
4. ✅ Enter your Okta credentials
5. ✅ Redirects back to `http://localhost:3001`
6. ✅ You're logged in!

### 3. Check for Errors

**If login fails, check:**

**Browser console:**
```bash
# Right-click → Inspect → Console tab
# Look for errors
```

**Terminal (where pnpm dev is running):**
```bash
# Look for Okta-related errors
# Common issues:
# - Wrong client secret
# - Wrong redirect URI
# - Database connection issue
```

**Check environment variables loaded:**
```typescript
// In your app code, temporarily log:
console.log('OKTA_CLIENT_ID:', process.env.OKTA_CLIENT_ID)
console.log('OKTA_ISSUER:', process.env.OKTA_ISSUER)
// Never log CLIENT_SECRET in production!
```

---

## 🐛 Troubleshooting

### Issue: "Redirect URI mismatch" error

**Solution:**
1. Go to Okta admin console
2. Check Sign-in redirect URIs
3. Must match EXACTLY: `http://localhost:3001/api/auth/callback/okta`
4. No trailing slash
5. Port must be 3001

### Issue: "Invalid client credentials"

**Solution:**
1. Get client secret again from admin console
2. Make sure no extra spaces when copying
3. Update .env.local
4. Restart dev server (`pnpm dev`)

### Issue: Dev server on wrong port

**Solution:**
```bash
# Check package.json scripts
cat package.json | grep -A5 '"scripts"'

# Should have: "dev": "next dev -p 3001"
# If not, add -p 3001 flag
```

### Issue: .env.local not loaded

**Solution:**
```bash
# Make sure file is in project root
ls -la .env.local

# Should show: .env.local (in ledgerlens directory)

# Restart dev server
# Stop with Ctrl+C, then:
pnpm dev
```

---

## 📋 Quick Checklist

- [ ] Opened admin console
- [ ] Found LedgerLens app
- [ ] Fixed Sign-in redirect URI to `http://localhost:3001/api/auth/callback/okta`
- [ ] Fixed Sign-out redirect URI to `http://localhost:3001`
- [ ] Copied Client Secret from Client Credentials tab
- [ ] Generated NextAuth secret with `openssl rand -base64 32`
- [ ] Created .env.local with correct values
- [ ] Verified no placeholders in .env.local
- [ ] Started dev server with `pnpm dev`
- [ ] Tested login at http://localhost:3001/login
- [ ] Login redirects to login.osakaoaks.org ✅
- [ ] Successfully redirects back ✅
- [ ] Logged in successfully ✅

---

## 🎯 Quick Reference

**Admin Console:**
```
https://integrator-6797994-admin.okta.com/admin
```

**Your App:**
```
App Name:    LedgerLens
Client ID:   0oa14t502f2DZLSuu698
```

**Correct URIs:**
```
Sign-in:     http://localhost:3001/api/auth/callback/okta
Sign-out:    http://localhost:3001
```

**Test:**
```bash
pnpm dev
open http://localhost:3001/login
```

---

## 🚀 Ready to Go!

Once you've:
1. ✅ Fixed redirect URIs in admin console
2. ✅ Created .env.local with client secret
3. ✅ Started dev server

You're ready to test! 🎉

**Any issues?** Check the troubleshooting section above.
