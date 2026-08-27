# Environment Variables Setup

**Quick Reference:** Add these to `.env.local`

---

## 🔐 OKTA Configuration

```bash
# Okta Domain
OKTA_DOMAIN=dev-xxxxx.okta.com

# Okta Client ID (from Okta Admin Console)
OKTA_CLIENT_ID=0oa...your-client-id

# Okta Issuer
OKTA_ISSUER=https://dev-xxxxx.okta.com/oauth2/default

# Private Key
OKTA_PRIVATE_KEY_PATH=./private.pem

# Key ID (kid) - MUST match Okta
OKTA_KEY_ID=UfWavOCv49LUFeMqyB3k0CW1i6qUIdo52ilHhGztk0U

# Callback URL
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
```

---

## 🇺🇸 LOGIN.GOV Configuration (Sandbox)

```bash
# Client ID / Issuer (same value)
LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox
LOGINGOV_CLIENT_ID=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox

# Redirect URI
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback
LOGINGOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback

# Private Key (same file as Okta)
LOGIN_GOV_PRIVATE_KEY_PATH=./private.pem
```

---

## 📁 Files in Place

✅ `private.pem` - Private key (600 permissions)  
✅ `public.crt` - Public certificate  
✅ Auth routes already built  
✅ Federal auth library ready

---

## 🧪 Test It

```bash
cd ~/Documents/MYHOME/CODE/platform/apps/veterans
pnpm dev

# Test Okta:
# http://localhost:3003 → Sign in with Okta

# Test Login.gov:
# http://localhost:3003/api/auth/login-gov
```

---

## 📤 Upload Certificate to Login.gov

**The public certificate is ready!**

**Location:** `/Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans/public.crt`

**To copy to clipboard:**
```bash
cat ~/Documents/MYHOME/CODE/platform/apps/veterans/public.crt | pbcopy
```

**Then:**
1. Go to: https://dashboard.int.identitysandbox.gov/
2. Select: VeteranConnect app
3. Scroll to: "Public certificates"
4. Click: "Add certificate"
5. Paste: `Cmd+V`
6. Click: "Save"

---

## 🔑 Key IDs

| Provider | Key ID | Status |
|----------|--------|--------|
| Okta | `UfWavOCv49LUFeMqyB3k0CW1i6qUIdo52ilHhGztk0U` | ✅ Active |
| Login.gov | (uses same certificate) | ⏳ Upload needed |

---

## 🚀 Next Steps

1. **Edit `.env.local`** - Add variables above
2. **Upload cert to Login.gov** - Paste public.crt
3. **Test locally** - Run `pnpm dev` and try signing in
4. **Deploy to Vercel** - Add base64-encoded key as env var

---

**Quick Commands:**

```bash
# Edit .env.local
cd ~/Documents/MYHOME/CODE/platform/apps/veterans
code .env.local

# Copy certificate for Login.gov
cat public.crt | pbcopy

# Start dev server
pnpm dev
```
