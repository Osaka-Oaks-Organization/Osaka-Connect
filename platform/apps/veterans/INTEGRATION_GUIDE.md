# Role-Based Auth System Integration Guide

## ✅ Completed Steps

### 1. Dependencies Installed

- ✅ `jose` (already present)
- ✅ `server-only` (installed)

### 2. Auth Infrastructure Created

- ✅ `src/lib/auth/session.ts` - Session encryption/decryption
- ✅ `src/lib/auth/claims.ts` - IdP claim mapping to roles
- ✅ `src/lib/auth/server.ts` - Server-side auth guards

---

## 🔧 Next Steps (Manual Integration Required)

### Step 1: Update `src/routes/registry.ts`

**Add these type definitions at the top:**

```typescript
export type Role = 'veteran' | 'staff' | 'admin';
export type Plane = 'public' | 'veteran' | 'staff';
export type NavGroup = 'main' | 'portal' | 'internal';
```

**Update RouteDef interface:**

```typescript
export interface RouteDef {
  readonly id: string;
  readonly path: string;
  readonly label: string;
  readonly plane: Plane; // ADD THIS
  readonly roles?: readonly Role[]; // CHANGE FROM string[]
  readonly group?: NavGroup | string; // ALLOW NavGroup
  readonly icon?: string;
  readonly keywords?: readonly string[];
  readonly hideInNav?: boolean;
  readonly inNav?: boolean;
  readonly inFooter?: boolean;
  readonly children?: readonly RouteDef[];
}
```

**Add these helper functions at the bottom:**

```typescript
function normalize(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

/** Exact match, else the most specific registered ancestor. */
export function matchRoute(pathname: string): RouteDef | undefined {
  const clean = normalize(pathname);
  const BY_SPECIFICITY = [...ROUTES].sort((a, b) => b.path.length - a.path.length);
  return BY_SPECIFICITY.find(
    (r) => r.path === clean || (r.path !== '/' && clean.startsWith(`${r.path}/`))
  );
}

/** Unregistered paths are treated as public — register a route to protect it. */
export function planeFor(pathname: string): Plane {
  return matchRoute(pathname)?.plane ?? 'public';
}

export function requiredRolesFor(pathname: string): readonly Role[] {
  return matchRoute(pathname)?.roles ?? [];
}

export function hasAnyRole(
  userRoles: readonly Role[] = [],
  required: readonly Role[] = []
): boolean {
  if (required.length === 0) return true;
  return required.some((r) => userRoles.includes(r));
}

export function canAccess(pathname: string, userRoles: readonly Role[] = []): boolean {
  return hasAnyRole(userRoles, requiredRolesFor(pathname));
}

/** Nav items this user is allowed to see, in registry order. */
export function navFor(
  userRoles: readonly Role[] = [],
  group: NavGroup | string
): readonly RouteDef[] {
  return FLAT.filter((r) => r.group === group && !r.hideInNav && hasAnyRole(userRoles, r.roles));
}

/** Where to send someone right after login. Most privileged plane wins. */
export function landingFor(userRoles: readonly Role[] = []): string {
  if (userRoles.includes('admin')) return path('admin');
  if (userRoles.includes('staff')) return path('staff');
  if (userRoles.includes('veteran')) return path('vc.dashboard');
  return path('home');
}
```

**Mark existing routes with plane:**

```typescript
// Public pages (no auth required)
{ id: 'home', path: '/', label: 'Home', plane: 'public', group: 'main', inNav: true },
{ id: 'capabilities', path: '/capabilities', label: 'Capabilities', plane: 'public', group: 'main', inNav: true },
{ id: 'govcon', path: '/government-contracting', label: 'Government Contracting', plane: 'public', group: 'main', inNav: true },

// Veteran pages (Login.gov/ID.me)
{ id: 'vc.dashboard', path: '/dashboard', label: 'Dashboard', plane: 'veteran', roles: ['veteran'], group: 'portal', inNav: true },
{ id: 'vc.claims', path: '/claims', label: 'Claims', plane: 'veteran', roles: ['veteran'], group: 'portal', inNav: true },
{ id: 'vc.benefits', path: '/benefits', label: 'Benefits', plane: 'veteran', roles: ['veteran'], group: 'portal', inNav: true },

// Staff pages (Okta)
{ id: 'staff', path: '/staff', label: 'Staff Portal', plane: 'staff', roles: ['staff', 'admin'], group: 'internal', inNav: true },

// Admin pages (Okta + admin role)
{ id: 'admin', path: '/admin', label: 'Administration', plane: 'staff', roles: ['admin'], group: 'internal', inNav: true },

// Utility page
{ id: 'unauthorized', path: '/unauthorized', label: 'Access denied', plane: 'public', hideInNav: true },
```

---

### Step 2: Create Middleware

**File:** `middleware.ts` (root level, next to `next.config.js`)

```typescript
import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, openSession } from '@/lib/auth/session';
import { LOGIN_START } from '@/lib/auth/claims';
import { hasAnyRole, planeFor, requiredRolesFor } from '@/routes/registry';

/**
 * First line of defense: redirects unauthenticated users to the right login
 * for the plane they asked for, and role-denies before the page renders.
 * Defense in depth only — the layout guards in lib/auth/server.ts are the
 * authoritative check.
 */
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
  // Skip static assets, image optimizer, and the auth handshake routes.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/auth|.*\\..*).*)'],
};
```

---

### Step 3: Create Session Context

**File:** `src/components/auth/session-context.tsx`

```typescript
'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { hasAnyRole, type Role } from '@/routes/registry';

export interface ClientSession {
  email: string;
  name?: string;
  roles: Role[];
  idp: string;
}

const SessionContext = createContext<ClientSession | null>(null);

export function SessionProvider({
  session,
  children,
}: {
  session: ClientSession | null;
  children: ReactNode;
}) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): ClientSession | null {
  return useContext(SessionContext);
}

export function useRoles(): Role[] {
  return useContext(SessionContext)?.roles ?? [];
}

/** <Can roles={['admin']}>…</Can> — hides UI the user cannot use. */
export function Can({
  roles,
  fallback = null,
  children,
}: {
  roles: readonly Role[];
  fallback?: ReactNode;
  children: ReactNode;
}) {
  return hasAnyRole(useRoles(), roles) ? <>{children}</> : <>{fallback}</>;
}
```

---

### Step 4: Create RoleNav Component

**File:** `src/components/nav/RoleNav.tsx`

```typescript
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Icons from 'lucide-react';
import { navFor, type NavGroup } from '@/routes/registry';
import { useRoles } from '@/components/auth/session-context';

function Icon({ name }: { name?: string }) {
  if (!name) return null;
  const Cmp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  return Cmp ? <Cmp className="h-4 w-4 shrink-0" /> : null;
}

export function RoleNav({ group, className }: { group: NavGroup | string; className?: string }) {
  const pathname = usePathname();
  const roles = useRoles();
  const items = navFor(roles, group);

  if (items.length === 0) return null;

  return (
    <nav className={className} aria-label={group === 'internal' ? 'Internal' : 'Main'}>
      <ul className="flex flex-col gap-1">
        {items.map((item) => {
          const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
          return (
            <li key={item.id}>
              <Link
                href={item.path}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-accent font-medium text-accent-foreground'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                ].join(' ')}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
```

---

### Step 5: Update Auth Callbacks

**In `app/api/auth/okta/callback/route.ts`:**

After JWT verification, replace the existing session code with:

```typescript
import { startSession } from '@/lib/auth/server';
import { sessionFromOkta, NoEntitlementError } from '@/lib/auth/claims';
import { landingFor } from '@/routes/registry';

// ... after your jwtVerify() call ...

try {
  const user = sessionFromOkta(payload); // payload from verified JWT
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

**In `app/api/auth/login-gov/callback/route.ts`:**

Similar pattern:

```typescript
import { startSession } from '@/lib/auth/server';
import { sessionFromLoginGov } from '@/lib/auth/claims';
import { landingFor } from '@/routes/registry';

// ... after JWT verification ...

const user = sessionFromLoginGov(payload);
await startSession(user);

const returnTo = req.nextUrl.searchParams.get('returnTo');
const safe = returnTo && /^\/(?!\/)/.test(returnTo) ? returnTo : landingFor(user.roles);

return NextResponse.redirect(new URL(safe, req.url));
```

---

### Step 6: Create Logout Route

**File:** `app/api/auth/logout/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { endSession, getSession } from '@/lib/auth/server';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const session = await getSession();
  await endSession();

  const origin = new URL(request.url).origin;

  if (session?.idp === 'okta' && process.env.OKTA_ISSUER) {
    const logout = new URL(`${process.env.OKTA_ISSUER}/v1/logout`);
    logout.searchParams.set('post_logout_redirect_uri', origin);
    if (process.env.OKTA_CLIENT_ID) {
      logout.searchParams.set('client_id', process.env.OKTA_CLIENT_ID);
    }
    return NextResponse.redirect(logout);
  }

  return NextResponse.redirect(origin);
}
```

---

### Step 7: Create Unauthorized Page

**File:** `app/unauthorized/page.tsx`

```typescript
import Link from 'next/link';
import { getSession } from '@/lib/auth/server';
import { landingFor, path } from '@/routes/registry';

export const metadata = { title: 'Access denied · VeteransConnect' };

export default async function UnauthorizedPage() {
  const session = await getSession();
  const home = session ? landingFor(session.roles) : path('home');

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center gap-4 px-6">
      <p className="text-sm uppercase tracking-widest text-muted-foreground">403</p>
      <h1 className="text-2xl font-semibold">You don&apos;t have access to this page</h1>
      <p className="text-muted-foreground">
        {session
          ? `You're signed in as ${session.email}. This page needs a role your account doesn't have. Ask an administrator to add you to the right group, then sign out and back in.`
          : 'Sign in to continue.'}
      </p>
      <div className="flex gap-3">
        <Link
          href={home}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Go to your home page
        </Link>
        <Link href="/api/auth/logout" className="rounded-md border px-4 py-2 text-sm font-medium">
          Sign out
        </Link>
      </div>
    </main>
  );
}
```

---

### Step 8: Organize Pages into Route Groups (Optional but Recommended)

**Create route group directories:**

```bash
mkdir -p "app/(public)" "app/(veteran)" "app/(staff)"

# Public/marketing pages
git mv app/page.tsx "app/(public)/page.tsx"
git mv app/capabilities "app/(public)/capabilities"
git mv app/government-contracting "app/(public)/government-contracting"
git mv app/contact "app/(public)/contact"

# Veteran portal pages
git mv app/dashboard "app/(veteran)/dashboard"
git mv app/claims "app/(veteran)/claims"
git mv app/benefits "app/(veteran)/benefits"
git mv app/profile "app/(veteran)/profile"

# Staff pages
git mv app/staff "app/(staff)/staff"
git mv app/admin "app/(staff)/admin"
```

**Create layout guards:**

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

### Step 9: Configure Okta Groups

**In Okta Admin Console:**

1. **Directory → Groups** → Create groups:
   - `VC-Staff` - Regular staff access
   - `VC-Admins` - Full admin access

2. **Security → API → default → Claims** → Add claim:
   - Name: `groups`
   - Include in: **ID Token (Always)**
   - Value type: **Groups**
   - Filter: **Starts with** `VC-`

3. Assign users to groups

---

## 🧪 Testing

```bash
# Rebuild container
docker compose -f docker-compose.yml up -d --force-recreate

# Test public access
curl -sI http://localhost:3003/ | grep HTTP

# Test veteran redirect (no session)
curl -sI http://localhost:3003/dashboard | grep -i location
# Should redirect to /api/auth/login-gov

# Test staff redirect (no session)
curl -sI http://localhost:3003/staff | grep -i location
# Should redirect to /api/auth/okta

# Test admin redirect (no session)
curl -sI http://localhost:3003/admin | grep -i location
# Should redirect to /api/auth/okta
```

---

## 📝 Summary

**What this system provides:**

✅ **Three auth planes**: public, veteran (Login.gov), staff (Okta)  
✅ **Role-based access**: veteran, staff, admin  
✅ **Defense in depth**: Middleware + layout guards + server actions  
✅ **Single source of truth**: All routes in `registry.ts`  
✅ **Automatic nav generation**: Role-aware navigation  
✅ **Type-safe**: Full TypeScript support

**Authorization flow:**

1. **Middleware** - Redirects to appropriate login if needed
2. **Layout guard** - Server-side role check before rendering
3. **Server actions** - Individual checks for data access
4. **Client components** - UI hiding only (not security)

**Files created:**

- ✅ `src/lib/auth/session.ts`
- ✅ `src/lib/auth/claims.ts`
- ✅ `src/lib/auth/server.ts`

**Files to create manually:**

- `middleware.ts`
- `src/components/auth/session-context.tsx`
- `src/components/nav/RoleNav.tsx`
- `app/api/auth/logout/route.ts`
- `app/unauthorized/page.tsx`
- `app/(veteran)/layout.tsx`
- `app/(staff)/layout.tsx`

**Files to update:**

- `src/routes/registry.ts` - Add types and helper functions
- `app/api/auth/okta/callback/route.ts` - Use new session system
- `app/api/auth/login-gov/callback/route.ts` - Use new session system

---

**Need help with any step?** Each section is self-contained and can be implemented incrementally. 🚀
