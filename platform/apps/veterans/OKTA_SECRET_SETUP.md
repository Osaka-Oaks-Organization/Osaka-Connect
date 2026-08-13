# Generate Okta Client Secret - Step by Step

## Current Status

- **App**: VeteransConnect (ID: `0oa161j3w34Vhe0Pw698`)
- **Type**: Confidential Client (requires secret)
- **Problem**: No client secret exists
- **Auth Method**: `client_secret_post`

## Option 1: Generate Client Secret (Recommended for Production)

### Step 1: Open Admin Console

```bash
# Open the exact app page
open "https://login.osakaoaks.org/admin/app/oidc_client/instance/0oa161j3w34Vhe0Pw698"
```

Or manually navigate:

- Go to: https://login.osakaoaks.org/admin
- **Applications** → **Applications** → **VeteransConnect**

### Step 2: Generate Secret

1. Click on **General** tab
2. Scroll down to **Client Credentials** section
3. You'll see:
   - **Client ID**: `0oa161j3w34Vhe0Pw698` ✅
   - **Client authentication**: Should show method
   - **Client secret**: (hidden or not set)

4. Click **Edit** button (top right of General Settings)
5. In the **Client Credentials** section:
   - If you see "Public client", change to: **"Use client authentication"**
   - Click **Generate new client secret** or **Regenerate**

6. **CRITICAL**: A popup will show the new secret
   - **Copy it IMMEDIATELY**
   - Okta will NEVER show this again
   - Store it temporarily in a secure note

7. Click **Save** at the bottom

### Step 3: Update .env.local

```bash
# Add this line to .env.local:
OKTA_CLIENT_SECRET=<paste_the_secret_from_step_6>
```

Full Okta config in `.env.local`:

```bash
OKTA_DOMAIN=login.osakaoaks.org
OKTA_ORG_URL=https://login.osakaoaks.org
OKTA_CLIENT_ID=0oa161j3w34Vhe0Pw698
OKTA_CLIENT_SECRET=<your_new_secret_here>
OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default
OKTA_AUTHORIZE_BASE=https://login.osakaoaks.org/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
OKTA_POST_LOGOUT_REDIRECT_URI=http://localhost:3003
OKTA_SCOPES=openid profile email groups
```

### Step 4: Restart Docker

```bash
docker compose -f docker-compose.yml restart
```

### Step 5: Verify

```bash
# Check secret is loaded (should show something, not empty)
docker exec veterans-prod sh -c 'echo ${OKTA_CLIENT_SECRET:0:10}...'

# Test login
open http://localhost:3003/api/auth/okta
```

---

## Option 2: Convert to Public Client (No Secret Needed)

This is simpler and uses PKCE only (recommended for SPAs and local dev).

### Step 1: Open Admin Console

```bash
open "https://login.osakaoaks.org/admin/app/oidc_client/instance/0oa161j3w34Vhe0Pw698"
```

### Step 2: Change to Public Client

1. Click **General** tab → **Edit**
2. In **Client Credentials** section:
   - Select: **"Public client (PKCE verification)"**
   - This removes the need for a client secret
3. Click **Save**

### Step 3: Update .env.local

```bash
# REMOVE or COMMENT OUT this line:
# OKTA_CLIENT_SECRET=

# Keep everything else the same
```

### Step 4: Restart Docker

```bash
docker compose -f docker-compose.yml restart
```

### Step 5: Test

```bash
open http://localhost:3003/api/auth/okta
```

---

## Troubleshooting

### Error: "Client secret is invalid"

- You're using an old/wrong secret
- Follow Option 1 to regenerate
- Or switch to Option 2 (public client)

### Error: "Client authentication failed"

- Client type doesn't match your config
- If using secret: App must be "Confidential"
- If no secret: App must be "Public"

### Secret Not Showing in Admin Console

- Okta never displays existing secrets
- You must regenerate to see a new one
- Or switch to public client (no secret needed)

### Still Getting Errors After Update

```bash
# Full rebuild to ensure env vars are loaded
docker compose -f docker-compose.yml down
docker compose -f docker-compose.yml up --build -d
```

---

## Which Option Should You Choose?

### Use Option 1 (Confidential Client with Secret) if:

- Deploying to production server
- Backend can securely store secrets
- Need machine-to-machine auth

### Use Option 2 (Public Client with PKCE) if:

- Local development
- Cannot securely store secrets
- Building a SPA or mobile app
- Want simpler configuration ✅ **RECOMMENDED**

Your code already supports both methods!
(See: `app/api/auth/okta/callback/route.ts` line 53)

---

## Quick Commands Reference

```bash
# Open Okta Admin Console
open "https://login.osakaoaks.org/admin/app/oidc_client/instance/0oa161j3w34Vhe0Pw698"

# Edit .env.local
code .env.local

# Restart Docker
docker compose -f docker-compose.yml restart

# Check if secret is loaded
docker exec veterans-prod env | grep OKTA_CLIENT_SECRET

# View logs
docker logs -f veterans-prod

# Test login
open http://localhost:3003/api/auth/okta
```
