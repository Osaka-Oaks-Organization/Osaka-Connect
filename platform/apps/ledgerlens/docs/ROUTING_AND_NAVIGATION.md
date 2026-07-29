# 🗺️ LedgerLens Routing & Navigation Guide

Complete map of all routes, pages, and navigation components in the LedgerLens application.

---

## 📊 Route Structure Overview

```
LedgerLens (Next.js 14 App Router)
├── Public Routes (No Auth Required)
│   ├── / (Landing page)
│   ├── /features
│   ├── /about
│   ├── /contact
│   └── /login
│
├── Protected Routes (Auth Required)
│   ├── /dashboard
│   ├── /ledger (referenced but not implemented)
│   ├── /activity (referenced but not implemented)
│   ├── /transactions
│   │   ├── /transactions
│   │   └── /transactions/new
│   ├── /forecast
│   ├── /settings
│   ├── /profile
│   └── /workspace
│       ├── /workspace
│       ├── /workspace/budget
│       ├── /workspace/credit
│       ├── /workspace/documents
│       └── /workspace/math
│
├── Admin Routes
│   └── /admin
│
├── Error/Utility Routes
│   └── /unauthorized
│
└── API Routes
    ├── /api/auth/[...nextauth]
    ├── /api/activity
    ├── /api/admin/stats
    ├── /api/credit/estimate
    ├── /api/credit/fcra
    ├── /api/ledger
    ├── /api/ledger/[id]
    └── /api/pdf/extract
```

---

## 🧭 Navigation Components

### **1. AuthNav** (Primary - Used in Root Layout)
**File:** `src/components/AuthNav.tsx`  
**Used in:** `src/app/layout.tsx`  
**Behavior:** Adaptive navigation that changes based on auth state

**Public Navigation (Not Logged In):**
```typescript
[
  { href: '/', label: 'Home' },
  { href: '/features', label: 'Features' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
]
```

**Protected Navigation (Logged In):**
```typescript
[
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/ledger', label: 'Ledger', icon: 'account_balance' },  // ⚠️ Not implemented
  { href: '/activity', label: 'Activity', icon: 'history' },      // ⚠️ Not implemented
]
```

**User Menu (Logged In):**
- Profile → `/profile`
- Settings → `/settings`
- Sign Out

---

### **2. Navigation** (Alternative)
**File:** `src/components/navigation.tsx`  
**Used in:** `src/app/page.tsx` (Landing page)  
**Note:** Different from AuthNav, used only on landing

**Links:**
```typescript
[
  { href: '/', label: 'Home' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/forecast', label: 'Forecast' },
  { href: '/workspace', label: 'Workspace' },
  { href: '/settings', label: 'Settings' },
]
```

---

### **3. GlobalNav** (Alternative)
**File:** `src/components/GlobalNav.tsx`  
**Status:** ⚠️ Defined but not used anywhere
**Links:** Same as AuthNav public navigation

---

## 📄 Complete Page Inventory

### **Public Pages** ✅

| Route | File | Description | Status |
|-------|------|-------------|--------|
| `/` | `src/app/page.tsx` | Landing page with hero | ✅ Exists |
| `/features` | `src/app/features/page.tsx` | Features showcase | ✅ Exists |
| `/about` | `src/app/about/page.tsx` | About page | ✅ Exists |
| `/contact` | `src/app/contact/page.tsx` | Contact page | ✅ Exists |
| `/login` | `src/app/login/page.tsx` | Okta sign-in page | ✅ Exists |

### **Protected Pages** 🔒

| Route | File | Description | Status |
|-------|------|-------------|--------|
| `/dashboard` | `src/app/dashboard/page.tsx` | Main dashboard | ✅ Exists |
| `/ledger` | ❌ Missing | Ledger page | ❌ **Not implemented** |
| `/activity` | ❌ Missing | Activity log | ❌ **Not implemented** |
| `/transactions` | `src/app/transactions/page.tsx` | Transactions list | ✅ Exists |
| `/transactions/new` | `src/app/transactions/new/page.tsx` | Add transaction | ✅ Exists |
| `/forecast` | `src/app/forecast/page.tsx` | Financial forecast | ✅ Exists |
| `/settings` | `src/app/settings/page.tsx` | User settings | ✅ Exists |
| `/profile` | `src/app/profile/page.tsx` | User profile | ✅ Exists |
| `/workspace` | `src/app/workspace/page.tsx` | Workspace hub | ✅ Exists |
| `/workspace/budget` | `src/app/workspace/budget/page.tsx` | Budget studio | ✅ Exists |
| `/workspace/credit` | `src/app/workspace/credit/page.tsx` | Credit analysis | ✅ Exists |
| `/workspace/documents` | `src/app/workspace/documents/page.tsx` | PDF/OCR uploads | ✅ Exists |
| `/workspace/math` | `src/app/workspace/math/page.tsx` | Math lab | ✅ Exists |

### **Admin Pages** 👑

| Route | File | Description | Status |
|-------|------|-------------|--------|
| `/admin` | `src/app/admin/page.tsx` | Admin dashboard | ✅ Exists |

### **Error Pages** ⚠️

| Route | File | Description | Status |
|-------|------|-------------|--------|
| `/unauthorized` | `src/app/unauthorized/page.tsx` | Auth error page | ✅ Exists |

---

## 🔌 API Routes

| Endpoint | File | Method | Description |
|----------|------|--------|-------------|
| `/api/auth/[...nextauth]` | `src/app/api/auth/[...nextauth]/route.ts` | GET, POST | NextAuth handler |
| `/api/activity` | `src/app/api/activity/route.ts` | GET, POST | Activity log |
| `/api/admin/stats` | `src/app/api/admin/stats/route.ts` | GET | Admin statistics |
| `/api/credit/estimate` | `src/app/api/credit/estimate/route.ts` | POST | Credit estimate |
| `/api/credit/fcra` | `src/app/api/credit/fcra/route.ts` | POST | FCRA analysis |
| `/api/ledger` | `src/app/api/ledger/route.ts` | GET, POST | Ledger entries |
| `/api/ledger/[id]` | `src/app/api/ledger/[id]/route.ts` | GET, PUT, DELETE | Single entry |
| `/api/pdf/extract` | `src/app/api/pdf/extract/route.ts` | POST | PDF OCR extraction |

---

## 🐛 Issues Found

### **1. Navigation Inconsistency**

**Problem:**
- `AuthNav` (used globally) references `/ledger` and `/activity` routes
- These routes **don't exist** (no page.tsx files)
- Users will click and get 404 errors

**Fix Required:**

```typescript
// src/components/AuthNav.tsx - Line 39-43
// Current (BROKEN):
const protectedNavItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/ledger', label: 'Ledger', icon: 'account_balance' },      // ❌ 404
  { href: '/activity', label: 'Activity', icon: 'history' },           // ❌ 404
];

// Option A: Remove broken links
const protectedNavItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/transactions', label: 'Transactions', icon: 'receipt_long' },
  { href: '/workspace', label: 'Workspace', icon: 'work' },
];

// Option B: Create the missing pages
// Create: src/app/ledger/page.tsx
// Create: src/app/activity/page.tsx
```

---

### **2. Multiple Navigation Components**

**Problem:**
- Three navigation components exist: `AuthNav`, `Navigation`, `GlobalNav`
- Only `AuthNav` is actually used in the root layout
- `Navigation` is used only on landing page
- `GlobalNav` is unused (dead code)

**Fix Required:**

```typescript
// src/app/layout.tsx currently uses:
<AuthNav />  // ✅ Correct

// src/app/page.tsx (landing) uses:
<Navigation />  // ⚠️ Different nav, inconsistent

// Recommendation:
// 1. Remove <Navigation /> from landing page
// 2. AuthNav already shows public nav when not logged in
// 3. Delete GlobalNav.tsx (unused)
```

---

### **3. Landing Page Navigation Redundancy**

**Problem:**
- Landing page (`page.tsx`) imports and renders `<Navigation />`
- Root layout already renders `<AuthNav />` for all pages
- This creates **double navigation** on the landing page

**Fix:**

```typescript
// src/app/page.tsx - Remove this:
import { Navigation } from '@/components/navigation';  // ❌ Remove

export default function LandingPage() {
  return (
    <>
      <Navigation />  {/* ❌ Remove - already have AuthNav */}
      <section className="hero">
        ...
      </section>
    </>
  );
}

// Fixed version:
export default function LandingPage() {
  return (
    <section className="hero">  {/* AuthNav from layout handles nav */}
      ...
    </section>
  );
}
```

---

### **4. Workspace Subroutes**

**Current Workspace Structure:**
```
/workspace → Hub/landing page
/workspace/budget → Budget studio
/workspace/credit → Credit analysis
/workspace/documents → PDF uploads
/workspace/math → Math lab
```

**Issue:** No workspace navigation/tabs
- Users land on `/workspace` but may not know about subroutes
- Need internal navigation within workspace

**Recommendation:** Create workspace layout with tabs

```typescript
// Create: src/app/workspace/layout.tsx
export default function WorkspaceLayout({ children }) {
  const tabs = [
    { href: '/workspace', label: 'Overview' },
    { href: '/workspace/budget', label: 'Budget' },
    { href: '/workspace/documents', label: 'Documents' },
    { href: '/workspace/math', label: 'Math Lab' },
    { href: '/workspace/credit', label: 'Credit' },
  ];
  
  return (
    <div>
      <nav className="workspace-tabs">
        {tabs.map(tab => <Link href={tab.href}>{tab.label}</Link>)}
      </nav>
      {children}
    </div>
  );
}
```

---

## ✅ Recommended Fixes

### **Priority 1: Fix Broken Navigation Links**

```bash
# Option A: Remove broken links from AuthNav
# Edit: src/components/AuthNav.tsx line 39-43

# Option B: Create missing pages
mkdir -p src/app/ledger
mkdir -p src/app/activity
touch src/app/ledger/page.tsx
touch src/app/activity/page.tsx
```

### **Priority 2: Remove Navigation Redundancy**

```typescript
// 1. Remove Navigation from landing page
// Edit: src/app/page.tsx
// Remove: import { Navigation } from '@/components/navigation';
// Remove: <Navigation /> component

// 2. Delete unused GlobalNav
rm src/components/GlobalNav.tsx

// 3. Optionally delete navigation.tsx if not needed
rm src/components/navigation.tsx
```

### **Priority 3: Add Workspace Layout**

```bash
# Create workspace layout with tabs
touch src/app/workspace/layout.tsx
```

---

## 🗺️ Correct Navigation Map

### **Public (Not Logged In)**

```
Header:
┌─────────────────────────────────────────────────┐
│ LedgerLens  Home Features About Contact [Sign In] │
└─────────────────────────────────────────────────┘
```

### **Protected (Logged In)**

```
Header:
┌──────────────────────────────────────────────────┐
│ LedgerLens  Dashboard Transactions Workspace [👤] │
│                                      ↓          │
│                               Profile Settings │
│                               Sign Out         │
└──────────────────────────────────────────────────┘
```

### **Workspace Section**

```
Workspace:
┌──────────────────────────────────────────────────┐
│ Overview | Budget | Documents | Math Lab | Credit │
├──────────────────────────────────────────────────┤
│                                                  │
│  [Workspace content based on selected tab]       │
│                                                  │
└──────────────────────────────────────────────────┘
```

---

## 📋 Implementation Checklist

**Phase 1: Fix Broken Links**
- [ ] Update `AuthNav.tsx` protected nav items
- [ ] Remove `/ledger` link (or create page)
- [ ] Remove `/activity` link (or create page)
- [ ] Add `/transactions` to protected nav
- [ ] Add `/workspace` to protected nav

**Phase 2: Clean Up Components**
- [ ] Remove `<Navigation />` from `page.tsx`
- [ ] Delete `GlobalNav.tsx` (unused)
- [ ] Consider deleting `navigation.tsx` if not needed

**Phase 3: Workspace Enhancement**
- [ ] Create `src/app/workspace/layout.tsx`
- [ ] Add workspace tab navigation
- [ ] Test all workspace subroutes

**Phase 4: Testing**
- [ ] Test all public routes (logged out)
- [ ] Test all protected routes (logged in)
- [ ] Test navigation active states
- [ ] Test mobile menu
- [ ] Test all workspace tabs

---

## 🎯 Final Routing Table

| Route | Auth Required | Page Exists | Nav Link | Status |
|-------|---------------|-------------|----------|--------|
| `/` | No | ✅ | ✅ Public | ✅ Working |
| `/features` | No | ✅ | ✅ Public | ✅ Working |
| `/about` | No | ✅ | ✅ Public | ✅ Working |
| `/contact` | No | ✅ | ✅ Public | ✅ Working |
| `/login` | No | ✅ | ✅ Sign In | ✅ Working |
| `/dashboard` | Yes | ✅ | ✅ Protected | ✅ Working |
| `/ledger` | Yes | ❌ | ✅ Protected | ⚠️ **404 ERROR** |
| `/activity` | Yes | ❌ | ✅ Protected | ⚠️ **404 ERROR** |
| `/transactions` | Yes | ✅ | ❌ Missing | ⚠️ Page exists, no nav link |
| `/transactions/new` | Yes | ✅ | ❌ | ✅ Working |
| `/forecast` | Yes | ✅ | ❌ Missing | ⚠️ Page exists, no nav link |
| `/workspace` | Yes | ✅ | ❌ Missing | ⚠️ Page exists, no nav link |
| `/workspace/*` | Yes | ✅ | ❌ | ⚠️ No internal nav |
| `/profile` | Yes | ✅ | ✅ User menu | ✅ Working |
| `/settings` | Yes | ✅ | ✅ User menu | ✅ Working |
| `/admin` | Yes (Admin) | ✅ | ❌ | ✅ Working |
| `/unauthorized` | No | ✅ | ❌ | ✅ Working |

---

## 🚀 Quick Fix Commands

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Fix 1: Update AuthNav protected navigation
# Edit src/components/AuthNav.tsx manually

# Fix 2: Remove redundant navigation from landing
# Edit src/app/page.tsx manually

# Fix 3: Delete unused GlobalNav
rm src/components/GlobalNav.tsx

# Fix 4: Create workspace layout (optional)
touch src/app/workspace/layout.tsx
```

---

## 📚 Related Documentation

- **Auth System:** `AUTH_SYSTEM_GUIDE.md`
- **Okta Setup:** `OSAKA_OAKS_OKTA_SETUP.md`
- **Testing:** `AUTH_TESTING_CHECKLIST.md`

---

**Ready to fix the routing issues!** Use the checklist above to systematically address each problem. 🎯
