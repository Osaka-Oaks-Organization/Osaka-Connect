# 🌐 Vercel Routing Setup for LedgerLens

Complete routing configuration for https://osaka-ledgerlens.vercel.app/

---

## 📍 Your Current URL Structure

Based on your file structure, these URLs are **already working**:

| URL | File Path | Purpose |
|-----|-----------|---------|
| `/` | `src/app/page.tsx` | **Home page** (landing) |
| `/login` | `src/app/login/page.tsx` | Login with Okta |
| `/workspace` | `src/app/workspace/page.tsx` | Main dashboard |
| `/workspace/budget` | `src/app/workspace/budget/page.tsx` | Budget view |
| `/workspace/documents` | `src/app/workspace/documents/page.tsx` | PDF uploads |
| `/workspace/math` | `src/app/workspace/math/page.tsx` | Math lab |
| `/dashboard` | `src/app/dashboard/page.tsx` | Analytics dashboard |
| `/forecast` | `src/app/forecast/page.tsx` | Financial forecast |
| `/transactions` | `src/app/transactions/page.tsx` | Transactions list |
| `/transactions/new` | `src/app/transactions/new/page.tsx` | New transaction |
| `/settings` | `src/app/settings/page.tsx` | User settings |

---

## 🚀 Quick Setup Checklist

### 1. Create Missing Pages (5 min)

You already have most pages, but let's ensure key pages exist:

#### About Page
Create `src/app/about/page.tsx`:

```typescript
export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-on-background p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">
          About LedgerLens
        </h1>
        
        <div className="space-y-6 text-lg text-on-surface-variant">
          <p>
            LedgerLens is a financial clarity tool designed for veterans and 
            households who need trustworthy ledger management without the 
            complexity of traditional spreadsheets.
          </p>
          
          <h2 className="text-2xl font-bold text-primary mt-8 mb-4">
            Key Features
          </h2>
          
          <ul className="space-y-3 list-disc list-inside">
            <li>Track income, expenses, and debt in one place</li>
            <li>Forecast 30-90 day cash position</li>
            <li>PDF OCR with Adobe Services integration</li>
            <li>Weekly to yearly budget views</li>
            <li>Complete activity audit trail</li>
            <li>Secure authentication with Okta</li>
          </ul>
          
          <h2 className="text-2xl font-bold text-primary mt-8 mb-4">
            Part of Osaka Oaks Platform
          </h2>
          
          <p>
            LedgerLens is part of the multi-app Osaka Oaks Platform, which 
            includes VeteransConnect and Nihongo learning apps. All apps share 
            a unified identity system via Profile Service.
          </p>
        </div>
      </div>
    </div>
  );
}
```

#### Features Page
Create `src/app/features/page.tsx`:

```typescript
export default function FeaturesPage() {
  const features = [
    {
      title: 'Track & Forecast',
      description: 'Record income, expenses, and debt. Project 30–90 day cash position from recent averages.',
      icon: '📊',
    },
    {
      title: 'PDF Services',
      description: 'Adobe OCR + Extract pipeline: upload statements, parse text, aggregate dollar amounts.',
      icon: '📄',
    },
    {
      title: 'Budget Studio',
      description: 'Weekly, monthly, quarterly, and yearly views with debt-to-income breakdowns.',
      icon: '💰',
    },
    {
      title: 'Math Lab',
      description: 'Drop OCR numbers into tables, reclassify flows, and recalculate totals.',
      icon: '🧮',
    },
    {
      title: 'Activity Trail',
      description: 'Every upload, add, and delete is logged so you can audit what changed and when.',
      icon: '📋',
    },
    {
      title: 'Identity-Ready',
      description: 'Hooks into Profile Service for secure authentication across all apps.',
      icon: '🔐',
    },
  ];

  return (
    <div className="min-h-screen bg-background text-on-background p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-4">
          Features
        </h1>
        <p className="text-xl text-on-surface-variant mb-12">
          Everything you need for financial clarity
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="bg-surface-container border border-outline-variant rounded-xl p-6 hover:border-primary transition-colors"
            >
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-bold text-primary mb-3">
                {feature.title}
              </h3>
              <p className="text-on-surface-variant">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

#### Contact Page
Create `src/app/contact/page.tsx`:

```typescript
export default function ContactPage() {
  return (
    <div className="min-h-screen bg-background text-on-background p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">
          Contact Us
        </h1>
        
        <div className="bg-surface-container border border-outline-variant rounded-xl p-8">
          <p className="text-lg text-on-surface-variant mb-8">
            Have questions about LedgerLens? We're here to help.
          </p>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-primary mb-2">
                Support
              </h3>
              <p className="text-on-surface-variant">
                For technical support or questions about your account, 
                please log in and visit the Settings page.
              </p>
            </div>
            
            <div>
              <h3 className="text-xl font-bold text-primary mb-2">
                Platform
              </h3>
              <p className="text-on-surface-variant">
                Part of the Osaka Oaks Platform ecosystem
              </p>
            </div>
            
            <div className="mt-8 pt-8 border-t border-outline-variant">
              <a
                href="/login"
                className="inline-block bg-primary text-on-primary px-6 py-3 rounded-lg font-bold hover:bg-primary-container transition-colors"
              >
                Sign In
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

### 2. Create Global Navigation Component

Create `src/components/GlobalNav.tsx`:

```typescript
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

export function GlobalNav() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: '/', label: 'Home' },
    { href: '/features', label: 'Features' },
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' },
  ];

  const isActive = (href: string) => {
    if (href === '/') {
      return pathname === '/';
    }
    return pathname.startsWith(href);
  };

  return (
    <nav className="bg-surface-container border-b border-outline-variant sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <span className="text-2xl font-bold text-primary">
              LedgerLens
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-lg transition-colors ${
                  isActive(item.href)
                    ? 'bg-primary text-on-primary font-bold'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                {item.label}
              </Link>
            ))}
            
            <Link
              href="/login"
              className="ml-4 bg-primary text-on-primary px-4 py-2 rounded-lg font-bold hover:bg-primary-container transition-colors"
            >
              Sign In
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-lg transition-colors ${
                  isActive(item.href)
                    ? 'bg-primary text-on-primary font-bold'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block bg-primary text-on-primary px-3 py-2 rounded-lg font-bold text-center"
            >
              Sign In
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
```

### 3. Update Root Layout

Edit `src/app/layout.tsx` to include global navigation:

```typescript
import type { Metadata } from 'next';
import './globals.css';
import { GlobalNav } from '@/components/GlobalNav';

export const metadata: Metadata = {
  title: 'LedgerLens - Financial Clarity',
  description: 'Track income, expenses, and debt. Forecast your financial future.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Jetbrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-background text-on-background">
        <GlobalNav />
        {children}
      </body>
    </html>
  );
}
```

### 4. Create Vercel Configuration

Create `vercel.json` in the root of `ledgerlens/`:

```json
{
  "buildCommand": "pnpm build",
  "devCommand": "pnpm dev",
  "installCommand": "pnpm install",
  "framework": "nextjs",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/$1"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        }
      ]
    }
  ]
}
```

---

## 🗺️ Complete URL Map

After setup, your site will have these URLs:

### Public Pages (No auth required)
- `https://osaka-ledgerlens.vercel.app/` - Home/Landing
- `https://osaka-ledgerlens.vercel.app/features` - Features list
- `https://osaka-ledgerlens.vercel.app/about` - About page
- `https://osaka-ledgerlens.vercel.app/contact` - Contact info
- `https://osaka-ledgerlens.vercel.app/login` - Login with Okta

### Protected Pages (Auth required)
- `https://osaka-ledgerlens.vercel.app/workspace` - Main workspace
- `https://osaka-ledgerlens.vercel.app/workspace/budget` - Budget view
- `https://osaka-ledgerlens.vercel.app/workspace/documents` - Upload PDFs
- `https://osaka-ledgerlens.vercel.app/workspace/math` - Math lab
- `https://osaka-ledgerlens.vercel.app/dashboard` - Analytics
- `https://osaka-ledgerlens.vercel.app/forecast` - Financial forecast
- `https://osaka-ledgerlens.vercel.app/transactions` - All transactions
- `https://osaka-ledgerlens.vercel.app/transactions/new` - Add transaction
- `https://osaka-ledgerlens.vercel.app/settings` - User settings

### API Routes
- `https://osaka-ledgerlens.vercel.app/api/auth/*` - NextAuth
- `https://osaka-ledgerlens.vercel.app/api/ledger` - Ledger CRUD
- `https://osaka-ledgerlens.vercel.app/api/activity` - Activity log
- `https://osaka-ledgerlens.vercel.app/api/admin/*` - Admin endpoints

---

## 🚀 Deploy to Vercel

### Option 1: GitHub Integration (Recommended)

1. **Push to GitHub:**
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform
git add .
git commit -m "Add routing and navigation setup"
git push origin main
```

2. **Connect to Vercel:**
- Visit https://vercel.com/dashboard
- Click "Add New Project"
- Import from GitHub
- Select `osaka-oaks-platform` repo
- Set root directory to: `platform/apps/ledgerlens`
- Add environment variables (from `.env.local`)
- Deploy!

### Option 2: Vercel CLI

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens

# Login to Vercel
vercel login

# Deploy
vercel --prod
```

---

## 🔐 Environment Variables for Vercel

Add these in Vercel Dashboard → Settings → Environment Variables:

```bash
# Database
DATABASE_URL=postgresql://your-neon-connection-string

# Profile Service
PROFILE_SERVICE_URL=https://your-profile-service-url
PROFILE_SERVICE_TOKEN=your-token-here

# Okta
OKTA_ORG_URL=https://dev-12345678.okta.com
OKTA_CLIENT_ID=0oa_your_client_id
OKTA_CLIENT_SECRET=your_client_secret
OKTA_REDIRECT_URI=https://osaka-ledgerlens.vercel.app/api/auth/callback/okta
OKTA_SCOPES=openid profile email groups

# NextAuth
NEXTAUTH_SECRET=your-production-secret-here
NEXTAUTH_URL=https://osaka-ledgerlens.vercel.app
```

---

## 📋 Pre-Deployment Checklist

- [ ] All pages created (home, features, about, contact)
- [ ] GlobalNav component created
- [ ] Root layout updated with navigation
- [ ] vercel.json configured
- [ ] Environment variables ready
- [ ] GitHub repo up to date
- [ ] Tested locally: `pnpm dev`
- [ ] Build succeeds: `pnpm build`

---

## 🧪 Test Your Routes Locally

```bash
# Start dev server
pnpm dev

# Test each URL:
open http://localhost:3001/
open http://localhost:3001/features
open http://localhost:3001/about
open http://localhost:3001/contact
open http://localhost:3001/login
open http://localhost:3001/workspace
```

---

## 🎨 Navigation Examples

### Public Page Layout
```typescript
import { GlobalNav } from '@/components/GlobalNav';

export default function PublicPage() {
  return (
    <>
      <GlobalNav />
      <main className="min-h-screen bg-background p-8">
        {/* Your content */}
      </main>
    </>
  );
}
```

### Protected Page Layout
```typescript
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { redirect } from 'next/navigation';

export default async function ProtectedPage() {
  const session = await auth();
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  return (
    <main className="min-h-screen bg-background p-8">
      {/* Your protected content */}
    </main>
  );
}
```

---

## 🆘 Troubleshooting

### 404 on Vercel but works locally?
- Check `vercel.json` is in correct location
- Verify build command in Vercel dashboard
- Check Vercel build logs for errors

### Navigation not showing?
- Make sure `GlobalNav` is imported in `layout.tsx`
- Check Material Icons loaded in `<head>`
- Verify Tailwind classes are working

### Routes not working?
- Ensure each route has a `page.tsx` file
- Check file names are lowercase
- Restart dev server after adding new pages

---

## ✅ Success Criteria

After deployment, you should have:

1. **Home page** at `/` with landing content
2. **Navigation bar** visible on all pages
3. **Working links** to features, about, contact
4. **Clean URLs** (no `.html` extensions)
5. **Mobile responsive** navigation
6. **Active state** highlighting on nav links
7. **Sign in button** directing to `/login`

---

## 🎉 You're Done!

Your Next.js app now has:
- ✅ Complete routing structure
- ✅ Global navigation
- ✅ Public and protected pages
- ✅ Vercel-ready configuration
- ✅ SEO-friendly URLs

Deploy and enjoy! 🚀
