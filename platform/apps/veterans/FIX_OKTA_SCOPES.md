# Fix Okta Invalid Scope Error

## Problem

Error: `One or more scopes are not configured for the authorization server resource.`

Your app requests: `openid profile email`
But the Okta authorization server doesn't have these scopes enabled.

## Solution: Configure Authorization Server Scopes

### Option 1: Using Okta Admin Console (Recommended)

1. **Login to Okta Admin Console**
   - Go to: https://login.osakaoaks.org/admin (or https://integrator-6797994.okta.com/admin)

2. **Navigate to Authorization Server**
   - Go to: **Security** → **API** → **Authorization Servers**
   - Click on **default** authorization server

3. **Add/Enable Required Scopes**
   - Click on the **Scopes** tab
   - Verify these scopes exist and are **ENABLED**:
     - ✅ `openid` - Required for OIDC
     - ✅ `profile` - For name claims
     - ✅ `email` - For email address
     - ✅ `groups` - For group/role mapping (optional but recommended)

4. **If Missing, Add Scopes:**
   - Click **Add Scope**
   - For `profile`:
     - Name: `profile`
     - Description: `Profile information`
     - Check ☑️ **Include in public metadata**
     - Click **Create**
   - For `email`:
     - Name: `email`
     - Description: `Email address`
     - Check ☑️ **Include in public metadata**
     - Click **Create**

5. **Add Groups Claim (For Staff/Admin Roles)**
   - Still in the **default** authorization server
   - Click **Claims** tab
   - Click **Add Claim**
   - Settings:
     - Name: `groups`
     - Include in token type: `ID Token`, `Always`
     - Value type: `Groups`
     - Filter: `Matches regex` → `.*` (to include all groups)
     - Include in: Check ☑️ `Any scope`
   - Click **Create**

6. **Update Your OIDC Application**
   - Go to: **Applications** → **Applications**
   - Find your VeteransConnect app
   - Click **Edit**
   - Under **Grant type**, ensure these are checked:
     - ☑️ Authorization Code
     - ☑️ Refresh Token (optional)
   - Under **Sign-in redirect URIs**:
     - Add: `http://localhost:3003/api/auth/okta/callback`
   - Under **Sign-out redirect URIs**:
     - Add: `http://localhost:3003`
   - **Assignments** tab → Assign to groups: `vc-admin`, `vc-staff`
   - Click **Save**

### Option 2: Using Okta CLI

```bash
# Step 1: Login to Okta CLI
okta login

# Step 2: List your apps to find the client ID
okta apps list

# Step 3: Get app details (replace with your actual client ID)
okta apps get <YOUR_CLIENT_ID>

# Step 4: Check authorization server scopes
# Go to Admin Console for this (CLI doesn't support scope management well)
```

## Verification

### Test the Updated Configuration

```bash
# In your .env.local, ensure you have:
OKTA_DOMAIN=login.osakaoaks.org
OKTA_ORG_URL=https://login.osakaoaks.org
OKTA_CLIENT_ID=<your_client_id>
OKTA_CLIENT_SECRET=<your_client_secret>
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_AUTHORIZE_BASE=https://login.osakaoaks.org/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
OKTA_SCOPES=openid profile email groups
```

### Restart Docker and Test

```bash
# Restart the container
docker compose -f docker-compose.yml restart

# Wait for startup
sleep 10

# Test Okta login
open http://localhost:3003/api/auth/okta
```

## Common Issues

### Issue: "groups" claim not appearing in token

**Fix:** Make sure the groups claim is configured on the authorization server AND the user is assigned to groups (`vc-admin` or `vc-staff`).

### Issue: Still getting invalid_scope

**Fix:**

1. Clear browser cookies
2. Make sure you saved ALL changes in Okta Admin Console
3. Wait 2-3 minutes for Okta to propagate changes
4. Restart Docker container

## Create Groups (If They Don't Exist)

In Okta Admin Console:

1. Go to: **Directory** → **Groups**
2. Click **Add Group**
3. Create these groups:
   - Name: `vc-admin` (for admins)
   - Name: `vc-staff` (for support staff)
4. Go to **Directory** → **People**
5. Click on your user → **Groups** tab → **Assign to Groups**
6. Add yourself to `vc-admin`

## Quick Reference URLs

- **Admin Console**: https://login.osakaoaks.org/admin
- **Authorization Servers**: https://login.osakaoaks.org/admin/access/api/authorizationServers
- **Applications**: https://login.osakaoaks.org/admin/apps/active
- **Groups**: https://login.osakaoaks.org/admin/groups
