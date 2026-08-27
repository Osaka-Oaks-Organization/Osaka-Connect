# Login.gov Environment Variables Setup

**Configuration:** Sandbox  
**Generated:** August 17, 2026  
**App Name:** VeteranConnect-Sandbox

---

## 📝 Add These to `.env.local`

```bash
# ============================================
# LOGIN.GOV CONFIGURATION (Sandbox)
# ============================================

# Sandbox environment (change to production when ready)
LOGIN_GOV_ENVIRONMENT=sandbox
# For production, use: production

# Issuer (also used as client_id)
LOGIN_GOV_ISSUER=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox
LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox

# Endpoints (Sandbox)
LOGIN_GOV_AUTHORIZATION_ENDPOINT=https://idp.int.identitysandbox.gov/openid_connect/authorize
LOGIN_GOV_TOKEN_ENDPOINT=https://idp.int.identitysandbox.gov/api/openid_connect/token
LOGIN_GOV_USERINFO_ENDPOINT=https://idp.int.identitysandbox.gov/api/openid_connect/userinfo
LOGIN_GOV_JWKS_URI=https://idp.int.identitysandbox.gov/api/openid_connect/certs

# Production endpoints (comment out for sandbox)
# LOGIN_GOV_AUTHORIZATION_ENDPOINT=https://secure.login.gov/openid_connect/authorize
# LOGIN_GOV_TOKEN_ENDPOINT=https://secure.login.gov/api/openid_connect/token
# LOGIN_GOV_USERINFO_ENDPOINT=https://secure.login.gov/api/openid_connect/userinfo
# LOGIN_GOV_JWKS_URI=https://secure.login.gov/api/openid_connect/certs

# Private Key for JWT Signing (same as Okta key or separate)
LOGIN_GOV_PRIVATE_KEY_PATH=./private.pem
# For Vercel (base64 encoded):
# LOGIN_GOV_PRIVATE_KEY_BASE64=<base64-encoded-key>

# Redirect URIs (must match Login.gov configuration)
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback
# For production:
# LOGIN_GOV_REDIRECT_URI=https://veteranconnect.vercel.app/auth/callback

# ACR (Authentication Context Class Reference) - Level of Service
LOGIN_GOV_ACR_VALUES=http://idmanagement.gov/ns/assurance/ial/1
# For IAL2 (identity verification):
# LOGIN_GOV_ACR_VALUES=http://idmanagement.gov/ns/assurance/ial/2

# AAL (Authenticator Assurance Level)
LOGIN_GOV_AAL=urn:gov:gsa:ac:classes:sp:PasswordProtectedTransport:duo
# Options:
# - AAL1: http://idmanagement.gov/ns/assurance/aal/1
# - AAL2 (MFA): http://idmanagement.gov/ns/assurance/aal/2
# - AAL2 with remember device: urn:gov:gsa:ac:loa:1:mfa+remember

# Requested Attributes
LOGIN_GOV_SCOPE=openid email profile
# For IAL2, add: social_security_number address phone

# Push Notification URL (RISC events)
LOGIN_GOV_PUSH_NOTIFICATION_URL=https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/logingov/risc

# Session settings
LOGIN_GOV_SESSION_TIMEOUT=3600
LOGIN_GOV_COOKIE_NAME=vc_logingov_session
```

---

## 🔑 Environment-Specific Settings

### Sandbox (Testing)
```bash
LOGIN_GOV_ENVIRONMENT=sandbox
LOGIN_GOV_AUTHORIZATION_ENDPOINT=https://idp.int.identitysandbox.gov/openid_connect/authorize
LOGIN_GOV_TOKEN_ENDPOINT=https://idp.int.identitysandbox.gov/api/openid_connect/token
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback
```

### Production (Live)
```bash
LOGIN_GOV_ENVIRONMENT=production
LOGIN_GOV_AUTHORIZATION_ENDPOINT=https://secure.login.gov/openid_connect/authorize
LOGIN_GOV_TOKEN_ENDPOINT=https://secure.login.gov/api/openid_connect/token
LOGIN_GOV_REDIRECT_URI=https://veteranconnect.vercel.app/auth/callback
LOGIN_GOV_ISSUER=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_production
```

---

## 📚 Registered Redirect URIs

Per your Login.gov configuration, these URIs are registered:

```
✅ http://localhost:3003/api/auth/callback
✅ http://localhost:3003/api/auth/login-gov/callback
✅ http://localhost:5173/auth/callback
✅ https://integrator-6797994.okta.com/oauth2/v1/authorize/callback
✅ https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/logingov/callback
✅ https://veteranconnect.vercel.app/auth/callback
```

**Important:** Your redirect_uri in requests MUST exactly match one of these.

---

## 🔐 Vercel Deployment

### Add to Vercel Environment Variables

```bash
# Encode private key
cd ~/Documents/MYHOME/CODE/platform/apps/veterans
cat private.pem | base64 | pbcopy

# Then in Vercel dashboard:
# Settings → Environment Variables → Add
```

| Variable | Value | Environments |
|----------|-------|--------------|
| `LOGIN_GOV_ENVIRONMENT` | `production` | Production |
| `LOGIN_GOV_ISSUER` | `urn:gov:gsa:openidconnect...` | All |
| `LOGIN_GOV_CLIENT_ID` | (same as issuer) | All |
| `LOGIN_GOV_AUTHORIZATION_ENDPOINT` | `https://secure.login.gov/...` | Production |
| `LOGIN_GOV_TOKEN_ENDPOINT` | `https://secure.login.gov/api/...` | Production |
| `LOGIN_GOV_PRIVATE_KEY_BASE64` | (paste base64 key) | All |
| `LOGIN_GOV_REDIRECT_URI` | `https://veteranconnect.vercel.app/...` | Production |

---

## 🧪 Testing

### Test in Sandbox

```bash
cd ~/Documents/MYHOME/CODE/platform/apps/veterans
pnpm dev

# Open: http://localhost:3003
# Click: "Sign in with Login.gov"
# Should redirect to: https://idp.int.identitysandbox.gov/
```

### Sandbox Test Accounts

Login.gov Sandbox provides test accounts:
- Email: `test@example.com`
- Follow prompts to set up MFA
- No real identity verification required in sandbox

---

## 📊 User Attributes Available

Based on your configuration:

| Attribute | Description | IAL Level |
|-----------|-------------|-----------|
| `email` | Primary email | IAL1+ |
| `all_emails` | All verified emails | IAL1+ |
| `verified_at` | Timestamp of verification | IAL1+ |
| `x509_presented` | Certificate auth used | IAL1+ |
| `x509_subject` | Certificate subject | IAL1+ |
| `sub` | Unique user ID | IAL1+ |

For IAL2 (identity proofing), additional attributes available:
- `given_name`, `family_name`
- `birthdate`
- `social_security_number`
- `address`
- `phone`

---

## 🔄 ACR Values Explained

Your configuration uses: **"Authentication only (no verified attributes)"**

This means IAL1, which supports:
```bash
LOGIN_GOV_ACR_VALUES=http://idmanagement.gov/ns/assurance/ial/1
```

For identity verification (IAL2), change to:
```bash
LOGIN_GOV_ACR_VALUES=http://idmanagement.gov/ns/assurance/ial/2
```

---

## 🚨 Security Notes

1. **Private Key Storage**
   - Never commit to git ✅
   - Use base64 encoding for Vercel ✅
   - Rotate before expiration (2027-08-05)

2. **Redirect URI Validation**
   - Must exactly match registered URIs
   - No wildcards allowed
   - Protocol matters (http vs https)

3. **State & Nonce**
   - Always use CSRF protection (state)
   - Use nonce for replay protection
   - Store in secure HTTP-only cookies

4. **Token Verification**
   - Always verify JWT signatures
   - Check issuer, audience, expiration
   - Use Login.gov's public JWKS

---

## 📁 Next Steps

1. ✅ Add variables to `.env.local`
2. ⏭️ Create auth route handlers (see: `LOGIN_GOV_INTEGRATION.md`)
3. ⏭️ Test in sandbox environment
4. ⏭️ Move to production after testing

---

**Last Updated:** August 17, 2026  
**Environment:** Sandbox  
**Status:** Ready for implementation
