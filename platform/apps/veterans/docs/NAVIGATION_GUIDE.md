# Navigation Architecture — VeteransConnect

**Type-Safe Navigation with Next.js App Router & Route Registry**

---

## Important: Next.js vs React Router

**VeteransConnect uses Next.js 14 with App Router**, not standalone React Router. Next.js provides its own file-system-based routing that's more suitable for our server-rendered, SEO-optimized government contracting site.

### React Router v8 vs Next.js Routing

| Feature            | React Router v8          | Next.js App Router   | Our Choice     |
| ------------------ | ------------------------ | -------------------- | -------------- |
| **Routing Model**  | JavaScript route objects | File-system based    | **Next.js** ✅ |
| **SSR/SSG**        | Requires manual setup    | Built-in             | **Next.js** ✅ |
| **SEO**            | Client-side only         | Server-rendered      | **Next.js** ✅ |
| **Code Splitting** | Manual lazy()            | Automatic            | **Next.js** ✅ |
| **API Routes**     | Separate backend needed  | Built-in `/api`      | **Next.js** ✅ |
| **Deployment**     | Static SPA               | Serverless functions | **Next.js** ✅ |

**Decision:** We use Next.js App Router for routing, but maintain a **centralized route registry** for type-safe link generation, navigation menus, breadcrumbs, and command palette.

---

## Current Architecture

### 1. Route Registry (`src/routes/registry.ts`)

The **single source of truth** for all navigation. Never hardcode URLs in components.

```typescript
// ✅ CORRECT: Use the registry
import { path } from '@/routes/registry';
<Link href={path('capabilities')}>View Capabilities</Link>

// ❌ WRONG: Hardcoded URL
<Link href="/capabilities">View Capabilities</Link>
```

**Benefits:**

- **Type safety:** Typo in route ID = compile error
- **Refactor safety:** Rename URL once, entire app updates
- **Automated checks:** CI can verify all routes are reachable
- **SEO sitemap:** Generate `sitemap.xml` from registry
- **Navigation menus:** Build from registry automatically
- **Command palette:** ⌘K search built from registry

---

### 2. Next.js File Structure

Next.js App Router maps files to routes:

```
app/
├── page.tsx                      → /
├── capabilities/
│   ├── page.tsx                  → /capabilities
│   ├── cloud-migration/
│   │   └── page.tsx              → /capabilities/cloud-migration
│   ├── cybersecurity/
│   │   └── page.tsx              → /capabilities/cybersecurity
│   └── data-analytics/
│       └── page.tsx              → /capabilities/data-analytics
├── contract-vehicles/
│   └── page.tsx                  → /contract-vehicles
├── past-performance/
│   └── page.tsx                  → /past-performance
├── small-business/
│   └── page.tsx                  → /small-business
├── capability-statement/
│   └── page.tsx                  → /capability-statement
├── certifications/
│   └── page.tsx                  → /certifications
├── about/
│   └── page.tsx                  → /about
├── careers/
│   └── page.tsx                  → /careers
├── contact/
│   └── page.tsx                  → /contact
├── accessibility/
│   └── page.tsx                  → /accessibility
├── staff/
│   └── page.tsx                  → /staff (requires auth)
└── admin/
    └── page.tsx                  → /admin (requires admin role)
```

---

## Navigation Patterns

### 1. Type-Safe Links

```tsx
import Link from 'next/link';
import { path } from '@/routes/registry';

// Simple route
<Link href={path('capabilities')}>View Capabilities</Link>

// Route with parameter (if needed in future)
<Link href={path('cap.guide', { slug: 'auth' })}>
  Auth Guide
</Link>

// External link
<Link href="https://sam.gov" target="_blank" rel="noopener">
  SAM.gov
</Link>
```

### 2. Programmatic Navigation

```tsx
'use client';

import { useRouter } from 'next/navigation';
import { path } from '@/routes/registry';

export function MyComponent() {
  const router = useRouter();

  const handleSubmit = async () => {
    // ... form submission
    router.push(path('contact'));
  };

  return <button onClick={handleSubmit}>Submit</button>;
}
```

### 3. Active Link Styling

Next.js doesn't have `NavLink` like React Router. Use `usePathname`:

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { path } from '@/routes/registry';

export function NavItem({ routeId, label }: { routeId: string; label: string }) {
  const pathname = usePathname();
  const href = path(routeId);
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      className={`px-3 py-2 rounded-md ${
        isActive
          ? 'bg-primary text-primary-foreground font-medium'
          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
      }`}
    >
      {label}
    </Link>
  );
}
```

### 4. Breadcrumbs from Registry

```tsx
'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { FLAT } from '@/routes/registry';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  const crumbs = segments.map((_, index) => {
    const path = '/' + segments.slice(0, index + 1).join('/');
    const route = FLAT.find((r) => r.path === path);
    return {
      path,
      label: route?.label ?? decodeURIComponent(segments[index]),
    };
  });

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Home</BreadcrumbLink>
        </BreadcrumbItem>
        {crumbs.map((crumb, i) => (
          <BreadcrumbItem key={crumb.path}>
            <BreadcrumbSeparator />
            {i === crumbs.length - 1 ? (
              <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
            ) : (
              <BreadcrumbLink href={crumb.path}>{crumb.label}</BreadcrumbLink>
            )}
          </BreadcrumbItem>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
```

---

## Building Navigation Menus

### Desktop Navigation

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ROUTES } from '@/routes/registry';
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuContent,
  NavigationMenuLink,
} from '@/components/ui/navigation-menu';

export function MainNav({ userRoles }: { userRoles: string[] }) {
  const pathname = usePathname();

  // Filter routes by user role and visibility
  const visible = ROUTES.filter(
    (route) => route.inNav && (!route.roles || route.roles.some((role) => userRoles.includes(role)))
  );

  return (
    <NavigationMenu>
      <NavigationMenuList>
        {visible.map((route) =>
          route.children?.length ? (
            // Dropdown for routes with children
            <NavigationMenuItem key={route.id}>
              <NavigationMenuTrigger>{route.label}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[520px] grid-cols-2 gap-2 p-4">
                  {route.children
                    .filter(
                      (child) =>
                        child.inNav &&
                        (!child.roles || child.roles.some((r) => userRoles.includes(r)))
                    )
                    .map((child) => (
                      <li key={child.id}>
                        <NavigationMenuLink asChild>
                          <Link
                            href={child.path}
                            className={`block rounded-md p-3 hover:bg-accent ${
                              pathname === child.path ? 'bg-accent font-medium' : ''
                            }`}
                          >
                            {child.label}
                          </Link>
                        </NavigationMenuLink>
                      </li>
                    ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
          ) : (
            // Simple link for routes without children
            <NavigationMenuItem key={route.id}>
              <NavigationMenuLink asChild>
                <Link
                  href={route.path}
                  className={`px-3 py-2 text-sm rounded-md ${
                    pathname === route.path ? 'bg-accent font-medium' : 'hover:bg-accent/50'
                  }`}
                >
                  {route.label}
                </Link>
              </NavigationMenuLink>
            </NavigationMenuItem>
          )
        )}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
```

### Mobile Navigation (Sheet)

```tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu } from 'lucide-react';
import { ROUTES } from '@/routes/registry';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export function MobileNav({ userRoles }: { userRoles: string[] }) {
  const [open, setOpen] = useState(false);

  const visible = ROUTES.filter(
    (route) => route.inNav && (!route.roles || route.roles.some((role) => userRoles.includes(role)))
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Open menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] sm:w-[400px]">
        <nav className="flex flex-col space-y-4">
          {visible.map((route) =>
            route.children?.length ? (
              <Accordion key={route.id} type="single" collapsible>
                <AccordionItem value={route.id}>
                  <AccordionTrigger>{route.label}</AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-col space-y-2 pl-4">
                      {route.children
                        .filter(
                          (child) =>
                            child.inNav &&
                            (!child.roles || child.roles.some((r) => userRoles.includes(r)))
                        )
                        .map((child) => (
                          <Link
                            key={child.id}
                            href={child.path}
                            className="text-sm hover:underline"
                            onClick={() => setOpen(false)}
                          >
                            {child.label}
                          </Link>
                        ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ) : (
              <Link
                key={route.id}
                href={route.path}
                className="text-lg font-medium hover:underline"
                onClick={() => setOpen(false)}
              >
                {route.label}
              </Link>
            )
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
```

---

## Command Palette (⌘K Search)

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { FLAT } from '@/routes/registry';

export function CommandPalette({ userRoles }: { userRoles: string[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filter to navigable routes without parameters
  const items = FLAT.filter(
    (route) =>
      !route.path.includes(':') &&
      (!route.roles || route.roles.some((role) => userRoles.includes(role)))
  );

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Jump to page..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Pages">
          {items.map((route) => (
            <CommandItem
              key={route.id}
              value={`${route.label} ${route.keywords?.join(' ') ?? ''}`}
              onSelect={() => {
                router.push(route.path);
                setOpen(false);
              }}
            >
              {route.label}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
```

---

## Enforcing 4-Click Max Depth

### Automated Check Script

```bash
#!/usr/bin/env node
// scripts/check-route-depth.mjs

import { ROUTES, FLAT } from '../src/routes/registry.ts';

const MAX_DEPTH = 4;

// Build graph of reachable pages
const reachable = new Map([['/home', 0]]);
const queue = [{ path: '/', depth: 0 }];

// All top-level nav items are reachable from everywhere
const topLevel = ROUTES.filter(r => r.inNav)
  .flatMap(r => [r, ...(r.children || [])])
  .filter(r => r.inNav);

while (queue.length) {
  const { depth } = queue.shift();
  if (depth >= MAX_DEPTH) continue;

  for (const target of topLevel) {
    if (!reachable.has(target.path)) {
      reachable.set(target.path, depth + 1);
      queue.push({ path: target.path, depth: depth + 1 });
    }
  }
}

// Check for unreachable routes
const orphans = FLAT.filter(r =>
  !r.path.includes(':') &&
  !reachable.has(r.path)
);

if (orphans.length) {
  console.error(`❌ Routes unreachable in ${MAX_DEPTH} clicks:\n` +
    orphans.map(o => `  ${o.path}`).join('\n'));
  process.exit(1);
}

console.log(`✅ All ${reachable.size} routes reachable in ≤${MAX_DEPTH} clicks`);
```

Add to `package.json`:

```json
{
  "scripts": {
    "check:routes": "node scripts/check-route-depth.mjs",
    "predev": "npm run check:routes",
    "prebuild": "npm run check:routes"
  }
}
```

---

## SEO & Metadata

### Page Metadata

```tsx
// app/capabilities/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Core Capabilities | Osaka Oaks LLC',
  description: 'Cloud engineering, DevSecOps, IAM, and AI/ML services for federal agencies. SDVOSB | CMMC Level 2 | NIST 800-171 compliant.',
  openGraph: {
    title: 'Core Capabilities | Osaka Oaks LLC',
    description: 'Cloud engineering, DevSecOps, IAM, and AI/ML services for federal agencies.',
    url: 'https://veteransconnect.osakaoaks.com/capabilities',
    siteName: 'Osaka Oaks LLC',
    type: 'website',
  },
};

export default function CapabilitiesPage() {
  return (
    // ... page content
  );
}
```

### Dynamic Sitemap

```ts
// app/sitemap.ts
import type { MetadataRoute } from 'next';
import { FLAT } from '@/routes/registry';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://veteransconnect.osakaoaks.com';

  return FLAT.filter((route) => !route.path.includes(':') && !route.roles) // Public routes only
    .map((route) => ({
      url: `${baseUrl}${route.path}`,
      lastModified: new Date(),
      changeFrequency: route.path === '/' ? 'daily' : ('weekly' as const),
      priority: route.path === '/' ? 1.0 : 0.8,
    }));
}
```

---

## Migration Path: Next.js → React Router v8

If you later decide to migrate to standalone React + Vite + React Router v8:

### 1. Install Dependencies

```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install react-router
npm install -D @vitejs/plugin-react tailwindcss @tailwindcss/vite
```

### 2. Convert Registry to React Router Objects

```ts
// src/router.tsx
import { createBrowserRouter } from 'react-router';
import { ROUTES } from './routes/registry';
import RootLayout from './layouts/RootLayout';

function buildRoutes(nodes: RouteNode[]) {
  return nodes.map(node => ({
    path: node.path,
    lazy: () => import(`./pages${node.path}/Page`).then(m => ({ Component: m.default })),
    children: node.children ? buildRoutes(node.children) : undefined,
  }));
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: buildRoutes(ROUTES),
  },
]);
```

### 3. Replace Next.js Links with React Router

```tsx
// Before (Next.js)
import Link from 'next/link';

// After (React Router)
import { Link } from 'react-router';
```

**For this project:** Stay with Next.js. The SSR, SEO, and API routes are critical for a government contracting site.

---

## Summary

| Component           | Implementation                         |
| ------------------- | -------------------------------------- |
| **Routing Engine**  | Next.js App Router                     |
| **Link Generation** | `path()` from `src/routes/registry.ts` |
| **Navigation**      | Registry-driven, RBAC-filtered         |
| **Active Links**    | `usePathname()` + custom logic         |
| **Breadcrumbs**     | Built from registry                    |
| **Command Palette** | ⌘K search over `FLAT` array            |
| **Depth Check**     | Automated script in CI                 |
| **SEO**             | `sitemap.ts` generated from registry   |

**Golden Rule:** Never hardcode URLs. Always use `path(routeId)`.

---

**Last Updated:** 2026-08-03  
**Applies To:** VeteransConnect / Osaka Oaks LLC Public Site
