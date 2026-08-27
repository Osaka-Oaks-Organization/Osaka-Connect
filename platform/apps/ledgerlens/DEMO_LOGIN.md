# Demo Login Setup Guide

Enable demo/test login credentials to access all pages and test routing without requiring Okta configuration.

## Quick Enable

Add these environment variables to your `.env.local` file:

```bash
# Enable demo login mode
ENABLE_DEMO_LOGIN=true
NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true

# NextAuth configuration (required)
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=your-secret-key-here-generate-with-openssl-rand-base64-32
```

## Demo Accounts

When demo mode is enabled, you can log in with these credentials:

### Regular User Account
- **Email:** `demo@ledgerlens.local`
- **Password:** `demo123`
- **Roles:** `user`
- **Access:** All standard user features

### Admin Account
- **Email:** `admin@ledgerlens.local`
- **Password:** `admin123`
- **Roles:** `user`, `admin`
- **Access:** All features including admin pages

## Usage

1. **Enable demo mode** by setting the environment variables above
2. **Restart your dev server** or rebuild Docker containers
3. **Navigate to login page:** http://localhost:3001/login
4. **Use demo credentials** from the form that appears

## Features

- ✅ **No database required** - Demo users skip all database operations
- ✅ **No Okta setup needed** - Bypass OIDC completely
- ✅ **Test all routes** - Navigate through protected pages
- ✅ **Role-based access** - Test admin vs user permissions
- ✅ **Persistent sessions** - JWT tokens work normally

## Security Notes

⚠️ **Demo mode should NEVER be enabled in production!**

- Demo accounts use hardcoded credentials
- No actual authentication security
- Intended for development/testing only
- Disable before deploying

## Development Workflow

### Local Development
```bash
# 1. Copy environment template
cp .env.local.example .env.local

# 2. Add demo login variables
echo "ENABLE_DEMO_LOGIN=true" >> .env.local
echo "NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true" >> .env.local
echo "NEXTAUTH_SECRET=$(openssl rand -base64 32)" >> .env.local
echo "NEXTAUTH_URL=http://localhost:3001" >> .env.local

# 3. Start dev server
pnpm dev
```

### Docker Development
```bash
# 1. Update docker-compose environment
# Add to ledgerlens service environment:
#   - ENABLE_DEMO_LOGIN=true
#   - NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true

# 2. Rebuild and restart
docker compose --profile engine up --build
```

## Testing Scenarios

### Test User Flows
```bash
# 1. Login as regular user
Email: demo@ledgerlens.local
Password: demo123

# 2. Navigate to pages:
- /workspace - Dashboard
- /workspace/ledger - Ledger entries
- /workspace/documents - Document upload
- /workspace/budget - Budget planner

# 3. Test restrictions:
- /admin - Should redirect (no admin access)
```

### Test Admin Flows
```bash
# 1. Login as admin
Email: admin@ledgerlens.local
Password: admin123

# 2. Navigate to admin pages:
- /admin - Admin dashboard
- /admin/users - User management
- All /workspace pages

# 3. Verify full access
```

## Customizing Demo Users

Edit the `DEMO_USERS` array in `src/lib/auth.ts`:

```typescript
const DEMO_USERS = [
  {
    id: 'demo-user-1',
    email: 'demo@ledgerlens.local',
    password: 'demo123',
    name: 'Demo User',
    givenName: 'Demo',
    familyName: 'User',
    roles: ['user'],
  },
  // Add more users...
];
```

## Disabling Demo Mode

Remove or set to `false`:

```bash
ENABLE_DEMO_LOGIN=false
NEXT_PUBLIC_ENABLE_DEMO_LOGIN=false
```

The login page will revert to Okta-only authentication.

## Troubleshooting

### Demo form doesn't appear
- Check `NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true` (must have NEXT_PUBLIC prefix)
- Restart Next.js dev server
- Clear browser cache

### "Invalid email or password" error
- Verify credentials match exactly (case-sensitive)
- Check `DEMO_USERS` array in `src/lib/auth.ts`
- Ensure `ENABLE_DEMO_LOGIN=true` (without NEXT_PUBLIC)

### Session not persisting
- Set `NEXTAUTH_SECRET` environment variable
- Check `NEXTAUTH_URL` matches your development URL
- Clear cookies and try again

### Database errors during login
- Demo users should skip database operations
- Check `(user as any).isDemo` flag in callbacks
- Verify signIn callback has demo check

## Implementation Details

Demo login uses NextAuth Credentials provider:

1. **Frontend:** Login form in `/login` page
2. **Backend:** Credentials provider in `src/lib/auth.ts`
3. **Session:** JWT tokens (no database)
4. **Roles:** Hardcoded in user objects
5. **Skip:** Profile client, database grants, Okta claims

---

**Ready to test!** Enable demo mode and start exploring all pages and routes.
