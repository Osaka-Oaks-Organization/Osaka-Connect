# 🔐 Complete Authentication System Guide

## Overview

LedgerLens now has a full authentication system with:
- ✅ Login with Okta SSO
- ✅ Auto-redirect after login
- ✅ User profile page
- ✅ Backend verification with database
- ✅ Role-based access control (RBAC)
- ✅ **Admin bypass** for administrators

---

## 🚀 Authentication Flow

### 1. User Visits Protected Route

```
User visits /workspace (protected)
  ↓
Middleware: No session detected
  ↓
Redirect to /login?callbackUrl=/workspace
```

### 2. User Logs In

```
User clicks "Sign in with Okta"
  ↓
Redirected to Okta for authentication
  ↓
User enters credentials
  ↓
Okta redirects back to app with token
  ↓
NextAuth creates session
  ↓
Backend verification (auth.ts):
  - Profile resolution (person_id)
  - Role assignment from groups
  - Database grant creation/update
  ↓
Redirect to callbackUrl (/workspace)
  ↓
✅ User now authenticated
```

### 3. After Login Navigation

**Regular User:**
- Redirected to `/workspace` (main app)
- Can access: Dashboard, Workspace, Profile, Settings
- **Cannot access:** `/admin` routes

**Admin User:**
- Redirected to `/admin` (admin dashboard)
- Can access: **ALL routes** (admin bypass)
- Has admin badge in profile

---

## 🛡️ Role-Based Access Control (RBAC)

### Available Roles

1. **`admin`** - Full system access, admin dashboard
2. **`user`** - Standard user access
3. **`readonly`** - Read-only access (future use)

### How Roles Are Assigned

Roles are determined by Okta groups during sign-in:

**File:** `src/lib/auth.ts` → `signIn` callback

```typescript
// Extract roles from Okta groups
const roles = systemRolesFromGroups(oktaProfile.groups);
if (roles.length === 0) {
  roles.push('user'); // Default role
}

// Store in database
await sql`
  INSERT INTO app_grant (person_id, app_id, roles)
  VALUES (${resolvedProfile.person_id}, 'ledgerlens', ${roles})
`;
```

### Role Storage

Roles are stored in two places:

1. **Database** (`app_grant` table)
   ```sql
   SELECT roles FROM app_grant
   WHERE person_id = ? AND app_id = 'ledgerlens'
   ```

2. **JWT Token** (session)
   ```typescript
   session.user.roles = ['admin', 'user']
   ```

---

## 🔑 Admin Bypass System

### How It Works

Admins can access **ALL routes** without restrictions.

**File:** `src/middleware.ts`

```typescript
// Check if user is admin
const userRoles = (token?.roles as string[]) || [];
const isAdmin = userRoles.includes('admin');

if (isAdmin) {
  // Admin bypass: Full access to everything
  if (pathname === '/login') {
    return NextResponse.redirect(new URL('/admin', request.url));
  }
  return NextResponse.next(); // Allow access to ANY route
}
```

### Admin-Only Routes

These routes are restricted to admins only:

- `/admin` - Admin dashboard
- `/admin/users` - User management
- `/admin/analytics` - System analytics
- `/admin/settings` - System settings
- `/api/admin/*` - Admin API endpoints

**Non-admins** trying to access these routes:
- Redirected to `/unauthorized`

---

## 📁 File Structure

```
src/
├── app/
│   ├── page.tsx                      # Landing page (public)
│   ├── login/page.tsx                # Login page
│   ├── profile/page.tsx              # User profile (protected)
│   ├── unauthorized/page.tsx         # Access denied page
│   ├── admin/
│   │   └── page.tsx                  # Admin dashboard (admin only)
│   ├── workspace/
│   │   └── page.tsx                  # Main app (protected)
│   └── dashboard/page.tsx            # Dashboard (protected)
│
├── middleware.ts                     # Auth guard + admin bypass
│
├── lib/
│   ├── auth.ts                       # NextAuth config + backend verification
│   └── rbac.ts                       # Role-based access control utilities
│
└── components/
    └── AuthNav.tsx                   # Navigation with user profile
```

---

## 🎯 Route Protection

### Public Routes (No Auth Required)

```typescript
const publicRoutes = [
  '/',           // Landing page
  '/features',   // Features page
  '/about',      // About page
  '/contact',    // Contact page
  '/login',      // Login page
];
```

### Protected Routes (Auth Required)

```typescript
const protectedRoutes = [
  '/dashboard',
  '/ledger',
  '/activity',
  '/profile',
  '/settings',
  '/workspace',
  '/transactions',
  '/forecast',
];
```

### Admin-Only Routes

```typescript
const adminRoutes = [
  '/admin',
  '/api/admin',
];
```

---

## 👤 User Profile System

### Profile Page

**URL:** `/profile`

**Features:**
- User avatar with initials
- Full name and email
- Role badges (admin/user)
- Personal information
- Account access details
- Admin panel link (if admin)

**Backend Verification:**
```typescript
const session = await auth();

// Session includes:
{
  user: {
    id: "person_id",
    name: "John Doe",
    email: "john@example.com",
    roles: ["admin", "user"],
    oktaSub: "okta_user_id",
    groups: ["admins", "users"],
    givenName: "John",
    familyName: "Doe"
  }
}
```

### Profile in Navigation

**Component:** `src/components/AuthNav.tsx`

When logged in, navigation shows:
- User avatar (top right)
- Dropdown menu:
  - Profile
  - Settings
  - Sign Out

---

## 🔧 RBAC Utilities

**File:** `src/lib/rbac.ts`

### Check Admin

```typescript
import { isAdmin } from '@/lib/rbac';

const session = await auth();
if (isAdmin(session)) {
  // User is admin
}
```

### Check Specific Role

```typescript
import { hasRole } from '@/lib/rbac';

if (hasRole(session, 'admin')) {
  // Show admin features
}
```

### Check Any Role

```typescript
import { hasAnyRole } from '@/lib/rbac';

if (hasAnyRole(session, ['admin', 'user'])) {
  // Show features for admins OR users
}
```

### Check Edit Permission

```typescript
import { canEdit } from '@/lib/rbac';

if (canEdit(session)) {
  // User can modify data (admin or user)
}
```

### Get Display Name

```typescript
import { getUserDisplayName } from '@/lib/rbac';

const displayName = getUserDisplayName(session);
// Returns: "John Doe" or email or "Guest"
```

---

## 🔐 Backend Verification

### Database Schema

**Table:** `app_grant`

```sql
CREATE TABLE app_grant (
  id SERIAL PRIMARY KEY,
  person_id VARCHAR NOT NULL,
  app_id VARCHAR NOT NULL,
  org_id VARCHAR,
  roles TEXT[] NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Sign-In Verification Flow

**File:** `src/lib/auth.ts` → `signIn` callback

1. **Resolve Profile**
   ```typescript
   const resolvedProfile = await profileClient.resolve({
     idp: 'okta',
     external_sub: oktaProfile.external_sub,
     verified_email: oktaProfile.verified_email,
     // ...
   });
   ```

2. **Assign Roles**
   ```typescript
   const roles = systemRolesFromGroups(oktaProfile.groups);
   if (roles.length === 0) {
     roles.push('user');
   }
   ```

3. **Create/Update Grant**
   ```typescript
   const existingGrant = await sql`
     SELECT id, roles FROM app_grant
     WHERE person_id = ${person_id}
   `;

   if (existingGrant.length === 0) {
     await sql`INSERT INTO app_grant (person_id, app_id, roles)`;
   } else {
     await sql`UPDATE app_grant SET roles = ${mergedRoles}`;
   }
   ```

4. **Load Roles Into Session**
   ```typescript
   // In jwt() callback
   const grants = await sql`
     SELECT roles FROM app_grant
     WHERE person_id = ${token.id}
   `;
   token.roles = grants[0].roles;

   // In session() callback
   session.user.roles = token.roles;
   ```

---

## 🛠️ How to Make a User Admin

### Option 1: Update Database Directly

```sql
UPDATE app_grant
SET roles = ARRAY['admin', 'user']
WHERE person_id = 'YOUR_PERSON_ID'
AND app_id = 'ledgerlens';
```

### Option 2: Add to Okta Admin Group

1. In Okta admin console
2. Add user to group named `admins` or similar
3. Ensure group is mapped in Okta claims
4. User signs in again
5. Role automatically assigned from group

### Option 3: Programmatically

Create an admin API endpoint (protected):

```typescript
// src/app/api/admin/grant-admin/route.ts
import { sql } from '@/lib/db';

export async function POST(request: Request) {
  const { personId } = await request.json();
  
  await sql`
    UPDATE app_grant
    SET roles = array_append(roles, 'admin')
    WHERE person_id = ${personId}
    AND NOT ('admin' = ANY(roles))
  `;

  return Response.json({ success: true });
}
```

---

## 🧪 Testing the System

### 1. Test Public Access

```bash
# Start dev server
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
pnpm dev

# Visit public routes (no auth needed)
open http://localhost:3001/
open http://localhost:3001/features
open http://localhost:3001/about
```

### 2. Test Protected Routes

```bash
# Try to access protected route
open http://localhost:3001/workspace

# Should redirect to:
http://localhost:3001/login?callbackUrl=/workspace
```

### 3. Test Login Flow

1. Visit http://localhost:3001/login
2. Click "Sign in with Okta"
3. Enter Okta credentials
4. After login, check:
   - ✅ Redirected to `/workspace`
   - ✅ Navigation shows user avatar
   - ✅ Can access `/profile`
   - ✅ Profile shows correct info

### 4. Test User Profile

```bash
open http://localhost:3001/profile
```

Should show:
- User name and email
- Role badges
- Personal info
- Account details

### 5. Test Admin Access

**As Regular User:**
```bash
open http://localhost:3001/admin
# Should redirect to /unauthorized
```

**As Admin User:**
```bash
open http://localhost:3001/admin
# Should show admin dashboard
```

### 6. Test Admin Bypass

**As Admin:**
- Can access `/workspace` ✅
- Can access `/dashboard` ✅
- Can access `/admin` ✅
- Can access `/api/admin/*` ✅
- All routes accessible ✅

**As Regular User:**
- Can access `/workspace` ✅
- Can access `/dashboard` ✅
- **Cannot** access `/admin` ❌ → `/unauthorized`

---

## 🚨 Error Handling

### AdminAccessRequired Error

**URL:** `/login?error=AdminAccessRequired`

Shown when:
- Unauthenticated user tries to access `/admin`

**How to handle:**
```typescript
const error = searchParams?.get('error');

if (error === 'AdminAccessRequired') {
  // Show: "This page requires administrator access"
}
```

### Access Denied (Unauthorized Page)

**URL:** `/unauthorized`

Shown when:
- Authenticated user (non-admin) tries to access admin routes

---

## 📚 API Examples

### Get Current User (Server Component)

```typescript
import { auth } from '@/lib/auth';

export default async function MyPage() {
  const session = await auth();
  
  if (!session) {
    return <div>Not logged in</div>;
  }

  return (
    <div>
      <h1>Hello, {session.user.name}!</h1>
      <p>Roles: {session.user.roles?.join(', ')}</p>
    </div>
  );
}
```

### Get Current User (Client Component)

```typescript
'use client';
import { useSession } from 'next-auth/react';

export function MyComponent() {
  const { data: session, status } = useSession();

  if (status === 'loading') return <div>Loading...</div>;
  if (!session) return <div>Not logged in</div>;

  return (
    <div>
      <h1>Hello, {session.user.name}!</h1>
      <p>Email: {session.user.email}</p>
    </div>
  );
}
```

### Protect API Route

```typescript
// src/app/api/protected/route.ts
import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await auth();

  if (!session) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  return NextResponse.json({
    message: 'Protected data',
    user: session.user.name,
  });
}
```

### Admin-Only API Route

```typescript
// src/app/api/admin/users/route.ts
import { auth } from '@/lib/auth';
import { isAdmin } from '@/lib/rbac';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await auth();

  if (!session || !isAdmin(session as any)) {
    return NextResponse.json(
      { error: 'Admin access required' },
      { status: 403 }
    );
  }

  // Admin-only logic
  return NextResponse.json({ users: [] });
}
```

---

## 🎨 UI Components

### Show Content Based on Role

```typescript
import { auth } from '@/lib/auth';
import { isAdmin } from '@/lib/rbac';

export default async function MyPage() {
  const session = await auth();

  return (
    <div>
      <h1>Dashboard</h1>
      
      {/* Show to everyone */}
      <div>Public content</div>

      {/* Show only to logged-in users */}
      {session && (
        <div>Authenticated content</div>
      )}

      {/* Show only to admins */}
      {isAdmin(session as any) && (
        <div>Admin-only content</div>
      )}
    </div>
  );
}
```

### Conditional Navigation Links

```typescript
{session && (
  <Link href="/profile">Profile</Link>
)}

{isAdmin(session as any) && (
  <Link href="/admin">Admin Panel</Link>
)}
```

---

## ✅ Summary

### What You Now Have

✅ **Complete auth system** with Okta SSO  
✅ **Login/redirect flow** that remembers intended destination  
✅ **User profile page** with full account details  
✅ **Backend verification** via database and JWT  
✅ **Role-based access control** (admin, user, readonly)  
✅ **Admin bypass** for full system access  
✅ **Protected routes** via middleware  
✅ **Admin dashboard** for system management  
✅ **Unauthorized page** for access denial  

### Key Features

🔐 **Authentication**
- Okta SSO integration
- JWT session management
- 30-day session expiry
- Secure token handling

👤 **User Management**
- Profile resolution with person_id
- Role assignment from Okta groups
- Database grant storage
- Session enrichment with roles

🛡️ **Authorization**
- Middleware route protection
- Admin bypass logic
- Role-based permissions
- Access control utilities

🎯 **User Experience**
- Auto-redirect after login
- User profile page
- Navigation with avatar
- Role badges and indicators

---

## 🚀 Quick Start

```bash
# 1. Start development server
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
pnpm dev

# 2. Visit landing page
open http://localhost:3001

# 3. Try to access protected route
open http://localhost:3001/workspace
# → Redirects to login

# 4. Log in with Okta
# → Redirects back to /workspace

# 5. View profile
open http://localhost:3001/profile

# 6. If admin, access admin panel
open http://localhost:3001/admin
```

---

**You're all set!** 🎉
