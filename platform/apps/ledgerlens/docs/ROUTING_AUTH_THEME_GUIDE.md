# 🔐 Routing, Authentication & Theme Toggle Guide

Complete guide to the authentication flow, protected routing, and theme system in LedgerLens.

---

## 📋 Overview

### What's Been Implemented

✅ **Protected Routing** - Middleware guards routes that require authentication  
✅ **Authentication Flow** - Login → Redirect to protected page  
✅ **Theme Toggle** - Light/Dark mode with system preference support  
✅ **Session Management** - NextAuth session handling  
✅ **Smart Navigation** - Different nav items for logged in vs logged out users  

---

## 🛡️ Authentication & Protected Routes

### How It Works

#### 1. **Middleware** (`src/middleware.ts`)

Runs on **every request** before the page loads:

```typescript
// Protected routes (require login)
const protectedRoutes = [
  '/dashboard',
  '/ledger',
  '/activity',
  '/profile',
  '/settings',
];

// Public routes (no login required)
const publicRoutes = [
  '/',
  '/features',
  '/about',
  '/contact',
  '/login',
];
```

**Flow:**
1. User requests a page
2. Middleware checks if they have a valid session token
3. **If logged in:**
   - Visiting `/login` → Redirect to `/dashboard`
   - Visiting protected route → Allow access
4. **If NOT logged in:**
   - Visiting protected route → Redirect to `/login?callbackUrl=/protected-page`
   - Visiting public route → Allow access

#### 2. **Login Flow**

```
User visits /dashboard (protected)
  ↓
Middleware detects no session
  ↓
Redirect to /login?callbackUrl=/dashboard
  ↓
User logs in with Okta
  ↓
NextAuth creates session
  ↓
Redirect to callbackUrl (/dashboard)
  ↓
✅ User sees dashboard
```

#### 3. **Logout Flow**

```
User clicks "Sign Out" in nav
  ↓
signOut({ callbackUrl: '/' }) called
  ↓
Session destroyed
  ↓
Redirect to home page
  ↓
✅ User logged out
```

---

## 🧭 Navigation System

### Two Navigation States

#### **Public Nav** (Not Logged In)
```
Home | Features | About | Contact | [Theme Toggle] | Sign In
```

#### **Protected Nav** (Logged In)
```
Dashboard | Ledger | Activity | [Theme Toggle] | [User Avatar ▼]
  ↓ (dropdown)
  Profile
  Settings
  ───────
  Sign Out
```

### AuthNav Component

**File:** `src/components/AuthNav.tsx`

Uses `useSession()` hook to detect authentication state:

```typescript
const { data: session, status } = useSession();

// Show different nav items based on auth state
const navItems = session ? protectedNavItems : publicNavItems;
```

**Features:**
- ✅ Automatically switches nav items when user logs in/out
- ✅ Shows user avatar and name when logged in
- ✅ Dropdown menu with profile, settings, sign out
- ✅ Mobile-responsive with hamburger menu
- ✅ Active route highlighting

---

## 🌓 Theme Toggle System

### How It Works

#### 1. **ThemeProvider** (`src/components/theme-provider.tsx`)

Wraps the entire app in `layout.tsx`:

```typescript
<ThemeProvider
  attribute="class"           // Uses 'dark' class on <html>
  defaultTheme="system"       // Follows system preference
  enableSystem                // Detects OS theme
  disableTransitionOnChange   // Smooth transitions
>
  {children}
</ThemeProvider>
```

#### 2. **ThemeToggle Component** (`src/components/theme-toggle.tsx`)

Dropdown button with three options:

```
☀️ Light
🌙 Dark
💻 System
```

**Implementation:**
```typescript
const { setTheme } = useTheme();

<DropdownMenuItem onClick={() => setTheme("light")}>
  Light
</DropdownMenuItem>
```

#### 3. **CSS Classes**

Theme system uses Tailwind's `dark:` modifier:

```tsx
<div className="bg-white dark:bg-gray-900">
  <h1 className="text-black dark:text-white">
    Hello World
  </h1>
</div>
```

**How it works:**
- Light mode: `<html>` has no `dark` class
- Dark mode: `<html>` has `dark` class
- CSS applies `dark:` styles when class present

---

## 📁 File Structure

```
src/
├── app/
│   ├── layout.tsx                    # Root layout with providers
│   ├── page.tsx                      # Home page (public)
│   ├── login/page.tsx                # Login page
│   ├── dashboard/page.tsx            # Protected page
│   ├── ledger/page.tsx               # Protected page
│   ├── activity/page.tsx             # Protected page
│   ├── profile/page.tsx              # Protected page
│   └── settings/page.tsx             # Protected page
│
├── middleware.ts                     # Authentication guard
│
├── components/
│   ├── AuthNav.tsx                   # Smart navigation component
│   ├── GlobalNav.tsx                 # Old nav (can remove)
│   ├── theme-toggle.tsx              # Theme switcher
│   ├── theme-provider.tsx            # Theme context
│   ├── providers/
│   │   └── SessionProvider.tsx       # NextAuth session wrapper
│   └── ui/
│       ├── avatar.tsx                # User avatar component
│       ├── button.tsx                # Button component
│       └── dropdown-menu.tsx         # Dropdown menu component
│
└── lib/
    └── auth.ts                       # NextAuth configuration
```

---

## 🚀 Usage Examples

### 1. Create a Protected Page

```typescript
// src/app/dashboard/page.tsx
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  const session = await auth();
  
  if (!session) {
    redirect('/login');
  }

  return (
    <div>
      <h1>Welcome, {session.user?.name}!</h1>
      {/* Protected content */}
    </div>
  );
}
```

**Or use client component:**
```typescript
'use client';

import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';

export default function DashboardPage() {
  const { data: session, status } = useSession();

  if (status === 'loading') return <div>Loading...</div>;
  if (!session) redirect('/login');

  return <div>Welcome, {session.user?.name}!</div>;
}
```

### 2. Add a Nav Link

**In AuthNav.tsx:**

```typescript
// For public pages
const publicNavItems = [
  { href: '/pricing', label: 'Pricing' }, // Add new item
];

// For protected pages
const protectedNavItems = [
  { href: '/reports', label: 'Reports', icon: 'bar_chart' }, // Add new item
];
```

### 3. Protect an API Route

API routes are automatically protected by middleware. But you can also check manually:

```typescript
// src/app/api/data/route.ts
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

  // Return protected data
  return NextResponse.json({ data: 'secret' });
}
```

### 4. Use Theme in Components

```typescript
'use client';

import { useTheme } from 'next-themes';

export function MyComponent() {
  const { theme, setTheme } = useTheme();

  return (
    <div>
      <p>Current theme: {theme}</p>
      <button onClick={() => setTheme('dark')}>
        Dark Mode
      </button>
    </div>
  );
}
```

### 5. Conditional Rendering Based on Auth

```typescript
'use client';

import { useSession } from 'next-auth/react';

export function ConditionalComponent() {
  const { data: session } = useSession();

  if (!session) {
    return <p>Please log in to see this content.</p>;
  }

  return (
    <div>
      <p>Hello, {session.user?.name}!</p>
      <p>Your email: {session.user?.email}</p>
    </div>
  );
}
```

---

## 🔧 Configuration

### Add New Protected Routes

**In `src/middleware.ts`:**

```typescript
const protectedRoutes = [
  '/dashboard',
  '/ledger',
  '/activity',
  '/profile',
  '/settings',
  '/reports',       // Add new route
  '/analytics',     // Add new route
];
```

### Change Theme Default

**In `src/app/layout.tsx`:**

```typescript
<ThemeProvider
  attribute="class"
  defaultTheme="dark"  // Change to 'light', 'dark', or 'system'
  enableSystem
  disableTransitionOnChange
>
```

### Customize Theme Colors

**In `src/app/globals.css`:**

```css
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    /* Add more custom colors */
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    /* Dark mode colors */
  }
}
```

---

## 🎨 Theme System Details

### Available Themes

1. **Light Mode** - Bright, high contrast
2. **Dark Mode** - Dark background, light text
3. **System** - Follows OS preference

### Theme Storage

Theme preference is saved in:
- `localStorage` (persists across sessions)
- Key: `theme`
- Values: `'light'`, `'dark'`, `'system'`

### System Theme Detection

```typescript
// Automatically detects OS theme
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

// Updates when OS theme changes
prefersDark.addEventListener('change', (e) => {
  if (theme === 'system') {
    // Apply new system theme
  }
});
```

---

## 🔐 Session Management

### Session Data Structure

```typescript
interface Session {
  user: {
    id: string;
    name: string;
    email: string;
    image?: string;
    oktaSub?: string;
    groups?: string[];
    roles?: string[];
  };
  expires: string; // ISO date
}
```

### Check Session Status

```typescript
const { data: session, status } = useSession();

// status: 'loading' | 'authenticated' | 'unauthenticated'

if (status === 'loading') {
  return <div>Loading...</div>;
}

if (status === 'authenticated') {
  return <div>Welcome, {session.user.name}</div>;
}

return <div>Please log in</div>;
```

### Session Expiration

- Sessions expire based on `NEXTAUTH_SECRET` configuration
- Expired sessions automatically redirect to login
- Refresh tokens keep session alive

---

## 🧪 Testing the Flow

### 1. Test Protected Routes

```bash
# Start dev server
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens
pnpm dev

# Or with Docker
./docker-dev.sh start-bg
```

**Test steps:**
1. Visit http://localhost:3001
2. Click "Dashboard" link (or visit /dashboard directly)
3. Should redirect to `/login?callbackUrl=/dashboard`
4. Log in with Okta
5. Should redirect back to `/dashboard`
6. ✅ Protected page accessible

### 2. Test Theme Toggle

1. Open http://localhost:3001
2. Click sun/moon icon in nav
3. Select "Dark" → Page should go dark
4. Select "Light" → Page should go light
5. Select "System" → Should match your OS theme
6. Refresh page → Theme should persist
7. ✅ Theme toggle working

### 3. Test Navigation

**When logged OUT:**
- See: Home, Features, About, Contact, Sign In
- Click "Sign In" → Goes to login page

**When logged IN:**
- See: Dashboard, Ledger, Activity, User Avatar
- Click avatar → See Profile, Settings, Sign Out
- Click "Sign Out" → Logs out and goes to home page
- ✅ Navigation working

---

## 🐛 Troubleshooting

### Issue: Theme doesn't persist

**Fix:**
```bash
# Clear browser storage
localStorage.clear();

# Or check if ThemeProvider is wrapping the app
# in layout.tsx
```

### Issue: Middleware redirects in loop

**Fix:**
```typescript
// Make sure /login is in publicRoutes
const publicRoutes = [
  '/login',  // Must be here!
];
```

### Issue: Session shows null after login

**Fix:**
```bash
# Check environment variables
echo $NEXTAUTH_SECRET
echo $NEXTAUTH_URL

# Restart server after changing env vars
```

### Issue: Avatar component not found

**Fix:**
```bash
# Install Radix UI Avatar
pnpm add @radix-ui/react-avatar

# Avatar component is in src/components/ui/avatar.tsx
```

---

## 📚 Key Concepts

### Middleware vs Server Components vs Client Components

| Feature | Middleware | Server Component | Client Component |
|---------|-----------|------------------|------------------|
| **Runs on** | Every request | Server | Browser |
| **Auth check** | ✅ Fast | ✅ Secure | ❌ Less secure |
| **Redirects** | ✅ Before render | ✅ Before render | ⚠️ After render |
| **Use case** | Route guards | Protected pages | Interactive UI |

**Best practice:** Use middleware for route protection, server components for data fetching, client components for interactivity.

### NextAuth vs React Router

You mentioned "routing dom" (React Router), but **LedgerLens uses Next.js**, which has:

- **Built-in routing** (file-based, no React Router needed)
- **Middleware** for auth guards (instead of ProtectedRoute wrapper)
- **Server-side auth** (more secure than client-side)

**Migration from React Router:**

| React Router | Next.js Equivalent |
|--------------|-------------------|
| `<BrowserRouter>` | Not needed (built-in) |
| `<Route>` | File in `app/` directory |
| `<Link>` | `import Link from 'next/link'` |
| `<Navigate>` | `redirect()` function |
| `useNavigate()` | `import { useRouter } from 'next/navigation'` |
| `<ProtectedRoute>` | Middleware |

---

## ✅ Summary

### What You Now Have:

✅ **Protected Routes** - `/dashboard`, `/ledger`, `/activity` require login  
✅ **Login Flow** - Redirects to login → Logs in → Returns to intended page  
✅ **Smart Navigation** - Shows different items for logged in/out users  
✅ **Theme Toggle** - Light/Dark mode with persistence  
✅ **User Menu** - Avatar dropdown with profile, settings, sign out  
✅ **Mobile Responsive** - Works on all screen sizes  
✅ **Session Management** - Secure NextAuth integration  

### Next Steps:

1. **Create protected pages** (`/dashboard/page.tsx`, etc.)
2. **Test the flow** (try logging in/out)
3. **Customize theme colors** (in `globals.css`)
4. **Add more nav links** (in `AuthNav.tsx`)

---

## 🚀 Quick Start

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform/apps/ledgerlens

# Start dev server
pnpm dev

# Or with Docker
./docker-dev.sh start-bg

# Open browser
open http://localhost:3001

# Try:
# 1. Toggle theme (sun/moon icon)
# 2. Click "Sign In"
# 3. Log in with Okta
# 4. See dashboard
# 5. Click avatar → Sign Out
```

Everything is ready to go! 🎉
