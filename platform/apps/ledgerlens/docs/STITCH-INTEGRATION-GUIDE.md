# 🎨 Stitch Design Integration Guide

Complete guide to integrate your Stitch designs into LedgerLens Next.js app.

---

## 📁 What You Have

In `stitch_raw/`, you have **7 complete dashboard designs**:

1. **Spending & Budgeting** - Budget tracking interface
2. **Financial Forecast** - Predictive analytics view
3. **Unified Wealth Dashboard** - Consolidated overview
4. **Osaka Oaks LLC Books** - Business accounting
5. **Dashboard: Action-Oriented Nav** - Task-focused layout
6. **Dashboard: High-Density Hub** - Information-dense view
7. **Dashboard: Contextual Sidebar Nav** - Sidebar navigation layout

Each has:
- ✅ Fully-functional HTML with Tailwind CSS
- ✅ Material Icons (Google Material Symbols)
- ✅ Dark mode support
- ✅ Responsive (mobile + desktop)
- ✅ PNG screenshot for reference

---

## 🎯 Integration Strategy

### Option 1: Component-by-Component (Recommended)
Extract individual components and integrate them into existing pages.

### Option 2: Full Page Replacement
Replace entire pages with the Stitch designs.

### Option 3: Hybrid Approach
Use Stitch designs for new pages, keep existing pages as-is.

**Recommendation:** Start with **Option 1** - extract the best components and integrate gradually.

---

## 🚀 Step-by-Step Integration

### Phase 1: Setup (5 minutes)

#### 1.1 Add Material Icons to Layout

Edit `src/app/layout.tsx`:

```typescript
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LedgerLens',
  description: 'Financial clarity for your life',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Material Symbols Icons */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
        {/* Inter + JetBrains Mono fonts */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Jetbrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
```

#### 1.2 Add Stitch Color Palette to Tailwind

Edit `tailwind.config.ts`:

```typescript
import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Stitch Design System Colors
        'surface-tint': '#57d6f6',
        'on-primary-fixed-variant': '#004e5d',
        'on-tertiary-container': '#d9e2ff',
        'tertiary-fixed': '#d9e2ff',
        'surface-dim': '#10131c',
        'surface-variant': '#31353e',
        'surface-bright': '#363943',
        'surface-container-high': '#262a33',
        'on-tertiary': '#152e60',
        'outline-variant': '#404659',
        'tertiary-fixed-dim': '#b0c6ff',
        'on-surface-variant': '#c0c6dc',
        outline: '#8a90a5',
        'on-primary-container': '#afecff',
        'on-primary-fixed': '#001f27',
        'surface-container': '#1c1f28',
        'on-background': '#e0e2ee',
        error: '#ffb4ab',
        'on-secondary-container': '#b0ecff',
        'on-tertiary-fixed-variant': '#2e4578',
        secondary: '#85d1e8',
        'on-secondary': '#003641',
        'error-container': '#93000a',
        'surface-container-low': '#181b24',
        'inverse-surface': '#e0e2ee',
        'on-tertiary-fixed': '#001945',
        surface: '#10131c',
        'on-error-container': '#ffdad6',
        background: '#10131c',
        'on-error': '#690005',
        'primary-fixed-dim': '#57d6f6',
        'secondary-fixed-dim': '#85d1e8',
        'surface-container-lowest': '#0b0e16',
        'inverse-primary': '#00687b',
        primary: '#57d6f6',
        'inverse-on-surface': '#2d303a',
        'secondary-fixed': '#b0ecff',
        'primary-container': '#004e5d',
        'on-secondary-fixed': '#001f27',
        'primary-fixed': '#afecff',
        'surface-container-highest': '#31353e',
        tertiary: '#b0c6ff',
        'on-secondary-fixed-variant': '#004e5e',
        'secondary-container': '#004e5e',
        'on-surface': '#e0e2ee',
        'on-primary': '#003641',
        'tertiary-container': '#2e4578',
      },
      spacing: {
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        gutter: '24px',
        margin: '32px',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
```

---

### Phase 2: Extract Components (30 minutes)

I'll help you convert the HTML to React components. Here are the most useful components:

#### 2.1 Navigation Drawer Component

Create `src/components/stitch/NavigationDrawer.tsx`:

```typescript
'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';

export function NavigationDrawer() {
  const pathname = usePathname();

  const navItems = [
    { href: '/workspace', icon: 'account_balance', label: 'Personal Wealth' },
    { href: '/business', icon: 'business_center', label: 'Osaka Oaks LLC' },
    { href: '/security', icon: 'shield', label: 'Security Vault' },
    { href: '/settings', icon: 'settings', label: 'Settings' },
  ];

  return (
    <nav className="hidden md:flex flex-col bg-surface-container dark:bg-surface-container-high shadow-sm dark:shadow-none rounded-r-full h-full w-80 fixed inset-y-0 left-0 z-[60] p-lg transition-all duration-300 ease-in-out">
      {/* User Profile Section */}
      <div className="flex items-center gap-md mb-xl">
        <div className="w-12 h-12 rounded-full overflow-hidden bg-primary-container">
          <img
            className="w-full h-full object-cover"
            src="/avatar-placeholder.jpg"
            alt="User avatar"
          />
        </div>
        <div className="flex flex-col">
          <span className="font-headline-sm text-headline-sm text-primary dark:text-primary-fixed-dim font-bold">
            Personal & Business
          </span>
          <span className="font-body-md text-body-md text-on-surface-variant">
            Switch Context
          </span>
          <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest mt-1">
            Verified Profile
          </span>
        </div>
      </div>

      {/* Navigation Items */}
      <div className="flex flex-col gap-sm flex-grow">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-md p-md rounded-lg transition-colors ${
                isActive
                  ? 'bg-secondary text-on-secondary font-bold'
                  : 'text-on-surface-variant dark:text-outline-variant hover:bg-surface-container-highest dark:hover:bg-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span className="font-headline-sm text-headline-sm">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
```

#### 2.2 Mobile Top Bar Component

Create `src/components/stitch/MobileTopBar.tsx`:

```typescript
'use client';

export function MobileTopBar() {
  return (
    <header className="md:hidden flex items-center justify-between px-md py-sm w-full bg-surface dark:bg-surface-dim border-b border-outline-variant dark:border-outline z-50">
      <div className="flex items-center gap-sm">
        <div className="w-8 h-8 rounded-full bg-primary-container overflow-hidden">
          <img
            className="w-full h-full object-cover"
            src="/avatar-placeholder.jpg"
            alt="User avatar"
          />
        </div>
        <span className="font-headline-md text-headline-md font-bold text-primary dark:text-inverse-primary">
          Financial Intelligence
        </span>
      </div>
      <button className="text-on-surface-variant dark:text-outline scale-95 active:opacity-80 transition-all p-sm rounded-full hover:bg-surface-container-low dark:hover:bg-surface-container-high transition-colors">
        <span className="material-symbols-outlined">lock</span>
      </button>
    </header>
  );
}
```

#### 2.3 Stats Card Component

Create `src/components/stitch/StatsCard.tsx`:

```typescript
interface StatsCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: string;
  trend?: 'up' | 'down';
  trendValue?: string;
  variant?: 'primary' | 'secondary' | 'tertiary';
  className?: string;
}

export function StatsCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  trendValue,
  variant = 'primary',
  className = '',
}: StatsCardProps) {
  const variantStyles = {
    primary: 'border-primary hover:border-secondary',
    secondary: 'border-secondary hover:border-tertiary',
    tertiary: 'border-tertiary hover:border-primary',
  };

  return (
    <div
      className={`bg-surface-lowest border border-outline-variant rounded-xl p-lg flex flex-col justify-between ${variantStyles[variant]} transition-colors relative overflow-hidden group ${className}`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-surface-container-low to-transparent opacity-50 z-0" />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-md">
          <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest">
            {title}
          </span>
          {icon && (
            <span className="material-symbols-outlined text-primary">{icon}</span>
          )}
        </div>
        
        <div className="flex items-baseline gap-sm mb-sm">
          <span className="font-display-lg text-display-lg text-primary tracking-tight">
            {value}
          </span>
          {trendValue && (
            <span
              className={`font-label-sm text-label-sm ${
                trend === 'up' ? 'text-tertiary' : 'text-error'
              }`}
            >
              {trend === 'up' ? '↑' : '↓'} {trendValue}
            </span>
          )}
        </div>
        
        {subtitle && (
          <p className="font-body-md text-body-md text-on-surface-variant">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
```

#### 2.4 Live Status Badge

Create `src/components/stitch/LiveStatusBadge.tsx`:

```typescript
interface LiveStatusBadgeProps {
  label?: string;
  isLive?: boolean;
}

export function LiveStatusBadge({ 
  label = 'Live Data Synced', 
  isLive = true 
}: LiveStatusBadgeProps) {
  return (
    <div className="flex items-center gap-sm bg-surface-container-high px-md py-sm rounded-full border border-outline-variant">
      <span className="relative flex h-3 w-3">
        {isLive && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-on-tertiary-container opacity-75" />
        )}
        <span
          className={`relative inline-flex rounded-full h-3 w-3 ${
            isLive ? 'bg-on-tertiary-container' : 'bg-outline-variant'
          }`}
        />
      </span>
      <span className="font-label-sm text-label-sm text-primary uppercase tracking-widest">
        {label}
      </span>
    </div>
  );
}
```

---

### Phase 3: Create Layout with Stitch Components (15 minutes)

#### 3.1 Create Stitch Layout

Create `src/app/(stitch)/layout.tsx`:

```typescript
import { NavigationDrawer } from '@/components/stitch/NavigationDrawer';
import { MobileTopBar } from '@/components/stitch/MobileTopBar';

export default function StitchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background text-on-background antialiased h-screen flex flex-col md:flex-row overflow-hidden">
      <MobileTopBar />
      <NavigationDrawer />
      
      <main className="flex-1 flex flex-col md:ml-80 h-full overflow-y-auto pb-24 md:pb-0 bg-background relative">
        <div className="relative z-10 p-md md:p-xl max-w-[1440px] mx-auto w-full flex flex-col gap-lg">
          {children}
        </div>
      </main>
    </div>
  );
}
```

#### 3.2 Create New Dashboard Page

Create `src/app/(stitch)/dashboard/page.tsx`:

```typescript
import { StatsCard } from '@/components/stitch/StatsCard';
import { LiveStatusBadge } from '@/components/stitch/LiveStatusBadge';

export default function StitchDashboard() {
  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-md">
        <div>
          <h1 className="font-display-lg text-display-lg text-primary tracking-tight">
            Live Spending
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant mt-sm">
            Powered by Era Context
          </p>
        </div>
        <LiveStatusBadge />
      </div>

      {/* Dashboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter">
        {/* Stats Cards */}
        <div className="md:col-span-4">
          <StatsCard
            title="Total Spending"
            value="$12,485"
            subtitle="This month"
            icon="payments"
            trend="down"
            trendValue="8%"
          />
        </div>

        <div className="md:col-span-4">
          <StatsCard
            title="Budget Remaining"
            value="$7,515"
            subtitle="60% remaining"
            icon="account_balance_wallet"
            trend="up"
            trendValue="2%"
            variant="secondary"
          />
        </div>

        <div className="md:col-span-4">
          <StatsCard
            title="Savings Rate"
            value="24%"
            subtitle="Above target"
            icon="trending_up"
            trend="up"
            trendValue="4%"
            variant="tertiary"
          />
        </div>

        {/* Add more components here */}
      </div>
    </>
  );
}
```

---

### Phase 4: Migration Strategy (Recommended Approach)

#### Option A: Gradual Migration (Safest)

1. **Keep existing app as-is**
2. **Create new routes** under `(stitch)` group
3. **Test thoroughly** before switching
4. **Migrate page-by-page**

**Routing structure:**
```
/workspace          → Old UI (existing)
/(stitch)/dashboard → New Stitch UI
/(stitch)/spending  → New Stitch UI
/(stitch)/forecast  → New Stitch UI
```

#### Option B: Direct Replacement (Fastest)

Replace your existing `workspace` page with Stitch designs:

1. Backup `src/app/workspace/page.tsx`
2. Copy content from converted Stitch components
3. Update imports
4. Test thoroughly

---

### Phase 5: Connect to Backend (30 minutes)

Now connect the Stitch UI to your new PostgreSQL backend:

#### 5.1 Update Stats Card to Use Real Data

Create `src/app/(stitch)/dashboard/page.tsx`:

```typescript
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { getAllTotals, getEntriesCount } from '@/lib/db';
import { StatsCard } from '@/components/stitch/StatsCard';
import { LiveStatusBadge } from '@/components/stitch/LiveStatusBadge';
import { redirect } from 'next/navigation';

export default async function StitchDashboard() {
  // Check authentication
  const session = await auth();
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  // Fetch real data from database
  const totals = await getAllTotals(session.user.id);
  const entryCount = await getEntriesCount(session.user.id);

  // Calculate net (income - expenses)
  const net = totals.income - totals.expense;
  const savingsRate = totals.income > 0 
    ? ((net / totals.income) * 100).toFixed(0) 
    : 0;

  return (
    <>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-md">
        <div>
          <h1 className="font-display-lg text-display-lg text-primary tracking-tight">
            Financial Overview
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant mt-sm">
            {entryCount} transactions tracked
          </p>
        </div>
        <LiveStatusBadge />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter">
        <div className="md:col-span-4">
          <StatsCard
            title="Total Income"
            value={`$${totals.income.toLocaleString()}`}
            subtitle="All time"
            icon="trending_up"
            variant="primary"
          />
        </div>

        <div className="md:col-span-4">
          <StatsCard
            title="Total Expenses"
            value={`$${totals.expense.toLocaleString()}`}
            subtitle="All time"
            icon="payments"
            variant="secondary"
          />
        </div>

        <div className="md:col-span-4">
          <StatsCard
            title="Savings Rate"
            value={`${savingsRate}%`}
            subtitle={`Net: $${net.toLocaleString()}`}
            icon="savings"
            trend={net >= 0 ? 'up' : 'down'}
            variant="tertiary"
          />
        </div>
      </div>
    </>
  );
}
```

---

## 🧰 Conversion Helper Script

I can create a script to help automate the HTML → JSX conversion:

Create `scripts/convert-stitch.js`:

```javascript
const fs = require('fs');
const path = require('path');

function convertHtmlToJsx(htmlPath, outputPath) {
  let html = fs.readFileSync(htmlPath, 'utf-8');
  
  // Extract body content
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/);
  if (!bodyMatch) {
    console.error('No body tag found');
    return;
  }
  
  let jsx = bodyMatch[1];
  
  // Convert attributes
  jsx = jsx.replace(/class=/g, 'className=');
  jsx = jsx.replace(/for=/g, 'htmlFor=');
  jsx = jsx.replace(/data-alt=/g, 'alt=');
  
  // Fix self-closing tags
  jsx = jsx.replace(/<img([^>]*)>/g, '<img$1 />');
  jsx = jsx.replace(/<input([^>]*)>/g, '<input$1 />');
  jsx = jsx.replace(/<br>/g, '<br />');
  jsx = jsx.replace(/<hr>/g, '<hr />');
  
  // Create component file
  const componentName = path.basename(outputPath, '.tsx');
  const component = `export function ${componentName}() {\n  return (\n${jsx}\n  );\n}\n`;
  
  fs.writeFileSync(outputPath, component);
  console.log(`✅ Created: ${outputPath}`);
}

// Example usage
convertHtmlToJsx(
  'stitch_raw/Spending_&_Budgeting.html',
  'src/components/stitch/SpendingBudgeting.tsx'
);
```

---

## 📋 Quick Checklist

- [ ] Add Material Icons to `layout.tsx`
- [ ] Update `tailwind.config.ts` with Stitch colors
- [ ] Create `src/components/stitch/` directory
- [ ] Convert NavigationDrawer component
- [ ] Convert MobileTopBar component
- [ ] Convert StatsCard component
- [ ] Create new `(stitch)` route group
- [ ] Test with real backend data
- [ ] Add authentication checks
- [ ] Deploy and verify

---

## 🎨 Design System Reference

All designs follow **Material Design 3** principles:

- **Color tokens**: `primary`, `secondary`, `tertiary`, `surface-*`, `on-*`
- **Spacing**: `xs` (4px), `sm` (8px), `md` (16px), `lg` (24px), `xl` (32px)
- **Typography**: Inter (UI), JetBrains Mono (data/code)
- **Icons**: Material Symbols Outlined
- **Dark mode**: Enabled by default with `dark:` prefix

---

## 🚀 Next Steps

1. **Start with Phase 1** - Add fonts and colors
2. **Extract key components** - NavigationDrawer, Stats Cards
3. **Create new dashboard route** - Test with static data
4. **Connect to backend** - Use your PostgreSQL database
5. **Migrate gradually** - One page at a time

---

## 🆘 Need Help?

**Which design should we start with?**

I recommend starting with **"Spending & Budgeting"** because it has:
- ✅ Complete layout
- ✅ Reusable components
- ✅ Responsive design
- ✅ Matches your backend data model

**Want me to:**
1. Extract specific components from the HTML?
2. Create the complete conversion for one design?
3. Set up the layout files?

Let me know which approach you prefer!
