# Routing Structure - All Platform Apps

Complete routing setup with folders and pages for all apps using Next.js App Router.

---

## 📁 Folder Structure Overview

```
platform/
├── apps/
│   ├── ledgerlens/
│   │   └── app/
│   │       ├── page.tsx                    → /
│   │       ├── layout.tsx                  → Root layout
│   │       ├── dashboard/
│   │       │   └── page.tsx               → /dashboard
│   │       ├── transactions/
│   │       │   ├── page.tsx               → /transactions
│   │       │   └── new/
│   │       │       └── page.tsx           → /transactions/new
│   │       ├── forecast/
│   │       │   └── page.tsx               → /forecast
│   │       ├── settings/
│   │       │   └── page.tsx               → /settings
│   │       ├── workspace/
│   │       │   ├── page.tsx               → /workspace
│   │       │   ├── budget/
│   │       │   │   └── page.tsx           → /workspace/budget
│   │       │   ├── documents/
│   │       │   │   └── page.tsx           → /workspace/documents
│   │       │   └── math/
│   │       │       └── page.tsx           → /workspace/math
│   │       └── api/
│   │           └── [...routes]            → API endpoints
│   │
│   ├── nihongo/
│   │   └── app/
│   │       ├── page.tsx                    → /
│   │       ├── lessons/
│   │       │   └── page.tsx               → /lessons
│   │       └── practice/
│   │           └── page.tsx               → /practice
│   │
│   ├── veterans/
│   │   └── app/
│   │       ├── page.tsx                    → /
│   │       ├── benefits/
│   │       │   └── page.tsx               → /benefits
│   │       └── claims/
│   │           └── page.tsx               → /claims
│   │
│   ├── vc-staff/
│   │   └── app/
│   │       ├── page.tsx                    → /
│   │       └── staff/
│   │           └── page.tsx               → /staff
│   │
│   └── www/
│       └── app/
│           └── page.tsx                    → / (marketing site)
```

---

## 🚀 LedgerLens Routes

### Public Pages

| Route | File | Description |
|-------|------|-------------|
| `/` | `app/page.tsx` | Landing page with hero and features |
| `/workspace` | `app/workspace/page.tsx` | Main workspace dashboard |
| `/workspace/budget` | `app/workspace/budget/page.tsx` | Budget management |
| `/workspace/documents` | `app/workspace/documents/page.tsx` | PDF upload and OCR |
| `/workspace/math` | `app/workspace/math/page.tsx` | Math lab for calculations |

### Authenticated Pages

| Route | File | Description |
|-------|------|-------------|
| `/dashboard` | `app/dashboard/page.tsx` | Financial overview dashboard |
| `/transactions` | `app/transactions/page.tsx` | Transaction list |
| `/transactions/new` | `app/transactions/new/page.tsx` | Add new transaction |
| `/forecast` | `app/forecast/page.tsx` | 30-90 day forecast |
| `/settings` | `app/settings/page.tsx` | User settings |

### API Routes

| Route | Purpose |
|-------|---------|
| `/api/transactions` | CRUD for transactions |
| `/api/budget` | Budget operations |
| `/api/forecast` | Forecast calculations |
| `/api/ocr` | PDF OCR processing |

---

## 🇯🇵 Nihongo Practice Routes

### Public Pages

| Route | File | Description |
|-------|------|-------------|
| `/` | `app/page.tsx` | Landing page |
| `/lessons` | `app/lessons/page.tsx` | Browse lessons |
| `/practice` | `app/practice/page.tsx` | Practice hub |

### To Add

| Route | Description |
|-------|-------------|
| `/lessons/hiragana` | Hiragana lesson |
| `/lessons/katakana` | Katakana lesson |
| `/lessons/kanji` | Kanji lesson |
| `/practice/flashcards/:type` | Flashcard practice |
| `/practice/quiz/:type` | Quiz mode |
| `/practice/writing` | Writing practice |
| `/profile` | User progress |

---

## 🎖️ Veterans Platform Routes

### Public Pages

| Route | File | Description |
|-------|------|-------------|
| `/` | `app/page.tsx` | Home page |
| `/benefits` | `app/benefits/page.tsx` | Browse VA benefits |
| `/claims` | `app/claims/page.tsx` | Track claims |

### To Add

| Route | Description |
|-------|-------------|
| `/benefits/disability` | Disability compensation info |
| `/benefits/education` | GI Bill education |
| `/benefits/healthcare` | VA healthcare |
| `/benefits/home-loans` | VA home loans |
| `/claims/new` | File new claim |
| `/claims/:id` | View claim details |
| `/appeals` | Appeals status |
| `/contact` | Contact VA |

---

## 👥 VC Staff Portal Routes

### Authenticated Pages

| Route | File | Description |
|-------|------|-------------|
| `/` | `app/page.tsx` | Dashboard |
| `/staff` | `app/staff/page.tsx` | Staff directory |

### To Add

| Route | Description |
|-------|-------------|
| `/staff/new` | Add staff member |
| `/staff/:id` | View staff profile |
| `/positions` | Open positions |
| `/certifications` | Track certifications |
| `/reports` | Generate reports |
| `/settings` | Admin settings |

---

## 🌐 WWW (Marketing Site) Routes

### Public Pages

| Route | File | Description |
|-------|------|-------------|
| `/` | `app/page.tsx` | Marketing homepage |

### To Add

| Route | Description |
|-------|-------------|
| `/about` | About Osaka Oaks |
| `/products` | Product showcase |
| `/pricing` | Pricing plans |
| `/contact` | Contact form |
| `/blog` | Blog posts |
| `/docs` | Documentation |
| `/privacy` | Privacy policy |
| `/terms` | Terms of service |

---

## 🎨 Layout Components

### Root Layout

All apps have a root layout at `app/layout.tsx`:

```typescript
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'App Title',
  description: 'App description',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

### With Theme Provider (LedgerLens)

```typescript
import { ThemeProvider } from '@/components/theme-provider';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
```

---

## 🧭 Navigation Component

Create a shared navigation component for each app:

### LedgerLens Navigation

```typescript
// components/navigation.tsx
export function Navigation() {
  return (
    <nav className="border-b border-border">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <a href="/" className="text-xl font-bold">LedgerLens</a>
        
        <div className="flex gap-6">
          <a href="/dashboard" className="hover:text-primary">Dashboard</a>
          <a href="/transactions" className="hover:text-primary">Transactions</a>
          <a href="/forecast" className="hover:text-primary">Forecast</a>
          <a href="/workspace" className="hover:text-primary">Workspace</a>
          <a href="/settings" className="hover:text-primary">Settings</a>
        </div>

        <ThemeToggle />
      </div>
    </nav>
  );
}
```

---

## 📄 Page Template

Use this template for new pages:

```typescript
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Title | App Name',
  description: 'Page description for SEO',
};

export default function PageName() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-8">Page Title</h1>
        
        {/* Page content */}
        <div className="bg-card border border-border rounded-lg p-6">
          <p>Content goes here</p>
        </div>
      </div>
    </div>
  );
}
```

---

## 🔐 Protected Routes

Add authentication middleware:

### middleware.ts (Root)

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Check authentication
  const token = request.cookies.get('auth-token');
  
  if (!token && request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/transactions/:path*', '/settings/:path*'],
};
```

---

## 🎯 Dynamic Routes

### Example: Transaction Details

```
app/
└── transactions/
    ├── page.tsx           → /transactions
    ├── new/
    │   └── page.tsx      → /transactions/new
    └── [id]/
        └── page.tsx      → /transactions/:id
```

```typescript
// app/transactions/[id]/page.tsx
export default function TransactionDetail({
  params,
}: {
  params: { id: string };
}) {
  return (
    <div>
      <h1>Transaction {params.id}</h1>
    </div>
  );
}
```

---

## 📊 Route Groups

Organize routes without affecting URL structure:

```
app/
├── (marketing)/
│   ├── page.tsx          → /
│   ├── about/
│   │   └── page.tsx     → /about
│   └── layout.tsx       → Marketing layout
│
└── (dashboard)/
    ├── dashboard/
    │   └── page.tsx     → /dashboard
    ├── transactions/
    │   └── page.tsx     → /transactions
    └── layout.tsx       → Dashboard layout
```

---

## ✅ Files Created

### LedgerLens ✅
- ✅ `/` - Landing page (existing)
- ✅ `/dashboard` - Dashboard
- ✅ `/transactions` - Transaction list
- ✅ `/transactions/new` - Add transaction
- ✅ `/forecast` - Forecast page
- ✅ `/settings` - Settings page
- ✅ `/workspace` - Workspace (existing)
- ✅ `/workspace/budget` - Budget (existing)
- ✅ `/workspace/documents` - Documents (existing)
- ✅ `/workspace/math` - Math lab (existing)

### Nihongo ✅
- ✅ `/lessons` - Lessons page
- ✅ `/practice` - Practice hub

### Veterans ✅
- ✅ `/benefits` - Benefits page
- ✅ `/claims` - Claims tracking

### VC-Staff ✅
- ✅ `/` - Dashboard
- ✅ `/staff` - Staff directory

### WWW ✅
- ✅ `/` - Marketing homepage

---

## 🚀 Next Steps

### 1. Add Missing Routes

Create the additional routes listed in "To Add" sections above.

### 2. Add Navigation Components

```bash
# For each app
touch apps/ledgerlens/src/components/navigation.tsx
touch apps/nihongo/src/components/navigation.tsx
touch apps/veterans/src/components/navigation.tsx
touch apps/vc-staff/src/components/navigation.tsx
```

### 3. Implement Authentication

- Add middleware for protected routes
- Create login/signup pages
- Integrate with Profile Service

### 4. Add API Routes

```bash
mkdir -p apps/ledgerlens/app/api/transactions
touch apps/ledgerlens/app/api/transactions/route.ts
```

### 5. Create Dynamic Routes

Add `[id]` folders for detail pages:
```bash
mkdir -p apps/ledgerlens/app/transactions/[id]
touch apps/ledgerlens/app/transactions/[id]/page.tsx
```

---

## 📚 Resources

- **Next.js App Router**: https://nextjs.org/docs/app
- **Routing**: https://nextjs.org/docs/app/building-your-application/routing
- **Layouts**: https://nextjs.org/docs/app/building-your-application/routing/pages-and-layouts
- **Dynamic Routes**: https://nextjs.org/docs/app/building-your-application/routing/dynamic-routes
- **Middleware**: https://nextjs.org/docs/app/building-your-application/routing/middleware

---

## ✅ Summary

**Total Routes Created:** 15+ pages across 5 apps
**Structure:** Next.js 14 App Router with TypeScript
**Styling:** Tailwind CSS with dark mode support
**Status:** ✅ Ready for development

All routing structure is now set up and ready to use! 🎉
