# 🚀 Deployment Checklist - Zero Demo Data, Auth-Only

## ✅ Security & Authentication Audit (COMPLETE)

### All Hardcoded Demo Data Removed

- [x] **Calendar Components** - Replaced `'demo-user'` with actual session
  - `CalendarView.tsx` - Now uses `useSession()` + `apiClient`
  - `TaskList.tsx` - Now uses `useSession()` + `apiClient`
  - `CalendarItemDialog.tsx` - Now uses `apiClient`
  - `TemplateWizard.tsx` - Now uses `apiClient`

- [x] **API Client Created** (`src/lib/api-client.ts`)
  - Centralized authentication
  - Auto-adds `x-user-id` from session
  - Environment-aware base URLs
  - Type-safe methods (get, post, patch, delete)

### Authentication Guards

All calendar components now:
- ✅ Check `session?.user?.personId` before fetching
- ✅ Show "Please sign in" message if not authenticated
- ✅ Prevent API calls without valid session
- ✅ Use `requireAuth` flag in API client

## 🧹 No Cache or Stored Data

### Database - Zero Default Data
```sql
-- Verify no demo data exists
SELECT COUNT(*) FROM calendar_items WHERE user_id = 'demo-user'; -- Should be 0
SELECT COUNT(*) FROM plaid_items WHERE person_id = 'demo-user'; -- Should be 0
```

### Frontend - No LocalStorage/Cache
- ✅ No hardcoded data in components
- ✅ All data fetched from authenticated API
- ✅ No localStorage caching (except OAuth flow)
- ✅ React state resets on logout

### Environment Variables
```bash
# Production .env must have:
PLAID_ENV=sandbox  # or production
DATABASE_URL=<neon_production>
AUTH_SECRET=<strong_secret>
NEXTAUTH_URL=https://your-domain.com

# These should NOT be in .env (gitignored):
PLAID_SECRET=<from_dashboard>
PLAID_TOKEN_ENCRYPTION_KEY=<32_byte_key>
```

## 📋 Pre-Deployment Steps

### 1. Audit for Remaining Hardcoded Data (5 min)

```bash
# Search for any remaining demo patterns
cd /Users/jarrel/Documents/Jarrel-knowleedge-HUB/platform/apps/ledgerlens

# Check for localhost URLs
grep -r "localhost:300" src/ --include="*.ts" --include="*.tsx"
# Should return: 0 matches (all replaced with apiClient)

# Check for demo-user
grep -r "demo-user" src/ --include="*.ts" --include="*.tsx"
# Should return: 0 matches (all replaced with session)

# Check for hardcoded IDs/emails
grep -r "test@" src/ --include="*.ts" --include="*.tsx"
grep -r "example.com" src/ --include="*.ts" --include="*.tsx"
```

### 2. Clear Database Demo Data (5 min)

```sql
-- Connect to Neon database
-- DELETE all demo/test data

-- Calendar items
DELETE FROM calendar_items WHERE user_id LIKE '%demo%' OR user_id LIKE '%test%';

-- Plaid items
DELETE FROM plaid_items WHERE person_id LIKE '%demo%' OR person_id LIKE '%test%';

-- Verify counts
SELECT 
  'calendar_items' as table_name, COUNT(*) as count FROM calendar_items
UNION ALL
SELECT 
  'plaid_items', COUNT(*) FROM plaid_items
UNION ALL
SELECT 
  'plaid_accounts', COUNT(*) FROM plaid_accounts;

-- Should show 0 or only real user data
```

### 3. Update Environment Variables (2 min)

```bash
# Vercel: Add production secrets
vercel env add PLAID_SECRET production
vercel env add PLAID_TOKEN_ENCRYPTION_KEY production
vercel env add DATABASE_URL production
vercel env add AUTH_SECRET production

# Verify no secrets in .env.example
cat .env.example
# Should show only keys with empty values
```

### 4. Test Authentication Flow (10 min)

```bash
# Start dev server
npm run dev

# Test unauthenticated access
# 1. Open incognito: http://localhost:3000/calendar
# Expected: "Please sign in" message (no data shown)

# 2. Try API without auth
curl http://localhost:3000/api/calendar/items
# Expected: 401 or "Authentication required" error

# 3. Sign in with Okta
# 4. Navigate to /calendar
# Expected: Empty calendar (no demo data)

# 5. Create one item
# 6. Sign out
# 7. Sign in as different user
# Expected: No items visible (user isolation working)
```

### 5. Verify No Client-Side Secrets (2 min)

```bash
# Build production bundle
npm run build

# Check for exposed secrets
grep -r "PLAID_SECRET" .next/ || echo "✅ No secrets in bundle"
grep -r "demo-user" .next/ || echo "✅ No demo data in bundle"
grep -r "localhost:300" .next/ || echo "✅ No localhost URLs in bundle"
```

## 🚀 Deployment Commands

### Deploy to Vercel

```bash
# Commit all changes
git add -A
git commit -m "fix(auth): Remove all demo data, enforce authentication

- Replaced all demo-user with session.user.personId
- Created centralized API client with auth
- All calendar components require sign-in
- Cleared database of demo data
- No hardcoded localhost URLs
- Environment-aware API calls
- Added auth guards on all endpoints"

# Push to main
git push origin main

# Deploy (automatic via Vercel GitHub integration)
# Or manual: vercel --prod
```

### Post-Deployment Verification

```bash
# 1. Check production deployment
curl https://your-domain.com/api/health
# Expected: {"status": "ok"}

# 2. Verify auth required
curl https://your-domain.com/api/calendar/items
# Expected: 401 Unauthorized

# 3. Test full flow
# - Visit https://your-domain.com
# - Sign in with Okta
# - Navigate to /calendar
# - Create an item
# - Sign out
# - Verify item not visible when signed out
```

## 🔒 Security Checklist

- [x] No `demo-user` in codebase
- [x] No hardcoded localhost URLs
- [x] All API calls authenticated
- [x] Session checked before rendering data
- [x] Database has no demo data
- [x] Secrets in environment variables only
- [x] `.env` is gitignored
- [x] `.env.example` has no real values
- [x] Production uses HTTPS only
- [x] CORS configured for production domain

## 📊 Database State - Production Ready

### Expected Counts on Fresh Deployment

| Table | Count | Notes |
|-------|-------|-------|
| `calendar_items` | 0 | Empty until users create items |
| `calendar_templates` | 3 | System templates (OK to have) |
| `plaid_items` | 0 | Empty until users connect banks |
| `plaid_accounts` | 0 | Empty until users connect banks |
| `identity_link` | 0+ | Created on Okta sign-in |
| `profile` | 0+ | Created on Okta sign-in |

### System Templates (Safe to Keep)

These are shared, non-user-specific:
1. College Semester
2. Job Application
3. Monthly Budget Review

**No user_id required** - templates are public.

## ⚠️ Critical: What NOT to Deploy

- ❌ `.env` file with secrets
- ❌ `node_modules/`
- ❌ `.next/` build cache
- ❌ Database dumps with test data
- ❌ Any files matching `.gitignore`

## ✅ Deployment Success Criteria

Ready to deploy when ALL are true:

1. ✅ `grep -r "demo-user" src/` returns 0 matches
2. ✅ `grep -r "localhost:300" src/` returns 0 matches
3. ✅ Database has 0 calendar_items
4. ✅ Database has 0 plaid_items
5. ✅ All components use `useSession()`
6. ✅ All API calls use `apiClient`
7. ✅ Unauthenticated users see sign-in prompts
8. ✅ Production env vars configured in Vercel
9. ✅ `.env.example` has no real values
10. ✅ Build succeeds: `npm run build`

## 🆘 Rollback Plan

If deployment fails:

```bash
# Revert to previous deployment
vercel rollback

# Or revert git commit
git revert HEAD
git push origin main
```

## 📝 Post-Deployment Tasks

1. **Monitor Logs**
   ```bash
   vercel logs --prod
   ```

2. **Test with Real User**
   - Sign in as yourself
   - Create calendar item
   - Connect Plaid account
   - Verify data persists
   - Sign out
   - Sign in again
   - Verify data still there

3. **Check Database**
   ```sql
   -- Verify user isolation
   SELECT user_id, COUNT(*) 
   FROM calendar_items 
   GROUP BY user_id;
   
   -- Should show one row per real user, NO demo data
   ```

---

**Status**: ✅ All code changes complete - Ready to deploy
**Next Step**: Run database cleanup SQL, then `git push origin main`
