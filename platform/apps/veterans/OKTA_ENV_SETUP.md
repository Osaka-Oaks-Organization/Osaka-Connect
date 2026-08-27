# Okta Environment Variables Setup

**Generated:** August 17, 2026  
**New Key ID:** `UfWavOCv49LUFeMqyB3k0CW1i6qUIdo52ilHhGztk0U`

---

## 📝 Add These to `.env.local`

Open your `.env.local` file and add/update these variables:

```bash
# ============================================
# OKTA CONFIGURATION
# ============================================

# Okta Domain (replace with your actual domain)
OKTA_DOMAIN=dev-xxxxx.okta.com
# Or: OKTA_DOMAIN=yourdomain.okta.com

# Okta Client ID (from your VeteransConnect app in Okta)
OKTA_CLIENT_ID=0oa...your-client-id

# Okta Issuer (usually the full URL)
OKTA_ISSUER=https://dev-xxxxx.okta.com/oauth2/default
# Or custom auth server: https://dev-xxxxx.okta.com/oauth2/ausxxxxx

# Private Key for JWT Signing
OKTA_PRIVATE_KEY_PATH=./private.pem
# Alternative: Store as base64
# OKTA_PRIVATE_KEY_BASE64=<base64-encoded-key>

# Key ID (kid) - IMPORTANT: Must match the key in Okta
OKTA_KEY_ID=UfWavOCv49LUFeMqyB3k0CW1i6qUIdo52ilHhGztk0U

# Callback URL
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
```

---

## 🔧 For Vercel Deployment

### Option 1: Upload Private Key as Base64

```bash
# Encode the private key
cd ~/Documents/MYHOME/CODE/platform/apps/veterans
cat private.pem | base64 | pbcopy

# Then add to Vercel:
# 1. Go to: https://vercel.com/your-team/veterans
# 2. Settings → Environment Variables
# 3. Add new variable:
#    Name: OKTA_PRIVATE_KEY_BASE64
#    Value: <paste from clipboard>
#    Environment: Production, Preview, Development
```

### Option 2: Use Vercel CLI

```bash
cd ~/Documents/MYHOME/CODE/platform/apps/veterans

# Add each variable
vercel env add OKTA_DOMAIN production
# Enter: dev-xxxxx.okta.com

vercel env add OKTA_CLIENT_ID production  
# Enter: your-client-id

vercel env add OKTA_ISSUER production
# Enter: https://dev-xxxxx.okta.com/oauth2/default

vercel env add OKTA_KEY_ID production
# Enter: UfWavOCv49LUFeMqyB3k0CW1i6qUIdo52ilHhGztk0U

# Add base64-encoded private key
cat private.pem | base64 | vercel env add OKTA_PRIVATE_KEY_BASE64 production
```

---

## 💻 Usage in Code

### Reading the Private Key

```javascript
import fs from 'fs';
import { SignJWT, importPKCS8 } from 'jose';

// Option 1: Read from file
const privateKeyPEM = fs.readFileSync(
  process.env.OKTA_PRIVATE_KEY_PATH || './private.pem',
  'utf8'
);

// Option 2: Decode from base64 (Vercel)
const privateKeyPEM = Buffer.from(
  process.env.OKTA_PRIVATE_KEY_BASE64 || '',
  'base64'
).toString('utf8');

// Import the key
const privateKey = await importPKCS8(privateKeyPEM, 'RS256');

// Create and sign JWT
const jwt = await new SignJWT({
  iss: process.env.OKTA_CLIENT_ID,
  sub: process.env.OKTA_CLIENT_ID,
  aud: `${process.env.OKTA_ISSUER}/v1/token`,
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 300 // 5 minutes
})
  .setProtectedHeader({
    alg: 'RS256',
    kid: process.env.OKTA_KEY_ID
  })
  .sign(privateKey);
```

### Example: Token Exchange

```javascript
// Exchange client_credentials for access token
const response = await fetch(`${process.env.OKTA_ISSUER}/v1/token`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded'
  },
  body: new URLSearchParams({
    grant_type: 'client_credentials',
    scope: 'openid profile email',
    client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
    client_assertion: jwt // The signed JWT from above
  })
});

const tokens = await response.json();
// { access_token: "...", token_type: "Bearer", expires_in: 3600 }
```

---

## 🔍 Finding Your Okta Values

### Okta Domain
```
Go to: Okta Admin Console
Look at URL: https://dev-xxxxx.okta.com/admin
Your domain: dev-xxxxx.okta.com
```

### Client ID
```
Okta Admin → Applications → VeteransConnect
Tab: General
Look for: Client ID
Format: 0oaxxxxxxxxxxxx
```

### Issuer
```
Okta Admin → Applications → VeteransConnect
Tab: Sign On
Look for: OpenID Connect ID Token
Issuer: https://dev-xxxxx.okta.com/oauth2/default
(Or custom auth server URL)
```

---

## ✅ Verification Checklist

After adding to `.env.local`:

- [ ] `OKTA_DOMAIN` - Your Okta domain
- [ ] `OKTA_CLIENT_ID` - Client ID from Okta app
- [ ] `OKTA_ISSUER` - Full issuer URL
- [ ] `OKTA_PRIVATE_KEY_PATH` - Path to `private.pem`
- [ ] `OKTA_KEY_ID` - `UfWavOCv49LUFeMqyB3k0CW1i6qUIdo52ilHhGztk0U`
- [ ] `OKTA_REDIRECT_URI` - Callback URL (matches Okta config)
- [ ] `private.pem` exists in veterans app directory
- [ ] `private.pem` has correct permissions (600)

---

## 🧪 Test Authentication

```bash
cd ~/Documents/MYHOME/CODE/platform/apps/veterans
pnpm dev

# Open: http://localhost:3003
# Click: Sign in with Okta
# Should redirect to Okta → log in → redirect back
```

---

## 🔐 Security Notes

1. **Never commit `.env.local`** (already in `.gitignore` ✅)
2. **Never commit `private.pem`** (already in `.gitignore` ✅)
3. **Permissions on `private.pem`:** `600` (owner read/write only) ✅
4. **Store backup in 1Password** with key ID in notes

---

**Last Updated:** August 17, 2026 at 14:43  
**Key ID:** `UfWavOCv49LUFeMqyB3k0CW1i6qUIdo52ilHhGztk0U`  
**Files:** `private.pem`, `public.crt` ready in veterans app directory
