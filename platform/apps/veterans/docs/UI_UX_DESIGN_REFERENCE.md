# UI/UX Design Reference — Comprehensive Terminology Guide

**Web Interface Design Fundamentals for VeteransConnect**

---

## Table of Contents

1. [Page-Level Regions (Landmarks)](#1-page-level-regions-landmarks)
2. [Header Anatomy](#2-header-anatomy)
3. [Hero Anatomy](#3-hero-anatomy)
4. [Layout & Grid Terminology](#4-layout--grid-terminology)
5. [Body Section Types](#5-body-section-types)
6. [Footer Anatomy](#6-footer-anatomy)
7. [Overlays & Feedback Components](#7-overlays--feedback-components)
8. [Design System Vocabulary](#8-design-system-vocabulary)
9. [Visual Design Fundamentals](#9-visual-design-fundamentals)
10. [Interaction Design & States](#10-interaction-design--states)
11. [Forms — Where Most Web UX Lives](#11-forms--where-most-web-ux-lives)
12. [Content Design](#12-content-design)
13. [Accessibility (Beyond Contrast)](#13-accessibility-beyond-contrast)
14. [Performance is UX](#14-performance-is-ux)
15. [Research & Testing Methods](#15-research--testing-methods)
16. [Heuristics Worth Memorizing](#16-heuristics-worth-memorizing)
17. [Tools](#17-tools)
18. [Applied to GovCon Sites](#18-applied-to-govcon-sites)

---

## 1. Page-Level Regions (Landmarks)

These are the top-level structural zones. Each maps to a semantic HTML element and ARIA landmark for screen reader navigation.

| Term              | Also Called                         | HTML                   | Landmark Role   | Purpose                             |
| ----------------- | ----------------------------------- | ---------------------- | --------------- | ----------------------------------- |
| **Header**        | Masthead, topbar, chrome            | `<header>`             | `banner`        | Site identity, primary navigation   |
| **Navigation**    | Primary nav, global nav             | `<nav>`                | `navigation`    | Main menu                           |
| **Main**          | Content well, content area          | `<main>`               | `main`          | Primary page content                |
| **Sidebar**       | Aside, rail, side panel, gutter nav | `<aside>`              | `complementary` | Supplementary content               |
| **Footer**        | Colophon, fat footer                | `<footer>`             | `contentinfo`   | Site-wide links, legal, contact     |
| **Search Region** | —                                   | `<form role="search">` | `search`        | Site-wide search                    |
| **Skip Link**     | Skip nav, bypass block              | `<a href="#main">`     | —               | Accessibility: jump to main content |

**"Chrome"** is the umbrella term for all persistent UI around your content — header, nav, footer.

**Example Structure:**

```tsx
<a href="#main" className="sr-only focus:not-sr-only">Skip to content</a>

<header>
  <nav aria-label="Primary navigation">
    {/* Main menu */}
  </nav>
</header>

<main id="main">
  {/* Page content */}
</main>

<aside aria-label="Table of contents">
  {/* Sidebar */}
</aside>

<footer>
  {/* Footer content */}
</footer>
```

---

## 2. Header Anatomy

| Term                     | What It Is                                                             |
| ------------------------ | ---------------------------------------------------------------------- |
| **Wordmark / Logotype**  | Company name set as typography                                         |
| **Brandmark / Logomark** | The symbol/icon alone                                                  |
| **Lockup**               | Mark + wordmark locked together as one unit                            |
| **Utility Nav**          | Small links above/right of primary nav (login, language, search)       |
| **Eyebrow Bar**          | Thin strip above the header (contact info, gov "official site" banner) |
| **Announcement Bar**     | Promo/alert strip, usually dismissible                                 |
| **Primary Nav**          | The main menu                                                          |
| **Mega Menu**            | Large multi-column dropdown panel                                      |
| **Flyout**               | Submenu that slides out sideways                                       |
| **Hamburger**            | The ☰ mobile menu trigger                                             |
| **Off-Canvas Menu**      | Mobile menu that slides in from an edge (shadcn: `Sheet`)              |
| **Sticky Header**        | Stays visible on scroll (`position: sticky`)                           |
| **Affix / Pinned**       | Same idea, older Bootstrap term                                        |
| **Condensing Header**    | Shrinks as you scroll down                                             |
| **Breadcrumb**           | The `Home › Docs › API` navigation trail                               |

**Example:**

```tsx
<header className="sticky top-0 z-50 bg-white border-b">
  {/* Announcement Bar */}
  <div className="bg-blue-600 text-white text-sm py-2 text-center">
    Now accepting GSA Schedule 70 orders
  </div>

  {/* Utility Nav */}
  <div className="bg-gray-50 border-b py-1">
    <div className="container flex justify-end gap-4 text-sm">
      <a href="/contact">Contact</a>
      <a href="/careers">Careers</a>
      <a href="/login">Login</a>
    </div>
  </div>

  {/* Primary Header */}
  <div className="container flex items-center justify-between py-4">
    {/* Lockup */}
    <Link href="/" className="flex items-center gap-2">
      <img src="/logo.svg" alt="" className="h-8" />
      <span className="font-semibold text-xl">Osaka Oaks</span>
    </Link>

    {/* Desktop Nav */}
    <nav className="hidden md:flex gap-6">
      <a href="/capabilities">Capabilities</a>
      <a href="/contract-vehicles">Contract Vehicles</a>
      <a href="/contact">Contact</a>
    </nav>

    {/* Mobile Hamburger */}
    <Sheet>
      <SheetTrigger className="md:hidden">
        <Menu className="h-6 w-6" />
      </SheetTrigger>
      <SheetContent side="left">{/* Mobile nav content */}</SheetContent>
    </Sheet>
  </div>

  {/* Breadcrumbs */}
  <div className="border-t py-2">
    <Breadcrumbs />
  </div>
</header>
```

---

## 3. Hero Anatomy

The hero is the first full-width block after the header.

| Term                             | What It Is                                              |
| -------------------------------- | ------------------------------------------------------- |
| **Hero / Hero Banner**           | The whole first-impression block                        |
| **Above the Fold**               | Visible before scrolling                                |
| **Eyebrow / Kicker**             | Small label above the headline ("FOR FEDERAL AGENCIES") |
| **Headline**                     | The `<h1>`                                              |
| **Subhead / Dek / Standfirst**   | Supporting sentence under the headline                  |
| **CTA**                          | Call to action — the button                             |
| **Primary / Secondary CTA**      | Filled vs. outline button pair                          |
| **Hero Media**                   | The image/video/illustration                            |
| **Scrim**                        | Dark gradient over an image so text stays readable      |
| **Overlay**                      | Any layer on top of the media                           |
| **Full-Bleed**                   | Runs edge-to-edge, ignoring the container               |
| **Split Hero**                   | Text one side, media the other (50/50)                  |
| **Trust Bar / Social proof Bar** | Logo strip directly under the hero                      |
| **Section Divider**              | Shape between sections (wave, angle, curve)             |
| **Scroll Cue**                   | The little "↓" hint at the bottom                       |

**Example:**

```tsx
<section className="relative w-screen bg-gradient-to-br from-blue-900 to-blue-700">
  {/* Scrim (if using background image) */}
  <div className="absolute inset-0 bg-black/50" />

  <div className="container relative py-20 text-white">
    {/* Eyebrow */}
    <p className="text-sm font-semibold tracking-wide uppercase text-blue-200 mb-4">
      For Federal Agencies
    </p>

    {/* Headline */}
    <h1 className="text-5xl font-bold mb-6">
      Secure IT Solutions Built for Mission-Critical Operations
    </h1>

    {/* Subhead */}
    <p className="text-xl text-blue-100 mb-8 max-w-3xl">
      Osaka Oaks LLC delivers cloud engineering, DevSecOps, and AI/ML services for Department of
      Defense and Federal Civilian agencies.
    </p>

    {/* Primary + Secondary CTAs */}
    <div className="flex gap-4">
      <Button size="lg">Download Capability Statement</Button>
      <Button size="lg" variant="outline">
        View Capabilities
      </Button>
    </div>
  </div>

  {/* Scroll Cue */}
  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 animate-bounce">
    <ChevronDown className="h-6 w-6 text-white" />
  </div>
</section>;

{
  /* Trust Bar */
}
<section className="py-8 bg-gray-50 border-y">
  <div className="container">
    <p className="text-center text-sm text-gray-600 mb-4">Trusted by</p>
    <div className="flex justify-center items-center gap-12 opacity-60">
      <img src="/logos/dod.svg" alt="Department of Defense" className="h-12" />
      <img src="/logos/va.svg" alt="Veterans Affairs" className="h-12" />
      <img src="/logos/dhs.svg" alt="Homeland Security" className="h-12" />
    </div>
  </div>
</section>;
```

---

## 4. Layout & Grid Terminology

| Term                            | What It Is                                | Tailwind                           |
| ------------------------------- | ----------------------------------------- | ---------------------------------- |
| **Container / Wrapper**         | Centers content, caps max width           | `container mx-auto max-w-7xl`      |
| **Gutter**                      | Space between columns                     | `gap-6`                            |
| **Padding / Inline Padding**    | Space inside the container edges          | `px-4 md:px-8`                     |
| **Column**                      | A grid track                              | `col-span-4`                       |
| **12-Column Grid**              | The classic layout unit                   | `grid-cols-12`                     |
| **Bento Grid**                  | Mixed-size tiles, Japanese lunchbox style | `grid` + varied `col-span`         |
| **Masonry**                     | Pinterest-style staggered heights         | `columns-3`                        |
| **Holy Grail Layout**           | Header + 3 columns + footer               | Classic CSS layout pattern         |
| **Full-Bleed**                  | Breaks out to viewport width              | `w-screen`                         |
| **Breakout**                    | Extends slightly past the container       | Custom negative margin             |
| **Fluid vs. Fixed**             | Percentage-based vs. pixel-based width    | `w-full` vs. `w-[500px]`           |
| **Breakpoint**                  | Width where layout changes                | `sm:` `md:` `lg:` `xl:` `2xl:`     |
| **Responsive**                  | Adapts to viewport                        | All Tailwind breakpoint prefixes   |
| **Intrinsic Layout**            | Sizes from content, not media queries     | `flex-wrap`, `minmax()`            |
| **Container Query**             | Responds to parent width, not viewport    | `@container`                       |
| **Aspect Ratio**                | Locked width:height                       | `aspect-video` `aspect-square`     |
| **Whitespace / Negative Space** | Empty space as a design element           | Intentional use of padding/margin  |
| **Vertical Rhythm**             | Consistent spacing scale down the page    | `space-y-8`                        |
| **Safe Area**                   | Notch/home-bar insets on mobile           | `pb-[env(safe-area-inset-bottom)]` |
| **Z-Index / Stacking Context**  | Layer ordering                            | `z-50`                             |
| **Viewport**                    | The visible browser area                  | `h-screen` `h-dvh`                 |

**Reading Patterns:**

- **F-pattern** — How people scan text-heavy pages (eyes move left-to-right, then down)
- **Z-pattern** — How people scan sparse landing pages (diagonal scanning)
- **Gutenberg Diagram** — Four quadrants of attention (top-left = primary)

**Example:**

```tsx
{
  /* Full-bleed hero */
}
<section className="w-screen bg-gradient-to-br from-blue-900 to-blue-700">
  <div className="container mx-auto max-w-7xl px-4 py-20">{/* Content */}</div>
</section>;

{
  /* Standard container */
}
<section className="py-16">
  <div className="container mx-auto max-w-7xl px-4">
    {/* 12-column grid */}
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-12 md:col-span-8">Main content</div>
      <aside className="col-span-12 md:col-span-4">Sidebar</aside>
    </div>
  </div>
</section>;

{
  /* Bento grid (mixed sizes) */
}
<div className="grid grid-cols-4 grid-rows-3 gap-4">
  <div className="col-span-2 row-span-2">Large tile</div>
  <div className="col-span-2 row-span-1">Wide tile</div>
  <div className="col-span-1 row-span-1">Small tile</div>
  <div className="col-span-1 row-span-1">Small tile</div>
</div>;
```

---

## 5. Body Section Types

Each section type has a conventional name — useful when communicating with designers.

| Term                          | What It Is                                      |
| ----------------------------- | ----------------------------------------------- |
| **Section / Band / Stripe**   | One full-width horizontal block                 |
| **Feature Grid**              | 3–6 tiles of features with icons                |
| **Card**                      | Bordered content container                      |
| **Tile**                      | Card-like, usually square, often clickable      |
| **Media Object**              | Image left, text right, small scale             |
| **Zigzag / Alternating**      | Media flips side each row                       |
| **Split Screen**              | 50/50 layout                                    |
| **Logo Cloud / Logo Wall**    | Grid of client or partner logos                 |
| **Stat Band / Metrics Strip** | Big numbers in a row                            |
| **Testimonial / Pull Quote**  | Customer quote block                            |
| **Accordion**                 | Collapsible rows (FAQs) — shadcn `Accordion`    |
| **Tabs**                      | Switchable panels — shadcn `Tabs`               |
| **Stepper / Wizard**          | Multi-step flow with progress                   |
| **Timeline**                  | Chronological vertical list                     |
| **Pricing Table**             | Tiered comparison columns                       |
| **Comparison Table**          | Feature matrix                                  |
| **CTA Band**                  | Full-width "ready to get started" strip         |
| **Marquee / Ticker**          | Scrolling horizontal strip                      |
| **Carousel / Slider**         | Swipeable panels (use sparingly — bad for a11y) |
| **Callout / Admonition**      | Highlighted note/warning box                    |
| **Anchor Sections**           | Sections with `id` targets for `#hash` links    |
| **On-This-Page / TOC**        | The scroll-spy sidebar                          |

**Example — Feature Grid:**

```tsx
<section className="py-16 bg-gray-50">
  <div className="container mx-auto max-w-7xl px-4">
    <h2 className="text-3xl font-bold text-center mb-12">Core Capabilities</h2>

    <div className="grid md:grid-cols-3 gap-8">
      {[
        {
          icon: Cloud,
          title: 'Cloud & Platform Engineering',
          desc: 'AWS GovCloud, Azure Government, Kubernetes',
        },
        {
          icon: Shield,
          title: 'Cybersecurity & Zero Trust',
          desc: 'RMF, CMMC, IAM, continuous authorization',
        },
        {
          icon: Database,
          title: 'Data Engineering & AI',
          desc: 'Postgres, pgvector, RAG, LLM integration',
        },
      ].map((feature) => (
        <div
          key={feature.title}
          className="bg-white p-6 rounded-lg border hover:border-blue-500 hover:shadow-lg transition"
        >
          <feature.icon className="h-10 w-10 text-blue-600 mb-4" />
          <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
          <p className="text-gray-600">{feature.desc}</p>
        </div>
      ))}
    </div>
  </div>
</section>
```

**Example — Stat Band:**

```tsx
<section className="py-12 bg-blue-900 text-white">
  <div className="container mx-auto max-w-7xl px-4">
    <div className="grid md:grid-cols-4 gap-8 text-center">
      <div>
        <div className="text-5xl font-bold mb-2">99.95%</div>
        <div className="text-blue-200">Uptime SLA</div>
      </div>
      <div>
        <div className="text-5xl font-bold mb-2">< 2.5s</div>
        <div className="text-blue-200">Avg Page Load</div>
      </div>
      <div>
        <div className="text-5xl font-bold mb-2">110/110</div>
        <div className="text-blue-200">NIST 800-171 Score</div>
      </div>
      <div>
        <div className="text-5xl font-bold mb-2">24/7</div>
        <div className="text-blue-200">Support Available</div>
      </div>
    </div>
  </div>
</section>
```

---

## 6. Footer Anatomy

| Term                            | What It Is                                  |
| ------------------------------- | ------------------------------------------- |
| **Fat Footer**                  | Multi-column footer with a full sitemap     |
| **Footer Columns / Link Lists** | Grouped nav links                           |
| **Legal Bar / Sub-Footer**      | Bottom strip with copyright and legal links |
| **Copyright Line**              | © 2026 Company                              |
| **Colophon**                    | Credits — who built it, with what tools     |
| **Back-to-Top**                 | The ↑ button                                |
| **Newsletter Capture**          | Email signup block                          |

**Example:**

```tsx
<footer className="bg-gray-900 text-gray-300">
  {/* Fat Footer */}
  <div className="container mx-auto max-w-7xl px-4 py-12">
    <div className="grid md:grid-cols-4 gap-8">
      <div>
        <h3 className="font-semibold text-white mb-4">Services</h3>
        <ul className="space-y-2">
          <li>
            <a href="/capabilities/cloud">Cloud Engineering</a>
          </li>
          <li>
            <a href="/capabilities/cybersecurity">Cybersecurity</a>
          </li>
          <li>
            <a href="/capabilities/data">Data & AI</a>
          </li>
        </ul>
      </div>
      <div>
        <h3 className="font-semibold text-white mb-4">Contracting</h3>
        <ul className="space-y-2">
          <li>
            <a href="/contract-vehicles">Contract Vehicles</a>
          </li>
          <li>
            <a href="/past-performance">Past Performance</a>
          </li>
          <li>
            <a href="/small-business">Teaming</a>
          </li>
        </ul>
      </div>
      <div>
        <h3 className="font-semibold text-white mb-4">Company</h3>
        <ul className="space-y-2">
          <li>
            <a href="/about">About</a>
          </li>
          <li>
            <a href="/careers">Careers</a>
          </li>
          <li>
            <a href="/contact">Contact</a>
          </li>
        </ul>
      </div>
      <div>
        <h3 className="font-semibold text-white mb-4">Newsletter</h3>
        <p className="text-sm mb-4">Get monthly updates on federal IT modernization.</p>
        <form className="flex gap-2">
          <input type="email" placeholder="Email" className="flex-1 px-3 py-2 rounded" />
          <button className="px-4 py-2 bg-blue-600 text-white rounded">Subscribe</button>
        </form>
      </div>
    </div>
  </div>

  {/* Legal Bar / Sub-Footer */}
  <div className="border-t border-gray-800 py-6">
    <div className="container mx-auto max-w-7xl px-4 flex flex-col md:flex-row justify-between items-center gap-4 text-sm">
      <p>© 2026 Osaka Oaks LLC. All rights reserved.</p>
      <div className="flex gap-6">
        <a href="/privacy">Privacy Policy</a>
        <a href="/terms">Terms of Service</a>
        <a href="/accessibility">Accessibility</a>
      </div>
    </div>
  </div>

  {/* Back-to-Top */}
  <button
    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    className="fixed bottom-8 right-8 p-3 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700"
    aria-label="Back to top"
  >
    <ChevronUp className="h-6 w-6" />
  </button>
</footer>
```

---

## 7. Overlays & Feedback Components

These are the components people most often can't name when requesting them.

| Term                                    | What It Is                               | shadcn Component                  |
| --------------------------------------- | ---------------------------------------- | --------------------------------- |
| **Modal / Dialog**                      | Blocking centered overlay                | `Dialog`                          |
| **Drawer / Sheet / Off-Canvas**         | Slides in from an edge                   | `Sheet`, `Drawer`                 |
| **Popover**                             | Anchored floating panel, click-triggered | `Popover`                         |
| **Tooltip**                             | Small hover label                        | `Tooltip`                         |
| **Dropdown Menu**                       | Action list from a trigger               | `DropdownMenu`                    |
| **Select**                              | Choose one value from a list             | `Select`                          |
| **Combobox / Autocomplete / Typeahead** | Search + select                          | `Command`                         |
| **Command Palette**                     | ⌘K launcher                              | `CommandDialog`                   |
| **Toast / Snackbar**                    | Transient corner notification            | `Sonner`                          |
| **Alert / Banner**                      | Persistent inline message                | `Alert`                           |
| **Skeleton**                            | Gray placeholder while loading           | `Skeleton`                        |
| **Spinner / Loader**                    | Indeterminate progress                   | Custom or `Loader2` icon          |
| **Empty State / Zero State**            | "Nothing here yet" screen                | Custom component                  |
| **Error State / Fallback**              | What renders when it breaks              | `errorElement` in routing         |
| **Backdrop / Scrim**                    | Dimmed layer behind a modal              | Built into Radix Dialog           |
| **Focus Trap**                          | Keeps keyboard focus inside a modal      | Built into Radix primitives       |
| **Sticky CTA / Action Bar**             | Button bar pinned to the bottom          | `fixed bottom-0`                  |
| **Pagination**                          | Page through data                        | `Pagination`                      |
| **Infinite Scroll**                     | Auto-load more on scroll                 | Custom with Intersection Observer |
| **Load More**                           | Button-triggered pagination              | Custom button                     |

**Example — Toast:**

```tsx
'use client';

import { toast } from 'sonner';

export function MyForm() {
  const handleSubmit = async () => {
    try {
      await saveData();
      toast.success('Data saved successfully');
    } catch (error) {
      toast.error('Failed to save data');
    }
  };

  return <form onSubmit={handleSubmit}>...</form>;
}
```

**Example — Skeleton Loading State:**

```tsx
import { Skeleton } from '@/components/ui/skeleton';

export function DataTable({ loading, data }: { loading: boolean; data: any[] }) {
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return <table>...</table>;
}
```

---

## 8. Design System Vocabulary

| Term              | Definition                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| **Atomic Design** | Design methodology: atoms (button) → molecules (search field) → organisms (header) → templates → pages |
| **Design Tokens** | Named values for color, spacing, radius, typography (e.g., `color.primary.500`, `spacing.4`)           |
| **Primitive**     | An unstyled behavioral component (Radix UI)                                                            |
| **Variant**       | A styled version of one component (`variant="outline"`), managed by CVA                                |
| **Slot**          | A named hole a consumer fills (`asChild` in Radix)                                                     |
| **Composition**   | Building complex UI from small parts instead of prop explosions                                        |
| **Type Scale**    | Ratio-based sequence of font sizes (1.25, 1.333, 1.5, etc.)                                            |
| **Spacing Scale** | Ratio-based sequence of spacing values (4px base: 4, 8, 12, 16, 24, 32...)                             |
| **Elevation**     | Shadow depth system (0 = flat, 1 = raised, 2 = floating)                                               |
| **Skin / Theme**  | Swappable token set (light/dark, or brand-specific)                                                    |

**Example — Design Tokens in Code:**

```typescript
// src/lib/design-tokens.ts
export const tokens = {
  color: {
    primary: {
      50: '#eff6ff',
      500: '#3b82f6',
      900: '#1e3a8a',
    },
    neutral: {
      50: '#fafafa',
      500: '#737373',
      900: '#171717',
    },
  },
  spacing: {
    1: '0.25rem', // 4px
    2: '0.5rem', // 8px
    4: '1rem', // 16px
    8: '2rem', // 32px
  },
  radius: {
    sm: '0.375rem', // 6px
    md: '0.5rem', // 8px
    lg: '0.75rem', // 12px
  },
  elevation: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
  },
};
```

---

## 9. Visual Design Fundamentals

| Element              | What to Decide                                            | Practical Rule                                  |
| -------------------- | --------------------------------------------------------- | ----------------------------------------------- |
| **Type Scale**       | Sizes from a ratio (1.25 or 1.333)                        | 5–7 steps, no more                              |
| **Typeface Pairing** | Display + body, or one family                             | Two families max. Variable fonts save weight    |
| **Measure**          | Line length                                               | 45–75 characters. Longer is unreadable          |
| **Leading**          | Line height                                               | 1.5 for body text, 1.1–1.2 for headlines        |
| **Tracking**         | Letter spacing                                            | Tighten large text, loosen small caps           |
| **Color System**     | Primary, neutral ramp, semantic (success/warn/error/info) | 9–11 steps per ramp                             |
| **Contrast**         | WCAG ratios                                               | 4.5:1 body text, 3:1 large text and UI controls |
| **Spacing Scale**    | 4px or 8px base                                           | Every margin/padding a multiple                 |
| **Radius Scale**     | Corner rounding                                           | 3 values: sm, md, lg                            |
| **Elevation**        | Shadow depth levels                                       | 4–5 levels tied to z-index meaning              |
| **Iconography**      | One family, one stroke weight                             | Never mix icon sets (e.g., only Lucide)         |
| **Imagery**          | Photo treatment, illustration style                       | Define it or it drifts                          |
| **Density**          | Compact / comfortable / spacious                          | Pick one per product area                       |

**Hierarchy is the master skill:** Size, weight, color, spacing, and position tell the eye what matters. If everything is bold, nothing is.

**Gestalt Principles** — Why layouts read the way they do:

- **Proximity** — Near = related
- **Similarity** — Same look = same type
- **Closure** — Mind fills in gaps
- **Continuity** — Eye follows implied lines
- **Common Region** — A border groups things
- **Figure/Ground** — Distinguish object from background

**Tailwind Configuration Example:**

```js
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
      },
      spacing: {
        1: '0.25rem',
        2: '0.5rem',
        4: '1rem',
        6: '1.5rem',
        8: '2rem',
        12: '3rem',
        16: '4rem',
      },
      borderRadius: {
        sm: '0.375rem',
        DEFAULT: '0.5rem',
        md: '0.5rem',
        lg: '0.75rem',
        xl: '1rem',
      },
    },
  },
};
```

---

## 10. Interaction Design & States

### Every Interactive Element Has States

```
default → hover → focus → focus-visible → active/pressed → disabled → loading → error → selected → read-only
```

**Most teams only design `default`.** Design all states or you'll ship broken ones.

**Example — Button States:**

```tsx
<Button
  className={cn(
    // default
    'bg-blue-600 text-white px-4 py-2 rounded-md font-medium',
    // hover
    'hover:bg-blue-700',
    // focus-visible (keyboard navigation)
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
    // active (pressed)
    'active:bg-blue-800',
    // disabled
    'disabled:opacity-50 disabled:cursor-not-allowed'
  )}
  disabled={loading}
>
  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit'}
</Button>
```

### Every Screen Has Five States

| State       | What It Shows                                |
| ----------- | -------------------------------------------- |
| **Empty**   | Nothing yet — explain what goes here + a CTA |
| **Loading** | Skeleton (preferred) or spinner              |
| **Partial** | Some data, some still loading                |
| **Ideal**   | Full, healthy data                           |
| **Error**   | What broke, why, and what to do next         |

Plus: **Too Much** (pagination, truncation, overflow) and **Offline**.

**Example — Screen States:**

```tsx
export function DataTable({ data, loading, error }: Props) {
  // Error State
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Failed to load data</AlertTitle>
        <AlertDescription>
          {error.message}. <button onClick={retry}>Try again</button>
        </AlertDescription>
      </Alert>
    );
  }

  // Loading State
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  // Empty State
  if (data.length === 0) {
    return (
      <div className="text-center py-12">
        <Inbox className="h-12 w-12 mx-auto text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold mb-2">No data yet</h3>
        <p className="text-gray-600 mb-4">Get started by uploading your first document.</p>
        <Button>Upload Document</Button>
      </div>
    );
  }

  // Ideal State
  return <table>...</table>;
}
```

### Micro-Interactions

**Four parts:** Trigger → Rules → Feedback → Loops/Modes

**Example:** Click Save → validate → button becomes spinner then checkmark → toast appears, auto-dismisses after 5s.

### Motion

Motion is **functional**, not decoration. It shows where things came from.

**Rules:**

- 150–250ms for small elements
- 250–400ms for large/full-screen
- `ease-out` for entering, `ease-in` for exiting
- Animate `transform` and `opacity` only — anything else causes layout thrash
- Always respect `prefers-reduced-motion`

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

**Tailwind:**

```tsx
<div className="transform transition-all duration-300 ease-out hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100">
  Hover to scale (respects prefers-reduced-motion)
</div>
```

---

## 11. Forms — Where Most Web UX Lives

| Rule                                                  | Why                                                     |
| ----------------------------------------------------- | ------------------------------------------------------- |
| **Labels above fields, always visible**               | Placeholder-as-label disappears on focus and fails a11y |
| **One column**                                        | Two-column forms cause skipped fields                   |
| **Validate on blur, not on keystroke**                | Errors while typing feel hostile                        |
| **Error message next to the field, not just at top**  | Plus a summary at top for screen readers                |
| **Say what to do, not what's wrong**                  | "Enter a date as MM/DD/YYYY" not "Invalid input"        |
| **Right `inputmode` and `autocomplete`**              | Mobile keyboards + browser autofill                     |
| **Never disable the submit button**                   | Users can't tell why. Let them submit and show errors   |
| **Show requirements up front**                        | Password rules before typing, not after failing         |
| **Group related fields in `<fieldset>` + `<legend>`** | Structure and a11y                                      |
| **Preserve input on error**                           | Losing typed data is the worst UX sin                   |

**Example:**

```tsx
<form>
  <div className="space-y-6">
    {/* Proper label + input */}
    <div>
      <label htmlFor="email" className="block text-sm font-medium mb-2">
        Email Address
      </label>
      <input
        id="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        aria-describedby="email-hint email-error"
        aria-invalid={!!errors.email}
        className={cn('w-full px-3 py-2 border rounded-md', errors.email && 'border-red-500')}
      />
      <p id="email-hint" className="text-sm text-gray-600 mt-1">
        We'll never share your email.
      </p>
      {errors.email && (
        <p id="email-error" className="text-sm text-red-600 mt-1" role="alert">
          {errors.email}
        </p>
      )}
    </div>

    {/* Fieldset for grouped inputs */}
    <fieldset>
      <legend className="text-lg font-semibold mb-4">Contact Information</legend>
      <div className="space-y-4">
        <div>
          <label htmlFor="phone">Phone</label>
          <input id="phone" type="tel" inputMode="tel" autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="address">Address</label>
          <input id="address" type="text" autoComplete="street-address" />
        </div>
      </div>
    </fieldset>

    {/* Never disable submit button */}
    <button type="submit" disabled={loading}>
      {loading ? 'Saving...' : 'Save'}
    </button>
  </div>
</form>
```

---

## 12. Content Design

| Principle                                            | Explanation                                                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| **Button labels are verbs**                          | "Download capability statement," not "Submit" or "Click here"                  |
| **Error messages: what happened + why + what to do** | "We couldn't reach the server. Check your connection and try again."           |
| **Sentence case beats Title Case**                   | More scannable. Pick one and enforce it                                        |
| **Front-load the meaningful word**                   | Links and headings are scanned by first two words                              |
| **Numerals over words**                              | "7" not "seven" — the eye catches digits                                       |
| **Voice and tone**                                   | Voice is constant, tone shifts by context. Error states get plainer and warmer |
| **Terminology glossary**                             | One word per concept, enforced across UI and docs                              |

**Example — Good vs. Bad Copy:**

```tsx
// ❌ Bad
<Button>Click Here</Button>
<p>An error occurred.</p>
<Link>Learn More →</Link>

// ✅ Good
<Button>Download Capability Statement</Button>
<Alert>
  <AlertTitle>Connection failed</AlertTitle>
  <AlertDescription>
    We couldn't reach the server. Check your network connection and try again.
  </AlertDescription>
</Alert>
<Link>View past performance examples →</Link>
```

---

## 13. Accessibility (Beyond Contrast)

**Target: WCAG 2.2 AA** (required for Section 508 compliance)

| Requirement                  | Practical Check                                               |
| ---------------------------- | ------------------------------------------------------------- |
| **Keyboard-only operation**  | Tab through the whole page. Can you reach and use everything? |
| **Visible focus**            | Never `outline: none` without a replacement                   |
| **Focus order**              | Matches visual order                                          |
| **Focus not obscured (2.2)** | Sticky headers must not cover the focused element             |
| **Target size (2.2)**        | 24×24 CSS px minimum; 44×44 recommended for touch             |
| **Semantic HTML first**      | `<button>` not `<div onClick>`                                |
| **Alt text**                 | Descriptive; `alt=""` for decorative                          |
| **Form labels**              | Every input has one, programmatically linked                  |
| **Live regions**             | `aria-live="polite"` for toasts and async results             |
| **Color not sole indicator** | Add icon or text to status colors                             |
| **Zoom to 200%**             | No content loss, no horizontal scroll                         |
| **Redundant entry (2.2)**    | Don't ask for the same info twice in a flow                   |
| **Consistent help (2.2)**    | Contact/help in the same place on every page                  |

**Test with a real screen reader:**

- **NVDA** (Windows, free)
- **VoiceOver** (Mac, built-in): ⌘+F5 to enable

Automated tools (axe, Lighthouse) catch maybe 30% of issues.

**Example — Accessible Button:**

```tsx
<button
  onClick={handleSubmit}
  disabled={loading}
  aria-busy={loading}
  aria-label={loading ? 'Saving data...' : 'Save data'}
  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50"
>
  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
</button>
```

---

## 14. Performance is UX

| Metric                              | Target  | What It Feels Like                |
| ----------------------------------- | ------- | --------------------------------- |
| **LCP** (Largest Contentful Paint)  | ≤ 2.5s  | "Did it load?"                    |
| **INP** (Interaction to Next Paint) | ≤ 200ms | "Did my click register?"          |
| **CLS** (Cumulative Layout Shift)   | ≤ 0.1   | "The button moved as I tapped it" |
| **TTFB** (Time to First Byte)       | ≤ 0.8s  | Server responsiveness             |

**Perceived Performance:**

- **Skeleton screens** beat spinners — they imply structure and shorten perceived wait
- **Optimistic UI** — show the result immediately, roll back on failure
- **Doherty threshold:** under 400ms response, users stay in flow. Above ~1s, attention breaks
- **Reserve space** for images and async content (`aspect-ratio`) to kill CLS
- Under 100ms feels **instant**; 100ms–1s needs a **spinner**; over 10s needs a **progress bar** and an **escape hatch**

**Example — Optimistic UI:**

```tsx
export function TodoList() {
  const [todos, setTodos] = useState([]);

  const addTodo = async (text: string) => {
    const optimisticTodo = { id: Date.now(), text, saved: false };

    // Show immediately
    setTodos([...todos, optimisticTodo]);

    try {
      const saved = await api.createTodo(text);
      setTodos((todos) => todos.map((t) => (t.id === optimisticTodo.id ? saved : t)));
    } catch (error) {
      // Roll back on failure
      setTodos((todos) => todos.filter((t) => t.id !== optimisticTodo.id));
      toast.error('Failed to save todo');
    }
  };

  return <div>...</div>;
}
```

---

## 15. Research & Testing Methods

| Method                         | When                       | Cost                         |
| ------------------------------ | -------------------------- | ---------------------------- |
| **Usability test (5 users)**   | Any time                   | Low — catches ~80% of issues |
| **Guerrilla testing**          | Early                      | Very low                     |
| **Card sorting**               | Building IA                | Low                          |
| **Tree testing**               | Validating IA              | Low                          |
| **Heuristic evaluation**       | Quick audit                | Free                         |
| **A/B test**                   | High-traffic, one variable | Medium                       |
| **Analytics + session replay** | Ongoing                    | Low                          |
| **Accessibility audit**        | Before launch              | Medium                       |
| **Diary study**                | Long-term behavior         | High                         |

**Jakob Nielsen's finding:** **Five users find about 85% of usability problems.**

Testing with five is dramatically better than testing with zero, which is what most teams do.

---

## 16. Heuristics Worth Memorizing

**Nielsen's 10:**

1. Visibility of system status
2. Match to real world
3. User control and freedom
4. Consistency
5. Error prevention
6. Recognition over recall
7. Flexibility
8. Minimalist design
9. Help users recover from errors
10. Help and documentation

**Laws:**

- **Fitts's Law** — Time to hit a target depends on distance and size. Big, close buttons. Screen corners are infinitely easy to hit.
- **Hick's Law** — More choices = slower decisions. Reduce options, use progressive disclosure.
- **Jakob's Law** — Users expect your site to work like other sites. This is why "innovative" navigation loses. **Especially true for government audiences.**
- **Miller's Law** — ~7 items in working memory. Chunk long lists.
- **Peak-end Rule** — People remember the peak moment and the ending. Polish your success states.
- **Aesthetic-usability Effect** — Attractive designs are perceived as more usable. Cuts both ways: polish buys forgiveness, ugly gets blamed for unrelated problems.

---

## 17. Tools

| Job                    | Proprietary      | Open Source                           |
| ---------------------- | ---------------- | ------------------------------------- |
| **Design & Prototype** | Figma            | Penpot (Mozilla-backed, MPL)          |
| **Component Workshop** | —                | Storybook (MIT)                       |
| **Diagrams / Flows**   | Miro, Whimsical  | Excalidraw, draw.io                   |
| **Accessibility**      | —                | axe DevTools, Lighthouse, Pa11y, NVDA |
| **Analytics**          | Amplitude        | PostHog, Plausible, Matomo            |
| **Session Replay**     | Hotjar           | OpenReplay, PostHog                   |
| **Visual Regression**  | Percy, Chromatic | BackstopJS, Playwright snapshots      |
| **Icons**              | —                | Lucide, Heroicons, Phosphor           |
| **Fonts**              | —                | Google Fonts, Fontsource              |
| **Contrast Checking**  | —                | Leonardo, WebAIM checker              |
| **Design Tokens**      | —                | Style Dictionary                      |

**Recommended Open-Source Stack:**

- **Penpot** (design)
- **Storybook** (component workshop + a11y checks)
- **axe** (accessibility testing)
- **PostHog** (analytics + session replay)
- **Lucide** (icons)

**Storybook Setup:**

```bash
npx storybook@latest init
npm i -D @storybook/addon-a11y
```

```tsx
// src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  argTypes: {
    variant: { control: 'select', options: ['default', 'outline', 'ghost'] },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Default: Story = {
  args: { children: 'Click me', variant: 'default' },
};

export const Outline: Story = {
  args: { children: 'Click me', variant: 'outline' },
};

export const Loading: Story = {
  args: { children: 'Saving...', loading: true },
};

export const Disabled: Story = {
  args: { children: 'Submit', disabled: true },
};
```

---

## 18. Applied to GovCon Sites

**The five that matter most for government contracting audiences:**

### 1. Jakob's Law — Conventional Layout Wins

Contracting officers have no patience for novel navigation. Use familiar patterns:

- Header with logo + nav at top
- Breadcrumbs for context
- Footer with sitemap
- Sidebar for secondary nav (if needed)

### 2. Content Design Over Visual Design

The **credentials block converts because of what it says**, not how it looks.

```tsx
<section className="bg-gray-50 border-y py-6">
  <div className="container max-w-6xl mx-auto px-4">
    <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
      <div>
        <dt className="font-semibold text-gray-700">UEI</dt>
        <dd className="text-gray-900 font-mono">ABC123DEF456</dd>
      </div>
      <div>
        <dt className="font-semibold text-gray-700">CAGE</dt>
        <dd className="text-gray-900 font-mono">1AB23</dd>
      </div>
      <div>
        <dt className="font-semibold text-gray-700">SAM.gov</dt>
        <dd className="text-green-600 font-medium">Active (exp. 03/2027)</dd>
      </div>
      <div>
        <dt className="font-semibold text-gray-700">Status</dt>
        <dd className="text-gray-900 font-medium">SDVOSB</dd>
      </div>
    </dl>
  </div>
</section>
```

### 3. Performance — Government Networks Are Slow

Budget your JavaScript. Government networks are locked down and slow.

**Optimization Checklist:**

- Next.js automatic code splitting
- Image optimization (`next/image`)
- Lazy-load non-critical components
- Minimize third-party scripts
- Use system fonts or preload custom fonts

### 4. Accessibility as a Sales Asset

You're selling IT services — your **VPAT is a proof point, not a chore.**

**Publish an Accessibility Conformance Report (ACR):**

- Use VPAT 2.5 Rev INT template
- Host at `/accessibility`
- Include in capability statement

### 5. Five-User Test

Sit with:

- 1 Contracting Officer
- 1 Prime Capture Manager
- 3 others (SBLOs, program managers)

**Task:** "Find this company's UEI and NAICS."

**Goal:** Under 15 seconds.

If it takes longer, your credentials block isn't in the right place.

**This one test will teach you more than the rest of this document combined.**

---

## Summary

| Component        | Where It Lives                 |
| ---------------- | ------------------------------ |
| **Header**       | `<header>` landmark            |
| **Hero**         | First section after header     |
| **Feature Grid** | Body section                   |
| **Footer**       | `<footer>` landmark            |
| **Modal**        | Overlay (`Dialog`)             |
| **Toast**        | Corner notification (`Sonner`) |

**Golden Rules:**

1. Use **semantic HTML** first
2. Design all **states** (default, hover, focus, disabled, loading, error)
3. Design all **screen states** (empty, loading, partial, ideal, error)
4. **Keyboard navigation** must work
5. **Contrast** must pass WCAG AA (4.5:1 text, 3:1 UI)
6. **Test with 5 users** — catches 85% of issues
7. **Follow conventions** — especially for government sites

---

**Last Updated:** 2026-08-03  
**Applies To:** VeteransConnect / Osaka Oaks LLC Platform  
**Audience:** Developers, Designers, Product Managers
