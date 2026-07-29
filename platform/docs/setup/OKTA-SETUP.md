# Okta Setup Guide

Complete guide to set up Okta authentication for workforce identity management in the vc-staff app.

## Prerequisites

- Okta Developer Account (free)
- Access to [Okta Developer Console](https://developer.okta.com/)

## Step 1: Create Okta Developer Account

1. **Sign Up for Okta Developer Account**
   - Go to https://developer.okta.com/signup/
   - Enter your email, first name, last name
   - Choose your subdomain: `{your-company}-dev` (e.g., `osakaoaks-dev`)
   - Your Okta domain will be: `https://{your-company}-dev.okta.com`
   - Verify email and set password

2. **Access Your Okta Dashboard**
   - Navigate to: `https://{your-company}-dev.okta.com/admin`
   - Sign in with your credentials

## Step 2: Create an Application

1. **Navigate to Applications**
   - In Okta Admin Console: Applications → Applications
   - Click "Create App Integration"

2. **Choose Sign-In Method**
   - Select: **OIDC - OpenID Connect**
   - Application type: **Web Application**
   - Click "Next"

3. **Configure App Settings**

   **General Settings:**
   - **App integration name**: `VC Staff Platform`
   - **Logo** (optional): Upload your logo

   **Grant type:**
   - ✅ Authorization Code
   - ✅ Refresh Token
   - ✅ Implicit (hybrid) - optional

   **Sign-in redirect URIs:**
   ```
   http://localhost:3100/auth/okta/callback
   ```
   
   For production, add:
   ```
   https://profile-service.yourdomain.com/auth/okta/callback
   ```

   **Sign-out redirect URIs:**
   ```
   http://localhost:3000
   https://yourdomain.com
   ```

   **Controlled access:**
   - Select who can access this application
   - Recommended: "Allow everyone in your organization to access"
   - Or: "Limit access to selected groups"

4. **Click "Save"**

5. **Copy Credentials**
   - **Client ID**: Copy this value
   - **Client Secret**: Click "Show" and copy this value
   - **Okta domain**: `https://{your-company}-dev.okta.com`

## Step 3: Configure Authorization Server

1. **Navigate to Security → API**
   - Select "Authorization Servers"
   - Use the **default** authorization server or create a custom one

2. **Note Your Issuer URI**
   - Default: `https://{your-company}-dev.okta.com/oauth2/default`
   - This is your **issuer URL** for OIDC discovery

3. **Configure Scopes** (if using custom server)
   - Go to "Scopes" tab
   - Ensure these scopes exist:
     - `openid` - Required for OIDC
     - `profile` - User profile information
     - `email` - Email address
     - `groups` - Group memberships (for role mapping)

4. **Configure Claims** (Optional)
   - Go to "Claims" tab
   - Add custom claims if needed
   - Default claims include `sub`, `email`, `name`, `given_name`, `family_name`

## Step 4: Create Groups (for Role Mapping)

1. **Navigate to Directory → Groups**
   - Click "Add Group"

2. **Create Role Groups**
   ```
   Group Name: Admins
   Description: Platform administrators
   
   Group Name: Staff
   Description: Staff members
   
   Group Name: Managers  
   Description: Team managers
   ```

3. **Assign Users to Groups**
   - Click on a group
   - Go to "People" tab
   - Click "Assign people"
   - Select users and assign

4. **Add Groups Claim**
   - Go back to Security → API → Authorization Servers → default
   - Click "Claims" tab
   - Click "Add Claim"
   - **Name**: `groups`
   - **Include in token type**: ID Token, Access Token (Always)
   - **Value type**: Groups
   - **Filter**: Matches regex `.*` (all groups)
   - **Include in**: Any scope
   - Click "Create"

## Step 5: Environment Configuration

### For Profile Service (`services/profile/.env.local`)
```bash
# Okta Configuration
OKTA_DOMAIN=your-company-dev.okta.com
OKTA_CLIENT_ID=0oa1abc2def3ghijklmn
OKTA_CLIENT_SECRET=your_client_secret_here
OKTA_REDIRECT_URI=http://localhost:3100/auth/okta/callback

# Or for production
OKTA_REDIRECT_URI=https://profile-service.yourdomain.com/auth/okta/callback
OKTA_ISSUER=https://your-company-dev.okta.com/oauth2/default
```

### For VC-Staff App (`apps/vc-staff/.env.local`)
```bash
# Profile Service URL
PROFILE_SERVICE_URL=http://localhost:3100

# Or for production
PROFILE_SERVICE_URL=https://profile-service.yourdomain.com

# App-specific
NEXT_PUBLIC_OKTA_LOGIN_ENABLED=true
```

## Step 6: Test Okta Login Flow

1. **Start Profile Service**
   ```bash
   cd services/profile
   pnpm dev  # → http://localhost:3100
   ```

2. **Start VC-Staff App**
   ```bash
   cd apps/vc-staff
   pnpm dev  # → http://localhost:3001
   ```

3. **Test Login**
   - Navigate to: http://localhost:3001
   - Click "Sign in with Okta"
   - Redirects to: http://localhost:3100/auth/okta/login
   - Okta sign-in page opens
   - Enter username/password
   - Redirects back with profile data and roles

## Step 7: User Data Available

After successful authentication, Profile Service receives:

```typescript
{
  sub: "00u1a2b3c4d5e6f7g8h9",
  email: "john.doe@company.com",
  email_verified: true,
  name: "John Doe",
  given_name: "John",
  family_name: "Doe",
  preferred_username: "john.doe@company.com",
  locale: "en-US",
  zoneinfo: "America/New_York",
  groups: ["Admins", "Staff"]
}
```

Profile Service creates:
- **person_id**: Canonical UUID
- **identity_link**: Maps Okta sub → person_id
- **profile**: Name, email, locale, timezone
- **app_grant**: Roles derived from groups
- **assurance_level**: `medium` (email-verified)
- **plane**: `workforce`

## Step 8: Role Mapping Logic

The Profile Service automatically maps Okta groups to app roles:

```typescript
Okta Group → App Role
------------------------
"Admins"   → "admin"
"Staff"    → "staff"
"Managers" → "manager"
default    → "user"
```

## Step 9: Integration Code

### Frontend (VC-Staff App)

```tsx
// components/OktaLoginButton.tsx
export function OktaLoginButton() {
  const handleLogin = () => {
    window.location.href = 'http://localhost:3100/auth/okta/login';
  };

  return (
    <button onClick={handleLogin} className="okta-login-btn">
      <img src="/okta-logo.svg" alt="Okta" />
      Sign in with Okta
    </button>
  );
}
```

### Check User Roles

```typescript
// lib/auth.ts
export async function checkUserRole(personId: string, requiredRole: string) {
  const response = await fetch(
    `http://localhost:3100/v1/profile/${personId}/access/vc_staff`
  );
  
  const data = await response.json();
  
  if (!data.grant || !data.grant.roles.includes(requiredRole)) {
    throw new Error('Insufficient permissions');
  }
  
  return data.grant;
}
```

## Okta CLI

Okta provides a CLI for managing your Okta organization.

### Install Okta CLI

```bash
# macOS (Homebrew)
brew install --cask okta

# Or download from
# https://github.com/okta/okta-cli/releases
```

### Login

```bash
okta login
# Opens browser for authentication
```

### Common Commands

```bash
# List apps
okta apps list

# Create new app
okta apps create

# List users
okta users list

# Create user
okta users create

# List groups
okta groups list

# Add user to group
okta groups add-user <group-id> <user-id>
```

## Security Best Practices

1. **Never Expose Client Secret**
   - Keep in `.env.local` (gitignored)
   - Never commit to repository
   - Rotate regularly

2. **Use Authorization Code Flow**
   - Never use Implicit Flow for server-side apps
   - Always validate state parameter

3. **Token Validation**
   - Verify token signature
   - Check issuer matches your Okta domain
   - Validate audience (client_id)
   - Check expiration

4. **HTTPS Only in Production**
   - All redirect URIs must use HTTPS
   - Use valid SSL certificates

5. **Scope Minimization**
   - Only request scopes you need
   - Don't request admin scopes unless necessary

6. **Rate Limiting**
   - Implement rate limiting on auth endpoints
   - Monitor for brute force attempts

## Advanced: Custom Authorization Server

For production, create a custom authorization server:

1. **Navigate to Security → API → Authorization Servers**
2. **Click "Add Authorization Server"**
3. **Configure:**
   - **Name**: `vc-staff-auth`
   - **Audience**: `api://vc-staff`
   - **Description**: `VC Staff API Authorization`

4. **Add Scopes:**
   - `vc-staff:read` - Read access
   - `vc-staff:write` - Write access
   - `vc-staff:admin` - Admin access

5. **Add Access Policies:**
   - Create rules for different user groups
   - Set token lifetimes
   - Configure refresh token rotation

## Troubleshooting

### Error: "invalid_client"
**Solution**: Check that Client ID and Client Secret match exactly. Verify domain is correct.

### Error: "access_denied"
**Solution**: User doesn't have permission to access the app. Check "Assignments" tab in Okta app settings.

### Groups Not Included in Token
**Solution**: Ensure groups claim is configured in Authorization Server claims settings.

### Redirect URI Mismatch
**Solution**: Callback URL must match exactly (including protocol, domain, port, path).

### Token Expired
**Solution**: Implement token refresh logic. Use refresh tokens to obtain new access tokens.

## Production Checklist

- [ ] Custom authorization server configured
- [ ] HTTPS enabled for all redirect URIs
- [ ] Client secret stored securely (vault/secrets manager)
- [ ] Rate limiting configured
- [ ] Groups and roles properly mapped
- [ ] Token refresh implemented
- [ ] Error handling and logging
- [ ] Multi-factor authentication (MFA) enabled
- [ ] Session management configured
- [ ] Monitoring and alerts set up

## Resources

- [Okta Developer Documentation](https://developer.okta.com/docs/)
- [OIDC & OAuth 2.0 API](https://developer.okta.com/docs/reference/api/oidc/)
- [Okta CLI Documentation](https://cli.okta.com/)
- [Okta SDKs](https://developer.okta.com/code/)
- [Best Practices](https://developer.okta.com/docs/guides/deployment-checklist/)

## Support

- Okta Developer Forum: https://devforum.okta.com/
- Okta Support: Available in Admin Console → Help & Support
- Email: developers@okta.com
