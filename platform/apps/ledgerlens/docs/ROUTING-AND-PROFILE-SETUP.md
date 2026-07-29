# LedgerLens Routing and Profile Service Setup

Complete guide for setting up Next.js routing, auth, and profile service integration.

---

## 🏗️ Project Architecture

```
osaka-oaks-platform/
├── platform/
│   ├── apps/
│   │   └── ledgerlens/              # Next.js app (this guide)
│   ├── packages/
│   │   ├── auth-okta/              # Okta OIDC integration
│   │   ├── profile-client/         # Profile service client
│   │   └── va-api/                 # Veterans API (if needed)
│   └── services/
│       └── profile/                # Profile service (Cloudflare Worker)
```

---

## ✅ What's Already Set Up

### **1. Dependencies Installed**

```json
{
  "dependencies": {
    "next": "14.2.35",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "next-auth": "5.0.0-beta.32",
    "@neondatabase/serverless": "1.1.0",
    "@platform/auth-okta": "workspace:*",
    "@platform/profile-client": "workspace:*",
    "@platform/va-api": "workspace:*"
  }
}
```

### **2. Environment Variables** (`.env.local`)

```bash
# Database
DATABASE_URL="postgresql://..."
DATABASE_URL_UNPOOLED="postgresql://..."

# Auth
AUTH_SECRET="1XE+dcHTqWOIaTsHwgXHNfhBAj4CFg1NFvdt8BGAXQY="
AUTH_URL="http://localhost:3001"

# Okta
AUTH_OKTA_ID="0oa15l5qsa1JLrytR698"
AUTH_OKTA_SECRET="PFS1N5XGPDBER4Cnj9Sbz4durbK2gLWyly-Xr7Q1zC-Ps4lSBG1pAHqZ7JcPaXLC"
AUTH_OKTA_ISSUER="https://integrator-6797994.okta.com/oauth2/default"

# Profile Service (optional - for local dev)
PROFILE_SERVICE_URL="http://127.0.0.1:8787"
PROFILE_SERVICE_TOKEN=""
```

### **3. Next.js Configuration**

`next.config.js` ✅ Converted to ES modules

### **4. TypeScript Configuration**

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### **5. Database Client**

`src/lib/db.ts` ✅ Uses Neon serverless driver

### **6. Auth Configuration**

`src/app/api/auth/[...nextauth]/route.ts` ✅ NextAuth with Okta

---

## 🛣️ Routing Structure

### **App Router Layout** (`src/app/`)

```
src/app/
├── layout.tsx                    # Root layout
├── page.tsx                      # Homepage
├── login/
│   └── page.tsx                 # Login page
├── dashboard/
│   └── page.tsx                 # Dashboard
├── workspace/
│   ├── page.tsx                 # Main workspace
│   ├── budget/                  # Budget features
│   ├── documents/               # Document management
│   └── math/                    # Financial calculations
├── transactions/
│   ├── page.tsx                 # Transaction list
│   └── new/                     # New transaction
├── forecast/
│   └── page.tsx                 # Forecast view
├── settings/
│   └── page.tsx                 # User settings
└── api/
    ├── auth/
    │   └── [...nextauth]/
    │       └── route.ts         # Auth endpoints
    ├── ledger/
    │   └── ...                  # Ledger API routes
    ├── activity/
    │   └── ...                  # Activity API routes
    ├── admin/
    │   └── ...                  # Admin API routes
    └── pdf/
        └── ...                  # PDF processing
```

---

## 🔐 Authentication Flow

### **1. User Visits `/login`**

```tsx
// src/app/login/page.tsx
import { signIn } from 'next-auth/react';

export default function LoginPage() {
  return (
    <button onClick={() => signIn('okta', { callbackUrl: '/workspace' })}>
      Sign in with Okta
    </button>
  );
}
```

### **2. Redirected to Okta**

```
https://integrator-6797994.okta.com/oauth2/default/v1/authorize
  ?client_id=0oa15l5qsa1JLrytR698
  &redirect_uri=http://localhost:3001/api/auth/callback/okta
  &response_type=code
  &scope=openid profile email groups
```

### **3. Callback to NextAuth**

`/api/auth/callback/okta` → processes OAuth code

### **4. Sign-in Callback**

```typescript
// src/app/api/auth/[...nextauth]/route.ts
callbacks: {
  async signIn({ user, account, profile }) {
    // 1. Map Okta claims
    const oktaProfile = mapOktaClaims(profile);
    
    // 2. Resolve/create user in Profile Service
    const resolvedProfile = await profileClient.resolve({
      idp: 'okta',
      external_sub: oktaProfile.external_sub,
      verified_email: oktaProfile.verified_email,
      // ...other fields
    });
    
    // 3. Create app_grant in database
    await sql`
      INSERT INTO app_grant (person_id, app_id, roles)
      VALUES (${resolvedProfile.person_id}, 'ledgerlens', ${roles})
    `;
    
    return true;
  }
}
```

### **5. JWT Callback**

```typescript
async jwt({ token, user }) {
  if (user) {
    token.id = user.id; // person_id
    token.roles = await getUserRoles(user.id, 'ledgerlens');
  }
  return token;
}
```

### **6. Session Callback**

```typescript
async session({ session, token }) {
  session.user.id = token.id;
  session.user.roles = token.roles;
  return session;
}
```

### **7. Redirect to Workspace**

User lands on `/workspace` with active session

---

## 👤 Profile Service Integration

### **What is Profile Service?**

A Cloudflare Worker that:
- Creates/manages `person` records
- Resolves identity across IDPs
- Creates `profile` records
- Links identities via `identity_link`

### **Local vs Production**

#### **Local Development:**

Run profile service locally:

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile
pnpm dev
```

Set in `.env.local`:
```bash
PROFILE_SERVICE_URL="http://127.0.0.1:8787"
```

#### **Production:**

Use deployed Cloudflare Worker:
```bash
PROFILE_SERVICE_URL="https://profile.your-domain.com"
PROFILE_SERVICE_TOKEN="your-api-token"
```

### **Profile Client Usage**

```typescript
// src/infra/profile.ts
import { ProfileServiceClient } from '@platform/profile-client';

export function getProfileClient() {
  return new ProfileServiceClient({
    baseUrl: process.env.PROFILE_SERVICE_URL!,
    token: process.env.PROFILE_SERVICE_TOKEN,
  });
}

// In API route
const profileClient = getProfileClient();

const result = await profileClient.resolve({
  idp: 'okta',
  external_sub: 'okta-user-id',
  verified_email: 'user@example.com',
  given_name: 'John',
  family_name: 'Doe',
  allow_standalone_consumer: true,
});

console.log(result.person_id); // Use this for app_grant
```

---

## 🚀 Starting the App

### **1. Start Profile Service (Optional)**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile
pnpm dev
# Runs on http://127.0.0.1:8787
```

### **2. Start LedgerLens**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
PORT=3001 pnpm dev
# Runs on http://localhost:3001
```

### **3. Test Authentication**

1. Visit: http://localhost:3001/login
2. Click "Sign in with Okta"
3. Login with Okta credentials
4. Should redirect to `/workspace`

---

## 🧪 Testing the Routes

### **Public Routes** (no auth required)

```bash
curl http://localhost:3001/
curl http://localhost:3001/login
curl http://localhost:3001/about
curl http://localhost:3001/features
curl http://localhost:3001/contact
```

### **Protected Routes** (auth required)

```bash
# Session check
curl http://localhost:3001/api/auth/session

# User dashboard
curl http://localhost:3001/dashboard

# Workspace
curl http://localhost:3001/workspace

# Transactions
curl http://localhost:3001/transactions
```

### **API Routes**

```bash
# Get ledger entries
curl http://localhost:3001/api/ledger/entries \
  -H "Cookie: next-auth.session-token=..."

# Create entry
curl -X POST http://localhost:3001/api/ledger/entries \
  -H "Cookie: next-auth.session-token=..." \
  -H "Content-Type: application/json" \
  -d '{
    "flow": "expense",
    "label": "Groceries",
    "category": "food",
    "amount": "45.99",
    "date": "2026-07-24"
  }'
```

---

## 🔧 CLI Commands for Setup

### **Install All Dependencies**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
pnpm install
```

### **Run from Monorepo Root**

```bash
# Start ledgerlens
pnpm --filter @platform/ledgerlens dev

# Build
pnpm --filter @platform/ledgerlens build

# Run all apps
pnpm dev
```

### **Database Commands**

```bash
# Pull schema from Neon
pnpm prisma db pull --url="$DATABASE_URL"

# Generate Prisma client
pnpm prisma generate

# Open Prisma Studio
pnpm prisma studio

# Run migrations
pnpm prisma migrate deploy --url="$DATABASE_URL_UNPOOLED"
```

### **Neon CLI Commands**

```bash
# List branches
neon branches list

# Get connection string
neon cs vercel-dev --pooled

# Create new branch
neon branches create --name feature-test --parent production

# Delete branch
neon branches delete feature-test

# Run SQL query
neon sql vercel-dev "SELECT COUNT(*) FROM person;"
```

---

## 🐛 Troubleshooting

### **"next: command not found"**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### **"Cannot find module '@platform/auth-okta'"**

```bash
# Add workspace dependencies
pnpm add '@platform/auth-okta@workspace:*' '@platform/profile-client@workspace:*'
```

### **"DATABASE_URL is not set"**

```bash
# Check .env.local exists
ls -la .env.local

# Verify variables
grep DATABASE_URL .env.local

# Restart server
PORT=3001 pnpm dev
```

### **"Profile Service connection refused"**

Check profile service is running:
```bash
curl http://127.0.0.1:8787/health

# If not running, start it:
cd services/profile
pnpm dev
```

### **"Okta redirect URI mismatch"**

Verify Okta app settings:
1. Go to https://integrator-6797994.okta.com/admin
2. Applications → LedgerLens
3. Sign-in redirect URIs must include:
   ```
   http://localhost:3001/api/auth/callback/okta
   ```

### **404 on all routes**

Check you're using Next.js, not Astro:
```bash
# package.json should have:
"dev": "next dev"

# Not:
"dev": "astro dev"
```

---

## 📊 Monitoring

### **Check Server Logs**

```bash
# In terminal where dev server is running
# Look for:
✓ Ready in 472ms
▲ Next.js 14.2.35
- Local:    http://localhost:3001
```

### **Check Auth Logs**

When signing in, you should see:
```
[Auth] Sign-in attempt: { userId: 'xxx', email: 'user@example.com' }
[Auth] Mapped Okta profile: { external_sub: 'xxx', groups: [...] }
[Auth] Profile Service resolved user: { person_id: 'xxx', status: 'active' }
[Auth] Created new app_grant
```

### **Check Database**

```bash
# Connect with psql
psql

# Check tables
\dt

# Check person records
SELECT COUNT(*) FROM person;

# Check app_grant
SELECT * FROM app_grant WHERE app_id = 'ledgerlens';

# Check identity_link
SELECT * FROM identity_link WHERE idp = 'okta';
```

---

## 🎯 Next Steps After Setup

1. **Test full auth flow** - Login → workspace → logout
2. **Create test ledger entries** - Via UI and API
3. **Test RLS** - Ensure users only see their data
4. **Deploy to Vercel** - See `VERCEL-NEON-INTEGRATION.md`
5. **Set up CI/CD** - Automatic deployments on push
6. **Add tests** - Unit and integration tests

---

## 📚 Related Documentation

- **`ENV-TEMPLATE.md`** - Environment variable reference
- **`NEON-CLI-SETUP.md`** - Neon CLI usage
- **`VERCEL-NEON-INTEGRATION.md`** - Vercel deployment
- **`LOCAL-SETUP.md`** - Local development setup
- **`DATABASE-SETUP.md`** - Database schema guide

---

## 🆘 Still Having Issues?

1. **Check this chat history** for earlier solutions
2. **Review package.json** - Ensure dependencies are correct
3. **Check .env.local** - All variables filled in?
4. **Try clean install** - Remove `node_modules`, reinstall
5. **Check Neon connection** - `psql` or Prisma Studio
6. **Verify Okta config** - Client ID, secret, issuer correct?

---

**Your app should now be running on http://localhost:3001!** 🎉
