# LINE Login Setup Guide

Complete guide to set up LINE Login for authentication in the Nihongo app (consumer plane).

## Prerequisites

- LINE Business Account
- Access to [LINE Developers Console](https://developers.line.biz/console/)

## Step 1: Create LINE Login Channel

1. **Navigate to LINE Developers Console**
   - Go to https://developers.line.biz/console/
   - Sign in with your LINE Business Account

2. **Create a Provider** (if you don't have one)
   - Click "Create Provider"
   - Enter provider name: `OsakaOaks Platform`
   - Click "Create"

3. **Create a Channel**
   - Select your provider
   - Click "Create a LINE Login channel"
   - Fill in the required information:
     - **Channel type**: LINE Login
     - **Channel name**: `Nihongo App`
     - **Channel description**: `Japanese learning application authentication`
     - **App types**: Web app
     - **Region**: Select your region

4. **Configure Basic Settings**
   - **Email address**: Your contact email
   - **Privacy policy URL**: Your privacy policy URL
   - **Terms of use URL**: Your terms of use URL

5. **Click "Create"**

## Step 2: Configure Channel Settings

### Basic Settings Tab

1. **Channel ID** - Copy this (you'll need it)
2. **Channel secret** - Copy this (you'll need it)

### LINE Login Tab

1. **Callback URL** (Redirect URIs)
   - For local development:
     ```
     http://localhost:3100/auth/line/callback
     ```
   - For production:
     ```
     https://profile-service.yourdomain.com/auth/line/callback
     ```

2. **Link a bot** (Optional)
   - Can link to LINE Official Account for notifications

3. **Email address permission**
   - Enable "Email address permission" if you need user emails
   - Users must explicitly grant permission

4. **OpenID Connect**
   - Enable OpenID Connect
   - Add scope: `profile`, `openid`, `email`

### Scopes Configuration

Configure the following scopes:
- ✅ **profile** - Basic profile information (display name, picture, status)
- ✅ **openid** - Required for OIDC
- ✅ **email** - Email address (requires user consent)

## Step 3: Environment Configuration

Create/update `.env.local` in your Profile Service:

### For Profile Service (`services/profile/.env.local`)
```bash
# LINE Login Configuration
LINE_CHANNEL_ID=your_channel_id_here
LINE_CHANNEL_SECRET=your_channel_secret_here
LINE_REDIRECT_URI=http://localhost:3100/auth/line/callback

# Or for production
LINE_REDIRECT_URI=https://profile-service.yourdomain.com/auth/line/callback
```

### For Nihongo App (`apps/nihongo/.env.local`)
```bash
# Profile Service URL
PROFILE_SERVICE_URL=http://localhost:3100

# Or for production
PROFILE_SERVICE_URL=https://profile-service.yourdomain.com

# App-specific (optional)
NEXT_PUBLIC_LINE_LOGIN_ENABLED=true
```

## Step 4: Test LINE Login Flow

1. **Start Profile Service**
   ```bash
   cd services/profile
   pnpm dev  # → http://localhost:3100
   ```

2. **Start Nihongo App**
   ```bash
   cd apps/nihongo
   pnpm dev  # → http://localhost:3000
   ```

3. **Test Login**
   - Navigate to: http://localhost:3000
   - Click "Login with LINE"
   - Redirects to: http://localhost:3100/auth/line/login
   - LINE authorization page opens
   - User approves permissions
   - Redirects back with profile data

## Step 5: User Data Available

After successful authentication, Profile Service receives:

```typescript
{
  userId: "U1234567890abcdef1234567890abcdef", // LINE user ID
  displayName: "Taro Yamada",
  pictureUrl: "https://profile.line-scdn.net/...",
  statusMessage: "Hello!",
  language: "ja", // or "en"
  
  // If email scope granted
  email: "user@example.com",
  email_verified: true
}
```

Profile Service creates:
- **person_id**: Canonical UUID
- **identity_link**: Maps LINE userId → person_id
- **profile**: Display name, locale (ja/en), avatar
- **assurance_level**: `low` (social login)
- **plane**: `consumer`

## Step 6: Integration Code

### Frontend (Nihongo App)

```tsx
// components/LineLoginButton.tsx
export function LineLoginButton() {
  const handleLogin = () => {
    window.location.href = 'http://localhost:3100/auth/line/login';
  };

  return (
    <button onClick={handleLogin} className="line-login-btn">
      <img src="/line-icon.svg" alt="LINE" />
      Log in with LINE
    </button>
  );
}
```

### Callback Handler

```typescript
// pages/auth/callback.tsx
export default function LineCallbackPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const personId = params.get('person_id');
    
    if (personId) {
      // Store person_id in session
      sessionStorage.setItem('person_id', personId);
      
      // Redirect to app
      router.push('/dashboard');
    }
  }, []);

  return <div>Completing authentication...</div>;
}
```

## LINE CLI (liff-cli)

LINE provides a CLI for testing and managing LIFF apps (LINE Front-end Framework).

### Install liff-cli

```bash
npm install -g @line/liff-cli
```

### Initialize

```bash
liff init
# Follow prompts to configure Channel ID and Channel Secret
```

### Commands

```bash
# List LIFF apps
liff apps list

# Create new LIFF app
liff apps create

# Update LIFF app
liff apps update --liff-id <LIFF_ID>

# Delete LIFF app
liff apps delete --liff-id <LIFF_ID>
```

## Security Best Practices

1. **Never expose Channel Secret**
   - Keep in `.env.local` (gitignored)
   - Never commit to repository
   - Rotate if compromised

2. **Validate State Parameter**
   - Always verify state matches to prevent CSRF
   - Use cryptographically random values

3. **HTTPS Only in Production**
   - LINE requires HTTPS for production callback URLs
   - Use valid SSL certificates

4. **Scope Minimization**
   - Only request scopes you actually need
   - Email scope requires explicit user consent

5. **Token Security**
   - Store access tokens securely
   - Implement token refresh logic
   - Never expose tokens to frontend

## Troubleshooting

### Error: "redirect_uri_mismatch"
**Solution**: Ensure callback URL in LINE Developers Console matches exactly (including http/https, port, path)

### Error: "invalid_grant"
**Solution**: Code expired or already used. Codes are single-use and expire in 10 minutes.

### Email Not Returned
**Solution**: User must explicitly grant email permission. Make sure "Email address permission" is enabled in channel settings.

### Japanese Characters Not Displaying
**Solution**: Ensure your database and API use UTF-8 encoding.

## Production Checklist

- [ ] HTTPS enabled for callback URL
- [ ] Environment variables configured in production
- [ ] Privacy policy URL published and linked
- [ ] Terms of use URL published and linked
- [ ] Channel verified by LINE (for production use)
- [ ] Error handling implemented
- [ ] Logging configured for auth failures
- [ ] Rate limiting configured

## Resources

- [LINE Developers Documentation](https://developers.line.biz/en/docs/line-login/)
- [LINE Login API Reference](https://developers.line.biz/en/reference/line-login/)
- [LIFF Documentation](https://developers.line.biz/en/docs/liff/)
- [LINE Design Guidelines](https://developers.line.biz/en/docs/line-login/login-button/)

## Support

LINE Developers Console: https://developers.line.biz/console/
LINE Developer Community: https://www.line-community.me/
