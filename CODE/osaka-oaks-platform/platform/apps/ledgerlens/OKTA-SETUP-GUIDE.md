# Okta Developer Setup for LedgerLens

Complete guide for setting up Okta authentication with Profile Service integration.

---

## 📊 What You Have

✅ **`@platform/auth-okta` package** - Already built with:
- OIDC configuration helpers
- Claims mapping to Profile Service format
- Authorization URL builder
- Group-to-role mapping for workforce apps

✅ **Profile Service** - Identity resolution backend  
✅ **Profile Client** - TypeScript client for Profile Service

---

## 🚀 Setup Steps

### Step 1: Create Okta Developer Account

```bash
# 1. Sign up for FREE Okta Developer account
# Visit: https://developer.okta.com/signup/

# 2. Verify email and set password
# You'll get an Okta domain like: dev-12345678.okta.com
```

---

### Step 2: Create Okta Application

```bash
# In Okta Admin Dashboard:

1. Go to Applications → Applications
2. Click "Create App Integration"
3. Select:
   - Sign-in method: OIDC - OpenID Connect
   - Application type: Web Application

4. Configure Application:
   Name: LedgerLens
   
   Grant type:
   ✅ Authorization Code
   ✅ Refresh Token (optional)
   
   Sign-in redirect URIs:
   - http://localhost:3001/api/auth/callback/okta (local)
   - https://osaka-ledgerlens.vercel.app/api/auth/callback/okta (production)
   
   Sign-out redirect URIs:
   - http://localhost:3001 (local)
   - https://osaka-ledgerlens.vercel.app (production)
   
   Controlled access:
   - Allow everyone in your organization to access

5. Click "Save"

6. Copy credentials:
   - Client ID: 0oa...
   - Client secret: (click to reveal)
   - Okta domain: dev-12345678.okta.com
```

---

### Step 3: Configure Environment Variables

Create/update `.env.local` in LedgerLens:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

cat >> .env.local << 'EOF'
# Okta OIDC Configuration
OKTA_ORG_URL=https://dev-12345678.okta.com
OKTA_CLIENT_ID=0oa...your-client-id
OKTA_CLIENT_SECRET=your-client-secret
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
OKTA_SCOPES=openid profile email groups

# Profile Service (already have these)
PROFILE_SERVICE_URL=http://127.0.0.1:8787
PROFILE_SERVICE_TOKEN=your-profile-service-token

# NextAuth (already have these)
NEXTAUTH_SECRET=your-nextauth-secret
NEXTAUTH_URL=http://localhost:3001
EOF
```

**For Vercel Production:**
```bash
# Add same variables in Vercel dashboard:
# Settings → Environment Variables

OKTA_ORG_URL=https://dev-12345678.okta.com
OKTA_CLIENT_ID=0oa...
OKTA_CLIENT_SECRET=***
OKTA_REDIRECT_URI=https://osaka-ledgerlens.vercel.app/api/auth/callback/okta
OKTA_SCOPES=openid profile email groups
```

---

### Step 4: Update NextAuth Configuration

Update `src/app/api/auth/[...nextauth]/route.ts`:

```typescript
import NextAuth from 'next-auth';
import type { OIDCConfig } from 'next-auth/providers/index';
import { getProfileClient } from '@/infra/profile';
import { oktaConfigFromEnv, mapOktaClaims } from '@platform/auth-okta';

// Get Okta config from environment
const oktaConfig = oktaConfigFromEnv(process.env);

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    // Okta OIDC Provider
    {
      id: 'okta',
      name: 'Okta',
      type: 'oidc',
      issuer: oktaConfig.issuer,
      clientId: oktaConfig.clientId,
      clientSecret: oktaConfig.clientSecret,
      authorization: {
        params: {
          scope: oktaConfig.scopes.join(' '),
        },
      },
      profile(profile) {
        // Map Okta claims to NextAuth user format
        const mapped = mapOktaClaims(profile);
        
        return {
          id: mapped.external_sub,
          email: mapped.verified_email,
          name: mapped.display_name,
          image: null,
          // Store additional data in user object
          oktaSub: mapped.external_sub,
          groups: mapped.groups,
        };
      },
    } as OIDCConfig<any>,
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      try {
        // Resolve or create user in Profile Service
        const profileClient = getProfileClient();
        const oktaProfile = mapOktaClaims(profile as Record<string, unknown>);
        
        const resolvedProfile = await profileClient.resolve({
          idp: 'okta',
          external_sub: oktaProfile.external_sub,
          assurance_level: oktaProfile.assurance_level,
          aal: oktaProfile.aal,
          verified_email: oktaProfile.verified_email,
          given_name: oktaProfile.given_name,
          family_name: oktaProfile.family_name,
          display_name: oktaProfile.display_name,
          allow_standalone_consumer: true,
        });

        // Store person_id for session
        user.id = resolvedProfile.person_id;
        
        return true;
      } catch (error) {
        console.error('[Okta SignIn] Failed to resolve profile:', error);
        return false;
      }
    },
    async jwt({ token, user, account }) {
      // Store person_id in JWT
      if (user) {
        token.id = user.id;
        token.oktaSub = user.oktaSub;
        token.groups = user.groups;
      }
      return token;
    },
    async session({ session, token }) {
      if (token?.id) {
        session.user.id = token.id as string;
        session.user.oktaSub = token.oktaSub as string;
        session.user.groups = token.groups as string[];
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
});

export { handlers as GET, handlers as POST };
```

---

### Step 5: Update Login Page

Update `src/app/login/page.tsx`:

```typescript
'use client';

import { signIn } from 'next-auth/react';
import { useState } from 'react';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);

  async function handleOktaLogin() {
    setLoading(true);
    try {
      // Redirect to Okta login
      await signIn('okta', {
        callbackUrl: '/workspace',
      });
    } catch (error) {
      console.error('Login error:', error);
      alert('Login failed');
      setLoading(false);
    }
  }

  return (
    <div className="panel" style={{ maxWidth: '400px', margin: '2rem auto' }}>
      <h1>Sign In to LedgerLens</h1>
      
      <button
        type="button"
        onClick={handleOktaLogin}
        disabled={loading}
        className="btn btn-primary"
        style={{ width: '100%', marginTop: '1rem' }}
      >
        {loading ? 'Redirecting...' : 'Sign in with Okta'}
      </button>

      <p className="muted" style={{ marginTop: '1rem', fontSize: '0.85rem' }}>
        You'll be redirected to Okta to sign in securely.
      </p>
    </div>
  );
}
```

---

### Step 6: Create Test User in Okta

```bash
# In Okta Admin Dashboard:

1. Go to Directory → People
2. Click "Add person"
3. Fill in:
   - First name: Test
   - Last name: User
   - Username: test.user@yourdomain.com
   - Primary email: test.user@yourdomain.com
   - Password: Set by admin
   - Password: YourSecurePassword123!
   - User must change password on first login: No

4. Click "Save"

# Optional: Add user to groups for role-based access
5. Go to Directory → Groups
6. Create group: "LedgerLens Users"
7. Add test user to group
```

---

### Step 7: Test the Flow

```bash
# Terminal 1: Start Profile Service
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile
pnpm dev

# Terminal 2: Start LedgerLens
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
pnpm dev

# Terminal 3: Open browser
open http://localhost:3001/login

# Test login flow:
1. Click "Sign in with Okta"
2. You'll be redirected to Okta
3. Enter credentials:
   - Username: test.user@yourdomain.com
   - Password: YourSecurePassword123!
4. After successful login, you'll be redirected back to /workspace
5. Check browser console for session data
```

---

## 🔍 Verify Profile Creation

After logging in, check that the profile was created:

```bash
# Query Profile Service
curl http://127.0.0.1:8787/v1/profile/PERSON_ID_FROM_SESSION \
  -H "Authorization: Bearer YOUR_PROFILE_SERVICE_TOKEN"

# Or check database directly
psql $DATABASE_URL -c "
  SELECT p.id, p.status, pr.display_name, pr.given_name, pr.family_name, il.idp, il.external_sub
  FROM person p
  JOIN profile pr ON pr.person_id = p.id
  JOIN identity_link il ON il.person_id = p.id
  WHERE il.idp = 'okta'
  ORDER BY p.created_at DESC
  LIMIT 5;
"
```

Expected output:
```
         id          | status | display_name | given_name | family_name | idp  | external_sub
---------------------+--------+--------------+------------+-------------+------+--------------
 uuid-here           | active | Test User    | Test       | User        | okta | 00u...
```

---

## 📊 How It Works

### Authentication Flow

```
┌────────────────────────────────────────────────────────────┐
│ 1. User clicks "Sign in with Okta"                         │
│    → Next.js redirects to Okta                             │
└────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────────┐
│ 2. User enters credentials on Okta login page             │
│    → Okta validates and issues authorization code         │
└────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────────┐
│ 3. Okta redirects back to /api/auth/callback/okta         │
│    → NextAuth exchanges code for tokens                   │
└────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────────┐
│ 4. NextAuth calls signIn callback                         │
│    → mapOktaClaims() extracts user info                   │
│    → profileClient.resolve() creates/finds user           │
└────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────────┐
│ 5. Profile Service                                        │
│    → Creates person record (if new)                       │
│    → Creates identity_link (idp: okta, sub: 00u...)      │
│    → Creates profile with name/email                      │
│    → Returns person_id                                    │
└────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────────┐
│ 6. NextAuth creates session                               │
│    → JWT contains person_id                               │
│    → User redirected to /workspace                        │
└────────────────────────────────────────────────────────────┘
```

---

## 🔧 Using Okta CLI (Optional)

Install Okta CLI for command-line management:

```bash
# Install via Homebrew (macOS)
brew install --cask okta

# Or download from:
# https://cli.okta.com/

# Login to your Okta org
okta login

# Create an app
okta apps create web \
  --name "LedgerLens" \
  --redirect-uri http://localhost:3001/api/auth/callback/okta

# List apps
okta apps list

# Create a user
okta users create \
  --firstName Test \
  --lastName User \
  --email test.user@example.com

# List users
okta users list
```

---

## 📋 Environment Variables Checklist

### Local Development (.env.local)
```bash
✅ OKTA_ORG_URL=https://dev-12345678.okta.com
✅ OKTA_CLIENT_ID=0oa...
✅ OKTA_CLIENT_SECRET=***
✅ OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta
✅ OKTA_SCOPES=openid profile email groups
✅ PROFILE_SERVICE_URL=http://127.0.0.1:8787
✅ PROFILE_SERVICE_TOKEN=***
✅ NEXTAUTH_SECRET=***
✅ NEXTAUTH_URL=http://localhost:3001
✅ DATABASE_URL=postgresql://...
```

### Vercel Production
```bash
✅ OKTA_ORG_URL=https://dev-12345678.okta.com
✅ OKTA_CLIENT_ID=0oa...
✅ OKTA_CLIENT_SECRET=***
✅ OKTA_REDIRECT_URI=https://osaka-ledgerlens.vercel.app/api/auth/callback/okta
✅ OKTA_SCOPES=openid profile email groups
✅ PROFILE_SERVICE_URL=https://your-profile-service.com
✅ PROFILE_SERVICE_TOKEN=***
✅ NEXTAUTH_SECRET=***
✅ NEXTAUTH_URL=https://osaka-ledgerlens.vercel.app
✅ DATABASE_URL=postgresql://...
```

---

## 🧪 Testing Checklist

### Local Testing
- [ ] Start Profile Service (port 8787)
- [ ] Start LedgerLens (port 3001)
- [ ] Visit http://localhost:3001/login
- [ ] Click "Sign in with Okta"
- [ ] Redirected to Okta login page
- [ ] Enter test user credentials
- [ ] Redirected back to /workspace
- [ ] Check session in browser DevTools
- [ ] Verify person_id in session
- [ ] Test API calls with session

### Database Verification
- [ ] Check `person` table has new record
- [ ] Check `identity_link` has okta entry
- [ ] Check `profile` has user's name/email
- [ ] Verify `person_id` matches session

### API Testing
- [ ] POST /api/ledger (create entry)
- [ ] GET /api/ledger (fetch entries)
- [ ] DELETE /api/ledger/:id (remove entry)
- [ ] All should use person_id from session

---

## 🚀 Production Deployment

### 1. Deploy Profile Service

```bash
# Option A: Deploy to Vercel
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile
vercel --prod

# Option B: Deploy to your own server
# - Set up Node.js server
# - Set DATABASE_URL
# - Run: pnpm start
# - Use nginx/Apache as reverse proxy

# Update PROFILE_SERVICE_URL in LedgerLens env vars
```

### 2. Update Okta Redirect URIs

```bash
# In Okta Admin Dashboard:
# Applications → LedgerLens → General Settings → Edit

Add production redirect URI:
https://osaka-ledgerlens.vercel.app/api/auth/callback/okta

Add production sign-out redirect URI:
https://osaka-ledgerlens.vercel.app
```

### 3. Deploy LedgerLens

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Add all environment variables to Vercel
# Settings → Environment Variables

# Deploy
git push origin main

# Vercel auto-deploys via GitHub integration
```

### 4. Test Production

```bash
# Visit production URL
open https://osaka-ledgerlens.vercel.app/login

# Test login flow with Okta
# Verify profile creation in production database
```

---

## 🛠️ Advanced Features

### Role-Based Access Control

The `@platform/auth-okta` package includes group-to-role mapping:

```typescript
import { systemRolesFromGroups } from '@platform/auth-okta';

// In your signIn callback:
const roles = systemRolesFromGroups(oktaProfile.groups);

// Grant roles in Profile Service
await profileClient.linkAccounts({
  idp: 'okta',
  external_sub: oktaProfile.external_sub,
  assurance_level: 'IAL1',
  attach_to_person_id: personId,
  // Add app_grant with roles
});
```

**Okta Groups → System Roles:**
- `sys-admin` or `admin` → `system-admin`
- `support` or `readonly` → `support-readonly`

### Multi-Factor Authentication

Enable MFA in Okta:
```bash
# In Okta Admin Dashboard:
Security → Multifactor → Factor Types
- Enable: Okta Verify, Google Authenticator, SMS, etc.

Security → Authentication Policies
- Create policy requiring MFA
- Apply to LedgerLens application
```

The `mapOktaClaims` function automatically detects MFA and sets `aal: 'AAL2'` for higher assurance.

---

## 🆘 Troubleshooting

### "redirect_uri_mismatch" Error

```bash
# Check that redirect URI in Okta app matches exactly:
OKTA_REDIRECT_URI=http://localhost:3001/api/auth/callback/okta

# Okta Application Settings → General → Sign-in redirect URIs
# Should include: http://localhost:3001/api/auth/callback/okta
```

### "Invalid client_secret" Error

```bash
# Verify client secret is correct:
echo $OKTA_CLIENT_SECRET

# Re-copy from Okta Dashboard:
# Applications → LedgerLens → General → Client Credentials
```

### Profile Service Connection Failed

```bash
# Check Profile Service is running:
curl http://127.0.0.1:8787/health

# Check PROFILE_SERVICE_URL is correct:
echo $PROFILE_SERVICE_URL

# Check PROFILE_SERVICE_TOKEN matches:
echo $PROFILE_SERVICE_TOKEN

# Verify in Profile Service .env:
cd services/profile
cat .env | grep PROFILE_SERVICE_TOKEN
```

### Session Not Persisting

```bash
# Check NEXTAUTH_SECRET is set:
echo $NEXTAUTH_SECRET

# Generate new secret if needed:
openssl rand -base64 32

# Clear cookies and try again:
# Browser DevTools → Application → Cookies → Clear All
```

---

## 📚 Resources

- **Okta Developer Docs**: https://developer.okta.com/docs/
- **Okta CLI**: https://cli.okta.com/
- **NextAuth.js Okta Provider**: https://next-auth.js.org/providers/okta
- **Profile Service README**: `/services/profile/README.md`
- **Auth Okta Package**: `/packages/auth-okta/src/index.ts`

---

## ✅ Summary

**What You've Set Up:**
1. ✅ Okta Developer account with application
2. ✅ NextAuth configured with Okta OIDC provider
3. ✅ Profile Service integration for user management
4. ✅ Session management with JWT
5. ✅ Database persistence via Profile Service

**User Flow:**
1. User clicks "Sign in with Okta"
2. Redirected to Okta → enters credentials
3. Okta validates → redirects back with code
4. NextAuth exchanges code for tokens
5. Profile Service creates/finds user record
6. User gets session with `person_id`
7. All API calls use `person_id` from session

**Ready to go!** 🚀

---

## 🎯 Next Steps

1. **Test locally** with test user
2. **Deploy Profile Service** to production
3. **Deploy LedgerLens** with Okta configured
4. **Add more users** via Okta Dashboard or CLI
5. **Enable MFA** for security
6. **Set up groups** for role-based access

Let me know if you need help with any of these steps!
