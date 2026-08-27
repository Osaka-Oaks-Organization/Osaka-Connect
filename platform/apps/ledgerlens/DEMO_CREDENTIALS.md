# 🔑 Demo Login Credentials - Quick Reference

Demo login is **NOW ENABLED** and ready to use!

## 🚀 Access the App

**URL:** http://localhost:3001/login

## 👤 Demo Accounts

### Regular User
```
Email:    demo@ledgerlens.local
Password: demo123
Roles:    user
```

**What you can access:**
- ✅ Dashboard (`/workspace`)
- ✅ Ledger entries (`/workspace/ledger`)
- ✅ Documents (`/workspace/documents`)
- ✅ Budget planner (`/workspace/budget`)
- ✅ Cash flow forecast
- ❌ Admin pages (restricted)

### Admin User
```
Email:    admin@ledgerlens.local
Password: admin123
Roles:    user, admin
```

**What you can access:**
- ✅ All user features (above)
- ✅ Admin dashboard (`/admin`)
- ✅ User management (`/admin/users`)
- ✅ System settings
- ✅ Full application access

## 🧪 Testing Workflow

### 1. Login as User
```bash
1. Go to http://localhost:3001/login
2. Enter: demo@ledgerlens.local / demo123
3. Click "Sign in with Demo Account"
4. You'll be redirected to /workspace
```

### 2. Navigate All Pages
Test routing by visiting:
- `/` - Homepage
- `/workspace` - Main dashboard
- `/workspace/ledger` - Ledger view
- `/workspace/documents` - Upload statements
- `/workspace/budget` - Budget planner
- `/admin` - Should redirect (no access)

### 3. Logout and Login as Admin
```bash
1. Click your profile → Sign out
2. Login with: admin@ledgerlens.local / admin123
3. Visit /admin - Now you have access!
```

## 📍 All Routes to Test

### Public Routes
- `/` - Homepage
- `/login` - Login page
- `/auth/error` - Auth error page

### Protected User Routes
- `/workspace` - Dashboard
- `/workspace/ledger` - Ledger entries
- `/workspace/documents` - Document management
- `/workspace/budget` - Budget planning
- `/workspace/forecast` - Cash flow forecast
- `/workspace/letters` - FCRA letters
- `/unauthorized` - Access denied page

### Protected Admin Routes
- `/admin` - Admin dashboard
- `/admin/users` - User management
- `/admin/settings` - System settings
- `/admin/logs` - Activity logs

## 🎯 Testing Checklist

- [ ] Login page loads with demo form
- [ ] Demo credentials badge visible
- [ ] Login as demo user succeeds
- [ ] Navigate to /workspace works
- [ ] Upload document works
- [ ] View ledger entries works
- [ ] Access /admin redirects to unauthorized
- [ ] Logout works
- [ ] Login as admin succeeds
- [ ] Access /admin works (as admin)
- [ ] User profile displays correct name
- [ ] Session persists across page refreshes

## 🔧 Technical Details

### Environment Variables (Already Set)
```bash
ENABLE_DEMO_LOGIN=true
NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=demo-secret-please-change-in-production
```

### Authentication Flow
1. **Login:** Credentials validated against hardcoded DEMO_USERS
2. **Session:** JWT token created with user info + roles
3. **Authorization:** Middleware checks roles for protected routes
4. **No Database:** Demo users skip all database operations

### Session Data Structure
```typescript
{
  user: {
    id: 'demo-user-1',
    email: 'demo@ledgerlens.local',
    name: 'Demo User',
    givenName: 'Demo',
    familyName: 'User',
    roles: ['user'],
    groups: [],
    isDemo: true
  }
}
```

## 🛠️ Troubleshooting

### Demo form not showing
```bash
# Check environment variable is set
docker compose --profile engine exec ledgerlens-1 env | grep DEMO

# Expected output:
# ENABLE_DEMO_LOGIN=true
# NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true
```

### "Invalid email or password"
- Check spelling (case-sensitive)
- Ensure `ENABLE_DEMO_LOGIN=true` (backend)
- Restart containers if recently enabled

### Redirected to Okta
- `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` must be set
- Rebuild frontend: `docker compose --profile engine up --build`

## 📚 Related Documentation

- **Setup Guide:** `DEMO_LOGIN.md` - Full configuration details
- **Integration:** `INTEGRATION.md` - Backend integration info
- **Quick Start:** `QUICK_START.md` - General commands

---

**Status:** ✅ Demo login is active and ready for testing!

**Current Containers:**
- LedgerLens UI (with demo login)
- Statement Engine API
- PostgreSQL, Valkey, OpenBao, Mailpit

**Next Steps:**
1. Open http://localhost:3001/login
2. Use demo credentials above
3. Test all routes and features
4. Report any issues or unexpected behavior
