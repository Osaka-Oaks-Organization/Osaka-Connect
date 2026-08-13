# ⚡ Quick Setup Commands

Copy and paste these commands in your terminal to complete the setup in under 5 minutes.

---

## Step 1: Create .env.local

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans

cat > .env.local << 'EOF'
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3003
PORT=3003
HOSTNAME=0.0.0.0
ALLOW_DEV_AUTH=true
SESSION_SECRET=change-me-in-production-abc123
SESSION_DURATION_SECONDS=3600

PROFILE_SERVICE_URL=http://localhost:8787
PROFILE_SERVICE_TOKEN=
DATABASE_URL=

LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect.profiles:sp:sso:veteranconnect:veteranconnect_sandbox
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/login-gov/callback
LOGIN_GOV_ISSUER=https://idp.int.identitysandbox.gov
LOGIN_GOV_ACR=urn:acr.login.gov:auth-only
LOGIN_GOV_AAL=urn:gov:gsa:ac:classes:sp:PasswordProtectedTransport:duo
LOGIN_GOV_SCOPES=openid email all_emails profile:name profile:verified_at
LOGIN_GOV_PRIVATE_KEY_PATH=/run/secrets/login_gov_private.pem

OKTA_DOMAIN=login.osakaoaks.org
OKTA_ORG_URL=https://login.osakaoaks.org
OKTA_CLIENT_ID=0oa161j3w34Vhe0Pw698
OKTA_CLIENT_SECRET=your_okta_secret_here
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_AUTHORIZE_BASE=https://login.osakaoaks.org/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
OKTA_POST_LOGOUT_REDIRECT_URI=http://localhost:3003
OKTA_SCOPES=openid profile email

NEXT_PUBLIC_UEI=MUGPMK51DFB4
NEXT_PUBLIC_CAGE=11WZ2
NEXT_PUBLIC_SAM_STATUS=Active Registration
EOF

echo "✅ .env.local created!"
```

---

## Step 2: Verify Certificate

```bash
# Display certificate details
openssl x509 -in public.crt -noout -subject -dates

# Verify key pair matches
diff <(openssl x509 -in public.crt -pubkey -noout) <(openssl pkey -in private.pem -pubout)
if [ $? -eq 0 ]; then
  echo "✅ Private key matches certificate!"
else
  echo "❌ Key mismatch - regenerate keypair!"
fi
```

---

## Step 3: Test OIDC Discovery

```bash
# Test Login.gov discovery endpoint
npm run identity:discover login_gov

# Expected: HTTP 200 OK, issuer: https://idp.int.identitysandbox.gov/
```

---

## Step 4: Rebuild Docker

```bash
# Stop and rebuild
docker compose -f docker-compose.yml down
docker compose -f docker-compose.yml up -d --build

# Wait for startup
sleep 30

# Check health
curl http://localhost:3003/api/health
```

---

## Step 5: Test Authentication

```bash
# Test Login.gov redirect
curl -I http://localhost:3003/api/auth/login-gov

# Or open in browser
open http://localhost:3003/api/auth/login-gov
```

---

## One-Line Full Setup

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
echo "✅ Created!" && \
docker compose -f docker-compose.yml down && \
docker compose -f docker-compose.yml up -d --build && \
echo "⏳ Waiting for startup..." && sleep 30 && \
curl http://localhost:3003/api/health && \
echo "" && echo "🎉 Ready! Open: http://localhost:3003/api/auth/login-gov"
```
