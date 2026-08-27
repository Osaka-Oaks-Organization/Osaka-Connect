# Okta Private Key Information

**Generated:** August 17, 2026  
**Source:** Okta Admin Console (auto-generated)

---

## 🔑 Key Details

**Key ID (kid):** `qSztiQi679L8UxYQ5xWcNaej_weUFAWQo6reYRhktXA`

**Algorithm:** RSA 2048-bit  
**Use:** Client Authentication (sig)  
**Format:** PKCS#8 PEM

---

## 📁 Files

| File | Location | Purpose |
|------|----------|---------|
| `private.pem` | This directory | **Private key** - Never commit! |
| `public.crt` | This directory | **Public certificate** - Safe to commit |

---

## ⚙️ Usage in Code

### Environment Variables

Add to `.env.local` (NOT .env or .env.production):

```bash
# Okta Private Key (for client_credentials flow)
OKTA_PRIVATE_KEY_PATH=./private.pem
OKTA_KEY_ID=qSztiQi679L8UxYQ5xWcNaej_weUFAWQo6reYRhktXA
```

### Or Base64 Encode for Vercel

```bash
# Encode private key for Vercel env var
cat private.pem | base64 | pbcopy

# Then in Vercel:
# Settings → Environment Variables
# OKTA_PRIVATE_KEY_BASE64 = <paste>
```

### Code Example (Node.js)

```javascript
const fs = require('fs');
const jose = require('jose');

// Read private key
const privateKey = fs.readFileSync('./private.pem', 'utf8');

// Create JWT for client_credentials
const jwt = await new jose.SignJWT({
  iss: 'your-client-id',
  sub: 'your-client-id',
  aud: 'https://dev-xxx.okta.com/oauth2/v1/token',
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 300 // 5 min
})
  .setProtectedHeader({ 
    alg: 'RS256',
    kid: 'qSztiQi679L8UxYQ5xWcNaej_weUFAWQo6reYRhktXA'
  })
  .sign(await jose.importPKCS8(privateKey, 'RS256'));
```

---

## 🔐 Security Notes

1. **Never commit `private.pem`** to git
   - Already in `.gitignore` ✅
   - Permissions set to `600` (owner read/write only) ✅

2. **Store backup securely**
   - Save to 1Password vault
   - Label: "VeteransConnect Okta Private Key"
   - Include Key ID in notes

3. **For production deployment:**
   - Use Vercel environment variables (base64 encoded)
   - Or mount as Kubernetes secret
   - Never hardcode in code

---

## 🔄 Key Rotation

If you need to rotate this key:

1. Generate new key in Okta Admin Console
2. Add new certificate to Login.gov (keep old one active)
3. Deploy app with new key
4. Wait 24-48 hours for rollout
5. Remove old certificate from Login.gov
6. Delete old key from Okta

---

## 📚 Related Docs

- `KEYPAIR_ROTATION_CHECKLIST.md` - Full rotation process
- `.env.example` - Environment variable templates
- `docs/EMERGENCY_KEY_ROTATION.md` - Emergency procedures

---

**Last Updated:** August 17, 2026  
**Status:** Active  
**Expires:** Check Okta admin (typically 1 year)
