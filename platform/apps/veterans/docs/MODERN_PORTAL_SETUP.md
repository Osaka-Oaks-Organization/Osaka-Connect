# Modern Portal Setup Guide

## Overview

This document describes the modern user portal built with HTML5 layout grid, Tailwind CSS, shadcn/ui, React, and Next.js 14 App Router.

---

## 🎨 **Architecture**

### Technology Stack

| Technology       | Purpose           | Version |
| ---------------- | ----------------- | ------- |
| **Next.js**      | React framework   | 14.2.35 |
| **React**        | UI library        | 18+     |
| **Tailwind CSS** | Utility-first CSS | 3.x     |
| **shadcn/ui**    | Component library | Latest  |
| **TypeScript**   | Type safety       | 5.x     |

**Note:** Your app uses Next.js (not Vite). Vite is for standalone React apps, but Next.js provides better server-side rendering, routing, and API routes.

---

## 📁 **Component Structure**

### Layout Components (`src/components/layout/`)

#### 1. **Hero.tsx** - Hero Banner Component

```typescript
interface HeroProps {
  title: string;
  subtitle?: string;
  description?: string;
  actions?: ReactNode;
  backgroundImage?: string;
  gradient?: boolean;
}
```

**Features:**

- Gradient backgrounds with decorative elements
- Responsive typography (text-4xl to text-6xl)
- Action button support
- Wave decoration at bottom
- Background image overlay support

#### 2. **Footer.tsx** - Site Footer

```typescript
interface FooterProps {
  sections?: FooterSection[];
  showSocial?: boolean;
  companyName?: string;
}
```

**Features:**

- Multi-column layout (4 sections)
- Social media icons
- Responsive grid (mobile to desktop)
- Copyright and legal links
- Dark theme (slate-900 background)

#### 3. **Sidebar.tsx** - Navigation Sidebar

```typescript
interface SidebarProps {
  items: NavItem[];
  userRoles?: string[];
  collapsed?: boolean;
  onCollapse?: (collapsed: boolean) => void;
}
```

**Features:**

- Collapsible sidebar (w-16 collapsed, w-64 expanded)
- Role-based navigation filtering
- Active route highlighting
- Icon support with badges
- Smooth animations

**Built-in Icons:**

- Dashboard, Claims, Benefits, Profile, Settings, Staff, Admin

#### 4. **AppShell.tsx** - Main Layout Wrapper

```typescript
interface AppShellProps {
  children: ReactNode;
  sidebar?: { items; userRoles };
  showFooter?: boolean;
  showSidebar?: boolean;
}
```

**Features:**

- Full-height layout with sidebar
- Optional footer
- Flexible container
- Responsive design

#### 5. **DashboardGrid.tsx** - Grid System Components

**Components:**

- `StatCard` - Metric display cards with trends
- `ActionCard` - Interactive cards with icons
- `DashboardGrid` - Responsive grid (1-4 columns)
- `DashboardSection` - Titled sections with actions
- `Container` - Max-width containers (sm to full)

---

## 🎯 **Portal Page** (`app/portal/page.tsx`)

### Features

#### Layout Structure

```
┌─────────────────────────────────────┐
│          Hero Banner                │
│  (Welcome + User Info)              │
└─────────────────────────────────────┘
┌──────┬──────────────────────────────┐
│      │                              │
│ Side │  Overview Stats (4 cards)    │
│ bar  ├──────────────────────────────┤
│      │  Quick Actions (3x2 grid)    │
│      ├──────────────────────────────┤
│      │  Workforce Tools (admin)     │
│      ├──────────────────────────────┤
│      │  Recent Activity (list)      │
└──────┴──────────────────────────────┘
┌─────────────────────────────────────┐
│          Footer                     │
└─────────────────────────────────────┘
```

#### Sections

1. **Hero Banner**
   - Personalized greeting
   - Role-based subtitle
   - Gradient background with decorations

2. **Overview Stats** (4-column grid)
   - Active Claims (with trend indicator)
   - Monthly Benefits ($)
   - Documents Uploaded
   - New Messages (with badge)

3. **Quick Actions** (3-column grid)
   - File a Claim
   - Check Benefits
   - Find Facilities
   - VA Forms
   - Service History
   - Update Profile

4. **Workforce Tools** (conditional)
   - Staff Console (staff/admin)
   - Admin Console (admin only)
   - Okta Dashboard (external link)

5. **Recent Activity**
   - Timeline of recent actions
   - Status indicators
   - Hover effects

---

## 🎨 **Design System**

### Color Palette

| Usage      | Tailwind Classes         | Hex               |
| ---------- | ------------------------ | ----------------- |
| Primary    | `blue-600` to `blue-700` | #2563eb - #1d4ed8 |
| Background | `slate-50`               | #f8fafc           |
| Dark       | `slate-900`              | #0f172a           |
| Text       | `slate-600`, `slate-900` | #475569, #0f172a  |
| Success    | `green-600`              | #16a34a           |
| Warning    | `amber-600`              | #d97706           |
| Error      | `red-600`                | #dc2626           |

### Typography Scale

| Element       | Tailwind Class                     | Size    |
| ------------- | ---------------------------------- | ------- |
| Hero Title    | `text-4xl sm:text-5xl lg:text-6xl` | 36-60px |
| Section Title | `text-2xl`                         | 24px    |
| Card Title    | `text-lg`                          | 18px    |
| Body          | `text-base`                        | 16px    |
| Small         | `text-sm`                          | 14px    |
| Tiny          | `text-xs`                          | 12px    |

### Spacing System

Grid gaps: `gap-4` (1rem), `gap-6` (1.5rem), `gap-8` (2rem)
Padding: `p-4` to `p-8` (1rem to 2rem)
Margins: `mt-4` to `mt-12` (1rem to 3rem)

### Responsive Breakpoints

```css
sm: 640px   /* Mobile landscape */
md: 768px   /* Tablet */
lg: 1024px  /* Desktop */
xl: 1280px  /* Large desktop */
```

### Grid Layouts

#### 4-Column Stats

```tsx
<DashboardGrid columns={4}>
  // Desktop: 4 columns // Tablet: 2 columns // Mobile: 1 column
</DashboardGrid>
```

#### 3-Column Actions

```tsx
<DashboardGrid columns={3}>
  // Desktop: 3 columns // Tablet: 2 columns // Mobile: 1 column
</DashboardGrid>
```

---

## 🚀 **Building & Running**

### Development Mode

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Open browser
open http://localhost:3000/portal
```

### Docker Production Mode

```bash
# Build and run container
docker compose up --build -d

# Check health
docker ps | grep veterans-prod
curl http://localhost:3003/api/health

# View logs
docker logs -f veterans-prod

# Access portal
open http://localhost:3003/portal
```

### Environment Variables

```bash
# Required
SESSION_SECRET=your-secret-key-min-16-chars
OKTA_CLIENT_ID=your-okta-client-id
OKTA_CLIENT_SECRET=your-okta-secret

# Optional
OKTA_EXTERNAL_REDIRECT=false  # Internal portal (default)
SESSION_DURATION_SECONDS=300  # 5 minutes
```

---

## 📊 **Component Usage Examples**

### Using Hero Component

```tsx
import { Hero } from '@/components/layout';

<Hero
  title="Welcome to VeteransConnect"
  subtitle="Secure Portal"
  description="Access your benefits and services"
  actions={
    <>
      <Button size="lg">Get Started</Button>
      <Button size="lg" variant="outline">
        Learn More
      </Button>
    </>
  }
  gradient={true}
/>;
```

### Using Sidebar

```tsx
import { Sidebar, Icons } from '@/components/layout';

const navItems = [
  { label: 'Dashboard', href: '/portal', icon: Icons.Dashboard },
  { label: 'Claims', href: '/claims', icon: Icons.Claims, badge: '3' },
  { label: 'Admin', href: '/admin', icon: Icons.Admin, roles: ['admin'] },
];

<Sidebar items={navItems} userRoles={['admin', 'user']} collapsed={false} />;
```

### Using Dashboard Grid

```tsx
import { DashboardGrid, StatCard, ActionCard } from '@/components/layout';

<DashboardGrid columns={4}>
  <StatCard
    title="Active Claims"
    value="3"
    description="In progress"
    icon={Icons.Claims}
    trend={{ value: 12.5, isPositive: true }}
  />
</DashboardGrid>

<DashboardGrid columns={3}>
  <ActionCard
    title="File a Claim"
    description="Start a new application"
    href="/claims/new"
    icon={Icons.Claims}
  />
</DashboardGrid>
```

### Using AppShell

```tsx
import { AppShell } from '@/components/layout';

<AppShell
  sidebar={{
    items: navItems,
    userRoles: ['admin', 'staff'],
  }}
  showFooter={true}
>
  {/* Your page content */}
</AppShell>;
```

---

## 🎯 **Navigation Structure**

### Sidebar Navigation Items

```tsx
const sidebarItems = [
  {
    label: 'Dashboard',
    href: '/portal',
    icon: Icons.Dashboard,
  },
  {
    label: 'Claims',
    href: '/claims',
    icon: Icons.Claims,
    badge: '3', // Shows notification count
  },
  {
    label: 'Benefits',
    href: '/benefits',
    icon: Icons.Benefits,
  },
  {
    label: 'Profile',
    href: '/profile',
    icon: Icons.Profile,
  },
  {
    label: 'Staff Console',
    href: '/staff',
    icon: Icons.Staff,
    roles: ['staff', 'admin'], // Role-filtered
  },
  {
    label: 'Admin',
    href: '/admin',
    icon: Icons.Admin,
    roles: ['admin'], // Admin only
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: Icons.Settings,
  },
];
```

---

## 🔧 **Customization**

### Adding New Sections

```tsx
<DashboardSection
  title="My Custom Section"
  description="Section description"
  action={<Button>View All</Button>}
>
  <DashboardGrid columns={3}>{/* Your cards */}</DashboardGrid>
</DashboardSection>
```

### Custom Colors

Update `tailwind.config.js`:

```javascript
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          // ... add your colors
          900: '#1e3a8a',
        },
      },
    },
  },
};
```

### Adding New Icons

In `Sidebar.tsx`, add to `Icons` object:

```tsx
export const Icons = {
  // ... existing icons
  MyIcon: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="..." />
    </svg>
  ),
};
```

---

## ✅ **Accessibility Features**

- **Semantic HTML5** elements (`<nav>`, `<section>`, `<main>`, `<footer>`)
- **ARIA labels** on interactive elements
- **Keyboard navigation** support
- **Focus indicators** on all interactive elements
- **Screen reader** friendly labels
- **Responsive design** for all devices
- **Color contrast** meets WCAG AA standards

---

## 📱 **Responsive Behavior**

### Mobile (< 640px)

- Single column grid
- Sidebar hidden by default (add mobile menu toggle)
- Stacked stats and actions
- Full-width cards

### Tablet (640px - 1024px)

- 2-column grid
- Collapsible sidebar
- Optimized spacing

### Desktop (> 1024px)

- Full multi-column layouts
- Expanded sidebar
- Maximum content width (7xl container)

---

## 🧪 **Testing**

### Manual Testing Checklist

```bash
# 1. Build the app
docker compose up --build -d

# 2. Check container health
docker ps | grep veterans-prod

# 3. Test authentication
open http://localhost:3003/api/auth/okta

# 4. Access portal
open http://localhost:3003/portal

# 5. Test responsiveness
# Resize browser window (mobile, tablet, desktop)

# 6. Test navigation
# Click sidebar items
# Verify active state
# Test collapse/expand

# 7. Test role-based access
# Login as admin vs staff vs user
# Verify correct sections appear
```

### Component Testing

```tsx
// Test StatCard
<StatCard
  title="Test Stat"
  value="123"
  description="Test description"
  trend={{ value: 10, isPositive: true }}
/>

// Test ActionCard
<ActionCard
  title="Test Action"
  description="Test description"
  href="/test"
  badge="New"
/>

// Test Sidebar collapse
<Sidebar
  items={testItems}
  collapsed={true}
  onCollapse={(state) => console.log('Collapsed:', state)}
/>
```

---

## 🚨 **Troubleshooting**

### Docker Build Fails

```bash
# Restart Docker Desktop
# macOS: Restart Docker Desktop app

# Clean build cache
docker system prune -a

# Rebuild
docker compose up --build -d
```

### Components Not Found

```bash
# Verify files exist
ls -la src/components/layout/

# Check imports in pages
# Should be: from '@/components/layout'
```

### Styling Issues

```bash
# Ensure Tailwind is watching files
# Check tailwind.config.js includes:
content: [
  './app/**/*.{js,ts,jsx,tsx,mdx}',
  './src/components/**/*.{js,ts,jsx,tsx,mdx}',
],

# Rebuild
npm run build
```

---

## 📚 **Resources**

- **Next.js Docs:** https://nextjs.org/docs
- **Tailwind CSS:** https://tailwindcss.com/docs
- **shadcn/ui:** https://ui.shadcn.com
- **React:** https://react.dev

---

## 🎉 **What Was Built**

✅ **Layout Components:**

- Hero banner with gradient and decorations
- Responsive footer with social links
- Collapsible sidebar with role-based filtering
- App shell wrapper
- Dashboard grid system

✅ **Portal Page:**

- `/portal` - Complete user dashboard
- Stats overview (4 cards)
- Quick actions (6 cards)
- Workforce tools (conditional)
- Recent activity timeline

✅ **Features:**

- HTML5 semantic markup
- Tailwind CSS utility-first styling
- Advanced JavaScript (React hooks, state management)
- shadcn/ui components (Button, Card)
- Responsive grid layouts
- Role-based access control
- Dark mode ready (slate color palette)
- Accessibility compliant

✅ **Docker Ready:**

- Production Dockerfile configured
- docker-compose.yml updated
- Health checks included
- Environment variables supported

---

## 🚀 **Next Steps**

1. **Start Docker Desktop**
2. **Build container:** `docker compose up --build -d`
3. **Access portal:** `http://localhost:3003/portal`
4. **Login:** Use Okta staff credentials
5. **Explore:** Navigate through sidebar and cards

---

**The portal is ready to run once Docker Desktop is restarted!** 🎉
