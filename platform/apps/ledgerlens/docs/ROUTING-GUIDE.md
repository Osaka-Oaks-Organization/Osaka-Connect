# LedgerLens Routing Guide

Complete routing structure using Next.js 14 App Router, Tailwind CSS, shadcn/ui, and advanced JavaScript.

---

## 🚀 Dev Server

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
pnpm dev
```

**Running at:** http://localhost:3001

---

## 📁 Current Folder Structure

```
ledgerlens/
├── src/
│   ├── app/                          # Next.js App Router (React Server Components)
│   │   ├── layout.tsx               # Root layout with ThemeProvider
│   │   ├── page.tsx                 # Landing page → /
│   │   ├── globals.css              # Tailwind + theme CSS variables
│   │   │
│   │   ├── dashboard/
│   │   │   └── page.tsx            # → /dashboard
│   │   │
│   │   ├── transactions/
│   │   │   ├── page.tsx            # → /transactions
│   │   │   └── new/
│   │   │       └── page.tsx        # → /transactions/new
│   │   │
│   │   ├── forecast/
│   │   │   └── page.tsx            # → /forecast
│   │   │
│   │   ├── settings/
│   │   │   └── page.tsx            # → /settings
│   │   │
│   │   ├── workspace/
│   │   │   ├── page.tsx            # → /workspace
│   │   │   ├── budget/
│   │   │   │   └── page.tsx        # → /workspace/budget
│   │   │   ├── documents/
│   │   │   │   └── page.tsx        # → /workspace/documents
│   │   │   └── math/
│   │   │       └── page.tsx        # → /workspace/math
│   │   │
│   │   └── api/
│   │       └── [...routes]         # API endpoints
│   │
│   ├── components/
│   │   ├── navigation.tsx          # Main nav with routing
│   │   ├── app-layout.tsx          # Wrapper component
│   │   ├── theme-provider.tsx      # Dark mode provider
│   │   ├── theme-toggle.tsx        # Theme switcher
│   │   └── ui/                     # shadcn/ui components
│   │       ├── button.tsx
│   │       ├── dropdown-menu.tsx
│   │       └── ...
│   │
│   ├── lib/
│   │   ├── utils.ts                # cn() utility
│   │   ├── parser.ts               # Advanced parsers & aggregators
│   │   └── dev-tools.ts            # Developer utilities
│   │
│   ├── domain/                      # Domain models
│   ├── infra/                       # Infrastructure
│   └── ports/                       # Ports (DDD)
│
├── tailwind.config.js               # Tailwind with dark mode
├── postcss.config.js                # PostCSS config
├── components.json                  # shadcn/ui config
├── next.config.js                   # Next.js config
├── tsconfig.json                    # TypeScript config
└── package.json                     # Dependencies
```

---

## 🗺️ Routes Map

### Public Pages

| URL | File | Description | Status |
|-----|------|-------------|--------|
| `/` | `src/app/page.tsx` | Landing page with hero | ✅ |
| `/workspace` | `src/app/workspace/page.tsx` | Main workspace | ✅ |
| `/workspace/budget` | `src/app/workspace/budget/page.tsx` | Budget tracking | ✅ |
| `/workspace/documents` | `src/app/workspace/documents/page.tsx` | PDF upload & OCR | ✅ |
| `/workspace/math` | `src/app/workspace/math/page.tsx` | Math lab | ✅ |

### Authenticated Pages

| URL | File | Description | Status |
|-----|------|-------------|--------|
| `/dashboard` | `src/app/dashboard/page.tsx` | Financial overview | ✅ |
| `/transactions` | `src/app/transactions/page.tsx` | Transaction list | ✅ |
| `/transactions/new` | `src/app/transactions/new/page.tsx` | Add transaction | ✅ |
| `/forecast` | `src/app/forecast/page.tsx` | 30-90 day forecast | ✅ |
| `/settings` | `src/app/settings/page.tsx` | Settings | ✅ |

---

## 🎨 Tech Stack

### Frontend
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS 3.4+ with CSS variables
- **Components:** shadcn/ui (Radix UI primitives)
- **Icons:** Lucide React
- **Theme:** next-themes (dark/light mode)

### Advanced JavaScript Features
- ✅ **Async/Await** - Modern async patterns
- ✅ **Generators** - Data streaming
- ✅ **Map/Set** - Efficient data structures
- ✅ **Proxy** - Reactive patterns
- ✅ **WeakMap** - Memory-efficient caching
- ✅ **Promise.all/allSettled** - Parallel operations
- ✅ **Optional chaining** - Safe property access
- ✅ **Nullish coalescing** - Default values
- ✅ **Destructuring** - Clean code patterns
- ✅ **Spread/Rest** - Array/object operations

### Utilities
- **Parsers:** CSV, JSON, transaction extraction (`src/lib/parser.ts`)
- **Aggregators:** Data grouping, filtering, mapping
- **Dev Tools:** Logger, performance monitor, validators (`src/lib/dev-tools.ts`)

---

## 🧭 Navigation Component

```typescript
// src/components/navigation.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from './theme-toggle';

export function Navigation() {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Home' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/transactions', label: 'Transactions' },
    { href: '/forecast', label: 'Forecast' },
    { href: '/workspace', label: 'Workspace' },
    { href: '/settings', label: 'Settings' },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full border-b">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold">
          LedgerLens
        </Link>
        
        <div className="flex items-center gap-6">
          {links.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={isActive ? 'text-primary' : 'text-muted-foreground'}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <ThemeToggle />
      </div>
    </nav>
  );
}
```

---

## 🎭 Layout System

### Root Layout
```typescript
// src/app/layout.tsx
import { ThemeProvider } from '@/components/theme-provider';
import './globals.css';

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system">
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
```

### App Layout Wrapper
```typescript
// src/components/app-layout.tsx
import { Navigation } from './navigation';

export function AppLayout({ children }) {
  return (
    <>
      <Navigation />
      {children}
    </>
  );
}
```

### Page Template
```typescript
// Example page structure
import { AppLayout } from '@/components/app-layout';

export default function PageName() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-4xl font-bold mb-8">Page Title</h1>
          {/* Content */}
        </div>
      </div>
    </AppLayout>
  );
}
```

---

## 🎨 Tailwind CSS Usage

### Color System
```tsx
<div className="bg-background text-foreground">
  <div className="bg-card border border-border">
    <button className="bg-primary text-primary-foreground">
      Primary Button
    </button>
    <button className="bg-secondary text-secondary-foreground">
      Secondary Button
    </button>
  </div>
</div>
```

### Responsive Design
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {/* Responsive grid */}
</div>
```

### Dark Mode
```tsx
<div className="bg-white dark:bg-gray-900">
  <p className="text-black dark:text-white">
    Automatically switches with theme
  </p>
</div>
```

---

## 🔌 Adding New Routes

### 1. Create Page File
```bash
mkdir -p src/app/reports
touch src/app/reports/page.tsx
```

### 2. Add Page Component
```typescript
// src/app/reports/page.tsx
import { Metadata } from 'next';
import { AppLayout } from '@/components/app-layout';

export const metadata: Metadata = {
  title: 'Reports | LedgerLens',
  description: 'Financial reports',
};

export default function ReportsPage() {
  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-4xl font-bold mb-8">Reports</h1>
          {/* Content */}
        </div>
      </div>
    </AppLayout>
  );
}
```

### 3. Add to Navigation
```typescript
// src/components/navigation.tsx
const links = [
  // ... existing links
  { href: '/reports', label: 'Reports' },
];
```

---

## 🔐 Protected Routes (Future)

Add middleware for authentication:

```typescript
// middleware.ts (in root)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth-token');
  
  if (!token && isProtectedRoute(request.nextUrl.pathname)) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/transactions/:path*'],
};
```

---

## 📊 Dynamic Routes

Create dynamic routes with brackets:

```bash
mkdir -p src/app/transactions/[id]
touch src/app/transactions/[id]/page.tsx
```

```typescript
// src/app/transactions/[id]/page.tsx
export default function TransactionDetail({
  params,
}: {
  params: { id: string };
}) {
  return (
    <AppLayout>
      <h1>Transaction {params.id}</h1>
    </AppLayout>
  );
}
```

**Accessible at:** `/transactions/123`, `/transactions/abc`, etc.

---

## 🌐 API Routes

Create API endpoints:

```typescript
// src/app/api/transactions/route.ts
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ transactions: [] });
}

export async function POST(request: Request) {
  const body = await request.json();
  // Handle transaction creation
  return NextResponse.json({ success: true });
}
```

**Accessible at:** `http://localhost:3001/api/transactions`

---

## ✅ Testing Routes

Start dev server and visit:

```bash
pnpm dev
```

### Visit URLs:
- http://localhost:3001 - Landing page
- http://localhost:3001/dashboard - Dashboard
- http://localhost:3001/transactions - Transactions list
- http://localhost:3001/transactions/new - Add transaction
- http://localhost:3001/forecast - Forecast page
- http://localhost:3001/settings - Settings page
- http://localhost:3001/workspace - Workspace
- http://localhost:3001/workspace/budget - Budget
- http://localhost:3001/workspace/documents - Documents
- http://localhost:3001/workspace/math - Math lab

---

## 🚀 Deployment

### Vercel

1. **Fix vercel.json:**
```json
{
  "framework": "nextjs",
  "buildCommand": "cd ../.. && pnpm install && pnpm --filter @platform/ledgerlens build",
  "installCommand": "cd ../.. && pnpm install"
}
```

2. **Set Root Directory in Vercel Dashboard:**
   - Go to Project Settings
   - Set **Root Directory:** `apps/ledgerlens`
   - Deploy

### Firebase

```bash
# Build
pnpm build

# Export (if using static export)
pnpm export

# Deploy
firebase deploy --only hosting:ledgerlens
```

---

## 📚 Key Files

| File | Purpose |
|------|---------|
| `src/app/layout.tsx` | Root layout with theme |
| `src/app/globals.css` | Tailwind + CSS variables |
| `src/components/navigation.tsx` | Main navigation |
| `src/components/app-layout.tsx` | Page wrapper |
| `src/lib/utils.ts` | cn() utility |
| `src/lib/parser.ts` | Data parsers |
| `src/lib/dev-tools.ts` | Dev utilities |
| `tailwind.config.js` | Tailwind config |
| `components.json` | shadcn/ui config |

---

## 🎯 Next Steps

1. ✅ **Routes created** - All pages set up
2. ✅ **Navigation added** - Links between pages
3. ✅ **Tailwind configured** - Styling ready
4. ✅ **shadcn/ui installed** - Components available
5. ✅ **Dark mode working** - Theme toggle active

**To Do:**
- [ ] Connect forms to backend APIs
- [ ] Add authentication/authorization
- [ ] Implement transaction CRUD
- [ ] Add chart/visualization libraries
- [ ] Create PDF OCR integration
- [ ] Add mobile responsive menu

---

## 🔥 Quick Commands

```bash
# Start dev server
pnpm dev

# Build for production
pnpm build

# Type check
pnpm type-check

# Lint
pnpm lint

# Add shadcn/ui component
npx shadcn-ui@latest add [component-name]
```

---

## ✨ Summary

**Structure:** ✅ All routes in `src/app/` with App Router
**Styling:** ✅ Tailwind CSS with dark mode
**Components:** ✅ shadcn/ui integrated
**Navigation:** ✅ Working navigation with active states
**TypeScript:** ✅ Full type safety
**Advanced JS:** ✅ Parsers, aggregators, dev tools ready

**Your app is ready to develop!** 🎉
