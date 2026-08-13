# 🎯 VeteranConnect Setup - Next Steps

**Status:** Ready for final configuration  
**Certificate:** ✅ Generated (expires 2027-08-05)  
**Certificate in clipboard:** ✅ Ready to paste into Partner Portal  
**Time to complete:** 10 minutes

---

## ✅ What I Just Completed

1. **Converted Okta JWK to PEM format**
   - Created `private.pem` (1623 bytes)
   - Created `public.crt` (1367 bytes)
   - Built `scripts/jwk-to-pem.mjs` converter tool

2. **Created comprehensive setup guides**
   - `docs/SETUP_COMPLETE_GUIDE.md` - Complete walkthrough
   - `docs/QUICKSTART_COMMANDS.md` - Copy/paste terminal commands
   - `docs/FIX_LOGIN_GOV_REDIRECT_URI.md` - Troubleshooting guide

3. **Updated documentation**
   - Added new guides to README.md
   - Committed all changes to git

4. **Prepared certificate for upload**
   - ✅ **Certificate is in your clipboard!**
   - Ready to paste into Login.gov Partner Portal

---

## 🚀 What You Need to Do (3 Steps)

### Step 1: Create .env.local (2 minutes)

Open terminal and run:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans

cat > .env.local << 'EOF'
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3003
PORT=3003
ALLOW_DEV_AUTH=true
SESSION_SECRET=change-me-abc123
PROFILE_SERVICE_URL=http://localhost:8787

LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback
LOGIN_GOV_ISSUER=https://idp.int.identitysandbox.gov
LOGIN_GOV_ACR=urn:acr.login.gov:auth-only
LOGIN_GOV_SCOPES=openid email all_emails profile:name profile:verified_at
LOGIN_GOV_PRIVATE_KEY_PATH=/run/secrets/login_gov_private.pem

OKTA_DOMAIN=login.osakaoaks.org
OKTA_CLIENT_ID=0oa161j3w34Vhe0Pw698
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_SCOPES=openid profile email

NEXT_PUBLIC_UEI=MUGPMK51DFB4
NEXT_PUBLIC_CAGE=11WZ2
EOF

echo "✅ .env.local created!"
```

---

### Step 2: Update Login.gov Partner Portal (5 minutes)

**Portal:** https://portal.int.identitysandbox.gov/service_providers/7171

#### A. Upload Certificate (✅ Already in clipboard!)

1. Click **Edit** button
2. Scroll to **Public certificates** section
3. Click **Add certificate**
4. **Paste** from clipboard (Cmd+V) - Certificate is ready!
5. Verify details:
   - Subject: `/C=US/ST=Texas/L=Round Rock/O=Osaka Oaks LLC/CN=veteranconnect-466f5.web.app`
   - Expires: **2027-08-05**
6. Click **Save**

#### B. Add Redirect URI

1. In same edit form, scroll to **Redirect URIs**
2. Add: `http://localhost:3003/api/auth/login-gov/callback`
3. Verify it's in the list

#### C. Update Attribute Bundle

1. Scroll to **Attribute bundle**
2. Select:
   - ✅ `email`
   - ✅ `all_emails`
   - ✅ `profile:name`
   - ✅ `profile:verified_at`
   - ✅ `verified_at`
3. Click **Save** at bottom

---

### Step 3: Rebuild Docker & Test (3 minutes)

```bash
# Rebuild container
docker compose -f docker-compose.yml down
docker compose -f docker-compose.yml up -d --build

# Wait for startup
sleep 30

# Test health
curl http://localhost:3003/api/health

# Test Login.gov redirect
curl -I http://localhost:3003/api/auth/login-gov

# Or open in browser
open http://localhost:3003/api/auth/login-gov
```

---

## 🎉 Expected Results

### Health Check Response:

```json
{
  "ok": true,
  "timestamp": "2026-08-05T20:15:00.000Z",
  "app": "veterans",
  "version": "1.0.0",
  "uptime": 15.23
}
```

### Login.gov Redirect:

```
HTTP/1.1 307 Temporary Redirect
Location: https://idp.int.identitysandbox.gov/openid_connect/authorize?...
```

### Browser Flow:

1. ✅ Redirect to Login.gov sandbox
2. ✅ Sign in page appears
3. ✅ Sign in with test account
4. ✅ Redirect back to your app
5. ✅ Session created
6. ✅ Dashboard loads

---

## 📋 Quick Verification Checklist

Run this one command to verify everything:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans && \
echo "=== File Check ===" && \
ls -lh .env.local private.pem public.crt && \
echo "" && \
echo "=== Certificate Details ===" && \
openssl x509 -in public.crt -noout -subject -dates && \
echo "" && \
echo "=== Key Match ===" && \
diff <(openssl x509 -in public.crt -pubkey -noout) <(openssl pkey -in private.pem -pubout) && \
echo "✅ Keys match!" || echo "❌ Keys mismatch!" && \
echo "" && \
echo "=== Docker Status ===" && \
docker compose -f docker-compose.yml ps && \
echo "" && \
echo "=== Health Check ===" && \
curl -s http://localhost:3003/api/health | jq . && \
echo "" && \
echo "=== Login.gov Redirect ===" && \
curl -I http://localhost:3003/api/auth/login-gov 2>&1 | grep -E "(HTTP|Location)"
```

---

## 📚 Documentation References

- **Complete Guide:** `docs/SETUP_COMPLETE_GUIDE.md`
- **Quick Commands:** `docs/QUICKSTART_COMMANDS.md`
- **Troubleshooting:** `docs/FIX_LOGIN_GOV_REDIRECT_URI.md`
- **Partner Portal:** https://portal.int.identitysandbox.gov/service_providers/7171

---

## 🚨 Common Issues

### "redirect_uri does not match"

→ Add `http://localhost:3003/api/auth/login-gov/callback` to Partner Portal

### "Client assertion signature verification failed"

→ Verify certificate uploaded matches `public.crt`

### "LOGIN_GOV_CLIENT_ID is unset"

→ Check `.env.local` exists and has correct client ID

---

## ✅ Setup Complete Confirmation

When everything works, you should see:

```bash
$ open http://localhost:3003/api/auth/login-gov

# Browser redirects to:
https://idp.int.identitysandbox.gov/openid_connect/authorize?
  client_id=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox
  &redirect_uri=http://localhost:3003/api/auth/login-gov/callback
  &response_type=code
  &scope=openid+email+all_emails+profile:name+profile:verified_at
  &state=...
  &nonce=...
  &acr_values=urn:acr.login.gov:auth-only

# ✅ Login.gov sign-in page loads!
```

---

## 🎯 Summary

| Task                     | Status             | Time  |
| ------------------------ | ------------------ | ----- |
| Generate keypair         | ✅ Done            | -     |
| Create setup guides      | ✅ Done            | -     |
| Certificate in clipboard | ✅ Ready           | -     |
| Create .env.local        | ⏳ **You do this** | 2 min |
| Upload certificate       | ⏳ **You do this** | 2 min |
| Add redirect URI         | ⏳ **You do this** | 1 min |
| Update attributes        | ⏳ **You do this** | 1 min |
| Rebuild Docker           | ⏳ **You do this** | 3 min |
| Test authentication      | ⏳ **You do this** | 1 min |

**Total time:** 10 minutes

---

## 🚀 Ready to Start?

Run Step 1 now:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans && \
cat > .env.local << 'EOF'
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3003
PORT=3003
ALLOW_DEV_AUTH=true
SESSION_SECRET=change-me-abc123
PROFILE_SERVICE_URL=http://localhost:8787
LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback
LOGIN_GOV_ISSUER=https://idp.int.identitysandbox.gov
LOGIN_GOV_ACR=urn:acr.login.gov:auth-only
LOGIN_GOV_SCOPES=openid email all_emails profile:name profile:verified_at
LOGIN_GOV_PRIVATE_KEY_PATH=/run/secrets/login_gov_private.pem
OKTA_DOMAIN=login.osakaoaks.org
OKTA_CLIENT_ID=0oa161j3w34Vhe0Pw698
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_SCOPES=openid profile email
NEXT_PUBLIC_UEI=MUGPMK51DFB4
NEXT_PUBLIC_CAGE=11WZ2
EOF
echo "✅ Step 1 complete! Now go to Partner Portal for Step 2."
```

Then open: https://portal.int.identitysandbox.gov/service_providers/7171

🎉 **You're almost done!**
