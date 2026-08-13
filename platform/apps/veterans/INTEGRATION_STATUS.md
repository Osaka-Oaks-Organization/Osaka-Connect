# 🚀 Role-Based Auth Integration Status

## ✅ Completed (Auto-Created)

### Core Auth Infrastructure

- ✅ **`src/lib/auth/session.ts`** - JWT-based session encryption/decryption using `jose`
- ✅ **`src/lib/auth/claims.ts`** - IdP claim mapping (Okta groups → internal roles)
- ✅ **`src/lib/auth/server.ts`** - Server-side auth guards (`getSession`, `requireRoles`)

### React Components

- ✅ **`src/components/auth/session-context.tsx`** - Client session provider & hooks
- ✅ **`src/components/nav/RoleNav.tsx`** - Role-aware navigation component

### Routes & Pages

- ✅ **`app/unauthorized/page.tsx`** - 403 access denied page
- ✅ **`app/api/auth/logout/route.ts`** - Enhanced with Okta SSO logout

### Dependencies

- ✅ **`jose`** - Already installed (JWT library)
- ✅ **`server-only`** - Installed

### Documentation

- ✅ **`INTEGRATION_GUIDE.md`** - Complete step-by-step instructions
- ✅ **`src/routes/registry.ts.backup`** - Backup of original registry

---

## 🔧 Manual Steps Required

### 1. Update Registry (Critical)

**File:** `src/routes/registry.ts`

Add these types at the top:

```typescript
export type Role = 'veteran' | 'staff' | 'admin';
export type Plane = 'public' | 'veteran' | 'staff';
export type NavGroup = 'main' | 'portal' | 'internal';
```

Update the `RouteDef` interface to include `plane`:

```typescript
export interface RouteDef {
  readonly id: string;
  readonly path: string;
  readonly label: string;
  readonly plane: Plane; // ADD THIS
  readonly roles?: readonly Role[];
  // ... rest of fields
}
```

Add helper functions at the bottom (see `INTEGRATION_GUIDE.md` for full code):

- `matchRoute(pathname)`
- `planeFor(pathname)`
- `requiredRolesFor(pathname)`
- `hasAnyRole(userRoles, required)`
- `landingFor(userRoles)`
- `navFor(userRoles, group)`

Mark routes with `plane` property:

- Public pages: `plane: 'public'`
- Veteran pages: `plane: 'veteran', roles: ['veteran']`
- Staff pages: `plane: 'staff', roles: ['staff', 'admin']`
- Admin pages: `plane: 'staff', roles: ['admin']`

---

### 2. Create Middleware

**File:** `middleware.ts` (root level, next to `next.config.js`)

```typescript
import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, openSession } from '@/lib/auth/session';
import { LOGIN_START } from '@/lib/auth/claims';
import { hasAnyRole, planeFor, requiredRolesFor } from '@/routes/registry';

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const plane = planeFor(pathname);

  if (plane === 'public') return NextResponse.next();

  const session = await openSession(req.cookies.get(SESSION_COOKIE)?.value);

  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = LOGIN_START[plane];
    url.search = '';
    url.searchParams.set('returnTo', `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  if (!hasAnyRole(session.roles, requiredRolesFor(pathname))) {
    const url = req.nextUrl.clone();
    url.pathname = '/unauthorized';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/auth|.*\\..*).*)'],
};
```

---

### 3. Update Auth Callbacks

#### Okta Callback

**File:** `app/api/auth/okta/callback/route.ts`

After JWT verification, replace session code:

```typescript
import { startSession } from '@/lib/auth/server';
import { sessionFromOkta, NoEntitlementError } from '@/lib/auth/claims';
import { landingFor } from '@/routes/registry';

// After jwtVerify(...)
try {
  const user = sessionFromOkta(payload);
  await startSession(user);

  const returnTo = req.nextUrl.searchParams.get('returnTo');
  const safe = returnTo && /^\/(?!\/)/.test(returnTo) ? returnTo : landingFor(user.roles);

  return NextResponse.redirect(new URL(safe, req.url));
} catch (err) {
  if (err instanceof NoEntitlementError) {
    return NextResponse.redirect(new URL('/unauthorized', req.url));
  }
  throw err;
}
```

#### Login.gov Callback

**File:** `app/api/auth/login-gov/callback/route.ts`

Similar pattern:

```typescript
import { startSession } from '@/lib/auth/server';
import { sessionFromLoginGov } from '@/lib/auth/claims';
import { landingFor } from '@/routes/registry';

// After JWT verification
const user = sessionFromLoginGov(payload);
await startSession(user);

const returnTo = req.nextUrl.searchParams.get('returnTo');
const safe = returnTo && /^\/(?!\/)/.test(returnTo) ? returnTo : landingFor(user.roles);

return NextResponse.redirect(new URL(safe, req.url));
```

---

### 4. Create Protected Layout Groups

#### Veteran Layout

**File:** `app/(veteran)/layout.tsx`

```typescript
import type { ReactNode } from 'react';
import { requireRoles } from '@/lib/auth/server';
import { SessionProvider } from '@/components/auth/session-context';
import { PortalShell } from '@/components/PortalShell';

export default async function VeteranLayout({ children }: { children: ReactNode }) {
  const session = await requireRoles('veteran', ['veteran']);

  return (
    <SessionProvider
      session={{
        email: session.email,
        name: session.name,
        roles: session.roles,
        idp: session.idp,
      }}
    >
      <PortalShell>{children}</PortalShell>
    </SessionProvider>
  );
}
```

#### Staff Layout

**File:** `app/(staff)/layout.tsx`

```typescript
import type { ReactNode } from 'react';
import { requireRoles } from '@/lib/auth/server';
import { SessionProvider } from '@/components/auth/session-context';

export default async function StaffLayout({ children }: { children: ReactNode }) {
  const session = await requireRoles('staff', ['staff', 'admin']);

  return (
    <SessionProvider
      session={{
        email: session.email,
        name: session.name,
        roles: session.roles,
        idp: session.idp,
      }}
    >
      {children}
    </SessionProvider>
  );
}
```

---

### 5. (Optional) Organize Pages into Route Groups

Create folders and move pages:

```bash
mkdir -p "app/(public)" "app/(veteran)" "app/(staff)"

# Public pages
git mv app/page.tsx "app/(public)/page.tsx"
git mv app/capabilities "app/(public)/capabilities"

# Veteran pages
git mv app/dashboard "app/(veteran)/dashboard"
git mv app/claims "app/(veteran)/claims"
git mv app/benefits "app/(veteran)/benefits"

# Staff pages
git mv app/staff "app/(staff)/staff"
git mv app/admin "app/(staff)/admin"
```

Then add layouts (see step 4).

---

### 6. Configure Okta Groups

**In Okta Admin Console:**

1. **Directory → Groups**
   - Create `VC-Staff` group
   - Create `VC-Admins` group
   - Assign users

2. **Security → API → default → Claims**
   - Add claim: `groups`
   - Include in: ID Token (Always)
   - Value type: Groups
   - Filter: Starts with `VC-`

3. **Verify scope includes `groups`** (should already be in `OKTA_SCOPES`)

---

## 🧪 Testing Plan

### 1. Build & Deploy

```bash
# Rebuild container with new auth system
docker compose -f docker-compose.yml up -d --force-recreate

# Watch logs
docker logs -f veterans-prod
```

### 2. Test Public Access

```bash
curl -sI http://localhost:3003/ | grep "HTTP"
# Expected: HTTP/1.1 200 OK
```

### 3. Test Redirects (No Session)

```bash
# Veteran page should redirect to Login.gov
curl -sI http://localhost:3003/dashboard | grep -i location
# Expected: Location: /api/auth/login-gov?returnTo=/dashboard

# Staff page should redirect to Okta
curl -sI http://localhost:3003/staff | grep -i location
# Expected: Location: /api/auth/okta?returnTo=/staff

# Admin page should redirect to Okta
curl -sI http://localhost:3003/admin | grep -i location
# Expected: Location: /api/auth/okta?returnTo=/admin
```

### 4. Test Role Access (With Session)

After logging in as different roles:

| Role        | Can Access                   | Cannot Access (→ /unauthorized) |
| ----------- | ---------------------------- | ------------------------------- |
| **veteran** | `/`, `/dashboard`, `/claims` | `/staff`, `/admin`              |
| **staff**   | `/`, `/staff`                | `/dashboard`, `/admin`          |
| **admin**   | `/`, `/staff`, `/admin`      | `/dashboard`                    |

### 5. Test Logout

```bash
# Should redirect back to home
curl -sI http://localhost:3003/api/auth/logout | grep -i location

# With Okta session, should redirect to Okta logout endpoint
# then back to site origin
```

---

## 📋 Checklist

Copy this to track your progress:

```
Core System (Auto-Created)
- [x] Auth infrastructure files
- [x] Session context & hooks
- [x] RoleNav component
- [x] Logout route
- [x] Unauthorized page

Manual Integration (Your Action Required)
- [ ] Update registry.ts with types & helpers
- [ ] Create middleware.ts
- [ ] Update Okta callback
- [ ] Update Login.gov callback
- [ ] Create (veteran) layout
- [ ] Create (staff) layout
- [ ] Configure Okta groups & claims
- [ ] Test redirects
- [ ] Test role access
- [ ] Verify logout flow
```

---

## 🔒 Security Notes

**Authorization Layers (Defense in Depth):**

1. **Middleware** - UX redirect only, can be bypassed
2. **Layout Guards** (`requireRoles()`) - **Authoritative** server-side check
3. **Server Actions** - Must call `requireRoles()` individually
4. **Client Components** (`<Can>`, `RoleNav`) - UI hiding only, **not security**

**Never rely on middleware alone!** Always call `requireRoles()` in:

- Protected layouts
- API route handlers
- Server actions that read/write data

---

## 📚 Reference

**Key Files:**

- Auth system: `src/lib/auth/*`
- Registry: `src/routes/registry.ts`
- Components: `src/components/auth/*`, `src/components/nav/*`
- Middleware: `middleware.ts`

**Documentation:**

- Full guide: `INTEGRATION_GUIDE.md`
- This status: `INTEGRATION_STATUS.md`
- Original README: See archive files

---

## 🆘 Need Help?

**Common Issues:**

1. **TypeScript errors in registry.ts**
   - Make sure to add the `Role`, `Plane`, `NavGroup` types
   - Update `RouteDef` interface
   - Add helper functions

2. **Middleware not protecting routes**
   - Check `middleware.ts` exists at root level
   - Verify `config.matcher` pattern
   - Ensure registry helpers are working

3. **Users getting unauthorized**
   - Check Okta groups claim is configured
   - Verify users are in `VC-Staff` or `VC-Admins`
   - Confirm group names match `OKTA_GROUP_ROLES`

4. **Session not persisting**
   - Verify `SESSION_SECRET` is ≥32 chars
   - Check cookie domain/secure settings
   - Look for JWT verification errors in logs

---

**Ready to integrate?** Start with Step 1 (Update Registry) 🚀
