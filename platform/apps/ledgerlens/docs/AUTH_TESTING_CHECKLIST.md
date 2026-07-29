# ✅ Authentication System Testing Checklist

## Quick Test Commands

```bash
# Start the dev server
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
pnpm dev

# Open in browser
open http://localhost:3001
```

---

## 🧪 Test Scenarios

### 1. ✅ Landing Page (Public)

**URL:** http://localhost:3001/

**Expected:**
- [ ] Page loads without login
- [ ] Navigation shows: Home, Features, About, Contact, Sign In
- [ ] Theme toggle works
- [ ] "Start tracking" button visible

---

### 2. ✅ Protected Route Redirect

**URL:** http://localhost:3001/workspace

**Expected:**
- [ ] Redirects to `/login?callbackUrl=/workspace`
- [ ] Login page shows
- [ ] "Sign in with Okta" button visible

---

### 3. ✅ Login Flow

**Steps:**
1. Visit http://localhost:3001/login
2. Click "Sign in with Okta"
3. Enter credentials on Okta
4. Complete authentication

**Expected:**
- [ ] Redirects to Okta login page
- [ ] After login, redirects back to app
- [ ] **Regular user:** Redirects to `/workspace`
- [ ] **Admin user:** Redirects to `/admin`

---

### 4. ✅ Navigation After Login

**Expected (Regular User):**
- [ ] Navigation shows: Dashboard, Ledger, Activity
- [ ] User avatar appears (top right)
- [ ] Theme toggle still visible
- [ ] No "Sign In" button

**Expected (Admin User):**
- [ ] Same as regular user
- [ ] Admin badge in profile dropdown
- [ ] "Admin Panel" link visible

---

### 5. ✅ User Profile Page

**URL:** http://localhost:3001/profile

**Expected:**
- [ ] Shows user name and email
- [ ] Shows role badges (admin/user)
- [ ] Personal information section
- [ ] Account access details
- [ ] "Sign Out" button
- [ ] **If admin:** Red "Administrator Access" section with link to admin dashboard

---

### 6. ✅ User Avatar Dropdown

**Steps:**
1. Click user avatar (top right)

**Expected:**
- [ ] Dropdown menu appears
- [ ] Shows user name and email
- [ ] Profile link
- [ ] Settings link
- [ ] Sign Out link (red)
- [ ] **If admin:** "Admin Panel" option visible

---

### 7. ✅ Admin Dashboard (Admin Only)

**URL:** http://localhost:3001/admin

**Expected (Admin User):**
- [ ] Admin dashboard loads
- [ ] Shows admin panel with red badge
- [ ] Quick action buttons visible
- [ ] Can navigate to Users, Analytics, Settings

**Expected (Regular User):**
- [ ] Redirects to `/unauthorized`
- [ ] Shows "Access Denied" page
- [ ] "Go to Workspace" button visible

---

### 8. ✅ Unauthorized Page

**URL:** http://localhost:3001/admin (as regular user)

**Expected:**
- [ ] "Access Denied" message
- [ ] Red block icon
- [ ] "Go to Workspace" button
- [ ] "Go Home" button

---

### 9. ✅ Admin Bypass Test

**As Admin User:**
- [ ] Can access `/workspace` ✅
- [ ] Can access `/dashboard` ✅
- [ ] Can access `/profile` ✅
- [ ] Can access `/admin` ✅
- [ ] Can access `/settings` ✅
- [ ] All routes accessible ✅

**As Regular User:**
- [ ] Can access `/workspace` ✅
- [ ] Can access `/dashboard` ✅
- [ ] Can access `/profile` ✅
- [ ] **Cannot** access `/admin` ❌ → Redirects to `/unauthorized`

---

### 10. ✅ Callback URL Preservation

**Steps:**
1. Visit http://localhost:3001/workspace (not logged in)
2. Should redirect to `/login?callbackUrl=/workspace`
3. Log in

**Expected:**
- [ ] After login, redirects to `/workspace` (not home page)
- [ ] User lands on the originally requested page

---

### 11. ✅ Admin Access Error

**Steps:**
1. Log out
2. Visit http://localhost:3001/admin
3. Should redirect to `/login?error=AdminAccessRequired`

**Expected:**
- [ ] Login page shows yellow warning box
- [ ] Message: "Administrator Access Required"
- [ ] Can still log in normally

---

### 12. ✅ Sign Out Flow

**Steps:**
1. Click user avatar
2. Click "Sign Out"

**Expected:**
- [ ] Session destroyed
- [ ] Redirects to home page (`/`)
- [ ] Navigation shows "Sign In" button again
- [ ] Cannot access protected routes

---

## 🔍 Backend Verification

### Check Session Data

Add this to any page to debug:

```typescript
import { auth } from '@/lib/auth';

export default async function TestPage() {
  const session = await auth();
  
  return (
    <pre>{JSON.stringify(session, null, 2)}</pre>
  );
}
```

### Expected Session Structure

```json
{
  "user": {
    "id": "person_123",
    "name": "John Doe",
    "email": "john@example.com",
    "oktaSub": "okta_user_id",
    "groups": ["users", "admins"],
    "roles": ["admin", "user"],
    "givenName": "John",
    "familyName": "Doe"
  },
  "expires": "2024-12-31T23:59:59Z"
}
```

---

## 📊 Database Verification

### Check User Grants

```sql
-- Check if user has grant record
SELECT * FROM app_grant
WHERE person_id = 'YOUR_PERSON_ID'
AND app_id = 'ledgerlens';

-- Expected result:
-- id | person_id | app_id     | org_id | roles
-- 1  | person_123| ledgerlens | NULL   | {admin,user}
```

### Make User Admin

```sql
-- Add admin role
UPDATE app_grant
SET roles = ARRAY['admin', 'user']
WHERE person_id = 'YOUR_PERSON_ID'
AND app_id = 'ledgerlens';

-- Verify
SELECT roles FROM app_grant
WHERE person_id = 'YOUR_PERSON_ID';
```

---

## 🐛 Troubleshooting

### Issue: Session is null after login

**Check:**
1. Environment variables set in `.env.local`:
   ```bash
   NEXTAUTH_URL=http://localhost:3001
   NEXTAUTH_SECRET=your-secret
   OKTA_ORG_URL=https://your-org.okta.com
   OKTA_CLIENT_ID=your_client_id
   OKTA_CLIENT_SECRET=your_client_secret
   ```

2. Restart dev server after changing env vars

### Issue: Admin can't access admin routes

**Check:**
1. User has admin role in database:
   ```sql
   SELECT roles FROM app_grant WHERE person_id = 'YOUR_ID';
   ```

2. Session contains admin role:
   ```typescript
   const session = await auth();
   console.log(session?.user?.roles); // Should include 'admin'
   ```

3. Clear browser cookies and re-login

### Issue: Infinite redirect loop

**Check:**
1. `/login` is in `publicRoutes` array in `middleware.ts`
2. `NEXTAUTH_URL` matches your dev server URL
3. Clear browser cache and cookies

### Issue: Profile page shows "Not provided"

**Check:**
1. Okta claims include required fields (name, email, given_name, family_name)
2. Profile client resolves successfully
3. Session callback populates user data

---

## 🎯 Quick Commands

```bash
# Check if server is running
lsof -i :3001

# Restart server
# Ctrl+C to stop, then:
pnpm dev

# Check environment variables
cat .env.local

# View logs in real-time
pnpm dev | grep -i auth

# Type check
pnpm run type-check

# Lint check
pnpm run lint
```

---

## ✅ All Tests Passed?

If all checkboxes above are checked, your authentication system is working correctly! 🎉

**Key Features Verified:**
- ✅ Public routes accessible without login
- ✅ Protected routes redirect to login
- ✅ Login preserves callback URL
- ✅ User profile displays correctly
- ✅ Admin bypass works
- ✅ Role-based access control enforced
- ✅ Backend verification via database
- ✅ Session management functional

---

## 📚 Documentation

See detailed guides:
- `AUTH_SYSTEM_GUIDE.md` - Complete system documentation
- `ROUTING_AUTH_THEME_GUIDE.md` - Routing and theme guide
- `DOCKER_DEV_GUIDE.md` - Docker development setup

---

**Happy testing!** 🚀
