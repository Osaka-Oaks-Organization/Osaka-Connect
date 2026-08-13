# Osaka Oaks Design System

**Government Contracting Website Visual Standards**

---

## Design Principles

### 1. **Professional, Not Corporate**

- Clean, modern, confident
- Avoid: gradient overload, glassmorphism, decorative animations
- Embrace: sharp typography, ample whitespace, structured layout

### 2. **Accessible by Default**

- WCAG 2.2 AA minimum (targeting AAA where feasible)
- High contrast ratios: 7:1+ for body text, 4.5:1+ for large text
- Keyboard navigable, screen-reader friendly

### 3. **Speed Signals Trust**

- LCP < 2.5s, INP < 200ms
- No layout shift (CLS < 0.1)
- Images optimized, lazy loaded

### 4. **Government Contracting Context**

- Scannable credentials (UEI, CAGE, NAICS)
- Structured information architecture
- Downloadable PDFs, printable pages

---

## Typography

### Font Stack

```css
--font-sans: 'Inter Variable', ui-sans-serif, system-ui, sans-serif;
--font-mono: ui-monospace, 'JetBrains Mono', 'Fira Code', monospace;
```

**Install Inter:**

```bash
npm install @fontsource-variable/inter
```

```tsx
// app/layout.tsx
import '@fontsource-variable/inter';
```

### Type Scale (Fluid)

| Token  | Min  | Preferred        | Max  | Use                   |
| ------ | ---- | ---------------- | ---- | --------------------- |
| `xs`   | 12px | 0.7rem + 0.25vw  | 14px | Fine print, labels    |
| `sm`   | 14px | 0.8rem + 0.375vw | 16px | Body small, captions  |
| `base` | 16px | 0.95rem + 0.25vw | 18px | Body text             |
| `lg`   | 18px | 1rem + 0.625vw   | 24px | Lead paragraphs       |
| `xl`   | 24px | 1.25rem + 1.25vw | 36px | Section headings (h3) |
| `2xl`  | 32px | 1.5rem + 2.5vw   | 56px | Page titles (h2)      |
| `3xl`  | 40px | 2rem + 2.5vw     | 72px | Hero headlines (h1)   |

### Typographic Hierarchy

```tsx
<h1 className="text-3xl font-bold leading-tight tracking-tight">
  Secure IT Solutions Built for Mission-Critical Operations
</h1>

<h2 className="text-2xl font-semibold leading-snug tracking-tight">
  Core Capabilities
</h2>

<h3 className="text-xl font-semibold leading-normal">
  Cloud & Platform Engineering
</h3>

<p className="text-base leading-relaxed text-[color:var(--color-fg-muted)]">
  Osaka Oaks LLC delivers cloud, DevSecOps, identity, data, automation, and
  application-modernization services for government and commercial organizations.
</p>

<p className="text-lg leading-relaxed font-medium text-[color:var(--color-fg)]">
  Lead paragraph — slightly larger, medium weight
</p>
```

---

## Color System

### Semantic Colors

Colors defined as CSS custom properties for theme flexibility.

#### Light Theme

```css
[data-theme='light'] {
  /* Backgrounds */
  --color-bg: #ffffff; /* Pure white canvas */
  --color-bg-subtle: #f8fafc; /* Slight tint for sections */
  --color-bg-muted: #f1f5f9; /* Cards, inputs */

  /* Foregrounds */
  --color-fg: #0f172a; /* Primary text */
  --color-fg-muted: #475569; /* Secondary text */
  --color-fg-subtle: #64748b; /* Tertiary, labels */

  /* Borders */
  --color-border: #e2e8f0; /* Default dividers */
  --color-border-strong: #cbd5e1; /* Emphasized borders */

  /* Accent (trust blue) */
  --color-accent: #3b82f6;
  --color-accent-fg: #ffffff;
  --color-accent-hover: #2563eb;

  /* Semantic */
  --color-success: #10b981;
  --color-warning: #f59e0b;
  --color-danger: #ef4444;

  /* Government credentials bar */
  --color-gov-bg: #0b1624; /* Dark navy */
  --color-gov-label: #e2e8f0; /* 10.2:1 contrast */
  --color-gov-value: #fbbf24; /* Gold, 9.2:1 contrast */
  --color-gov-muted: #f1f5f9; /* 11.4:1 contrast */
}
```

#### Dark Theme

```css
[data-theme='dark'] {
  --color-bg: #0f172a;
  --color-bg-subtle: #1e293b;
  --color-bg-muted: #334155;

  --color-fg: #f8fafc;
  --color-fg-muted: #cbd5e1;
  --color-fg-subtle: #94a3b8;

  --color-border: #334155;
  --color-border-strong: #475569;

  --color-accent: #60a5fa;
  --color-accent-fg: #0f172a;
  --color-accent-hover: #3b82f6;

  --color-success: #34d399;
  --color-warning: #fbbf24;
  --color-danger: #f87171;

  --color-gov-bg: #0b1624; /* Same in both themes */
  --color-gov-label: #e2e8f0;
  --color-gov-value: #fbbf24;
  --color-gov-muted: #f1f5f9;
}
```

### Usage

```tsx
<div className="bg-[var(--color-bg-subtle)] text-[color:var(--color-fg)]">
  <p className="text-[color:var(--color-fg-muted)]">Secondary text</p>
  <button className="bg-[var(--color-accent)] text-[color:var(--color-accent-fg)]">
    Download Capability Statement
  </button>
</div>
```

---

## Spacing Scale

Based on 8px grid (0.5rem).

| Token | Value | Tailwind         | Use                      |
| ----- | ----- | ---------------- | ------------------------ |
| `xs`  | 8px   | `gap-2` `p-2`    | Tight inline spacing     |
| `sm`  | 16px  | `gap-4` `p-4`    | Card padding, small gaps |
| `md`  | 24px  | `gap-6` `p-6`    | Default card padding     |
| `lg`  | 48px  | `gap-12` `py-12` | Section spacing          |
| `xl`  | 80px  | `gap-20` `py-20` | Major section breaks     |
| `2xl` | 128px | `gap-32` `py-32` | Hero padding             |

### Section Spacing Pattern

```tsx
<section className="py-20 first:pt-32">
  <div className="mx-auto max-w-7xl px-4 md:px-8">
    <h2 className="mb-4">Section Title</h2>
    <p className="mb-12">Section intro</p>
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{/* Cards */}</div>
  </div>
</section>
```

---

## Layout Primitives

### Page Shell (Sticky Header + Footer)

```tsx
<div className="grid min-h-dvh grid-rows-[auto_1fr_auto]">
  <header className="sticky top-0 z-50" />
  <main />
  <footer />
</div>
```

### Content Well (Centered, Max Width)

```tsx
<div className="mx-auto w-full max-w-7xl px-4 md:px-8">{/* Content */}</div>
```

### Three-Zone Header (No Overflow)

```tsx
<div className="flex items-center gap-6">
  <div className="shrink-0">{/* Logo */}</div>
  <nav className="min-w-0 flex-1">{/* Nav */}</nav>
  <div className="ml-auto shrink-0">{/* Actions */}</div>
</div>
```

### Responsive Card Grid (No Breakpoints)

```tsx
<div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
  {items.map((item) => (
    <Card key={item.id} />
  ))}
</div>
```

### Docs Layout (Content + TOC)

```tsx
<div className="grid gap-10 lg:grid-cols-[1fr_16rem]">
  <article className="min-w-0 prose prose-slate dark:prose-invert">{/* Content */}</article>
  <aside className="hidden lg:block">
    <nav className="sticky top-24">{/* TOC */}</nav>
  </aside>
</div>
```

---

## Components

### Button Variants

```tsx
import { Button } from '@/components/Button';

<Button variant="primary" size="lg">
  Download Capability Statement
</Button>

<Button variant="outline" size="md">
  Veteran Login
</Button>

<Button variant="ghost" size="sm">
  Learn More
</Button>
```

**Variants:**

- `primary` — Main CTAs (accent color, high contrast)
- `secondary` — Alternative actions (muted background)
- `outline` — Tertiary actions (border only)
- `ghost` — Subtle actions (text + hover background)
- `danger` — Destructive actions (red)

**Sizes:**

- `sm` — 32px tall, compact
- `md` — 40px tall, default
- `lg` — 48px tall, hero CTAs

### Card Anatomy

```tsx
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/Card';

<Card variant="elevated" padding="lg">
  <CardHeader>
    <CardTitle>Cloud & Platform Engineering</CardTitle>
    <CardDescription>
      Kubernetes orchestration, infrastructure as code, cloud migration
    </CardDescription>
  </CardHeader>
  <CardContent>
    <p>Full description of the capability...</p>
  </CardContent>
  <CardFooter>
    <Button variant="outline" size="sm">
      Learn More
    </Button>
  </CardFooter>
</Card>;
```

**Card Variants:**

- `default` — Subtle background + border
- `bordered` — Emphasized border
- `elevated` — Subtle shadow
- `ghost` — Transparent (just content)

---

## Accessibility Checklist

- [ ] All interactive elements have `:focus-visible` styles
- [ ] Color is never the only indicator (use icons + text)
- [ ] Contrast ratios verified (WebAIM Contrast Checker)
- [ ] Headings follow correct hierarchy (no skipped levels)
- [ ] Forms have programmatically associated labels
- [ ] Images have descriptive `alt` text
- [ ] Skip-to-main link exists
- [ ] Keyboard navigation tested (Tab, Enter, Escape)
- [ ] Screen reader tested (VoiceOver or NVDA)
- [ ] Touch targets ≥ 24×24px (44×44px preferred)

---

## Visual Hierarchy Rules

### 1. **Homepage Hero**

```tsx
<section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 py-32">
  <div className="mx-auto max-w-5xl px-4 text-center">
    <h1 className="text-3xl font-bold leading-tight tracking-tight text-white">
      Secure IT Solutions Built for Mission-Critical Operations
    </h1>
    <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">
      Osaka Oaks LLC delivers cloud, DevSecOps, identity, data, automation, and
      application-modernization services for government and commercial organizations.
    </p>
    <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
      <Button variant="primary" size="lg">
        View Capabilities
      </Button>
      <Button variant="outline" size="lg">
        Request Capability Brief
      </Button>
    </div>
  </div>
</section>
```

### 2. **Section Pattern**

```tsx
<section className="py-20">
  <div className="mx-auto max-w-7xl px-4">
    {/* Section header */}
    <div className="mb-12 text-center">
      <h2 className="text-2xl font-semibold text-[color:var(--color-fg)]">Core Capabilities</h2>
      <p className="mx-auto mt-4 max-w-2xl text-[color:var(--color-fg-muted)]">
        We deliver IT solutions across six domains
      </p>
    </div>

    {/* Section content */}
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{/* Cards */}</div>
  </div>
</section>
```

### 3. **Credentials Strip (Persistent)**

```tsx
<div className="bg-[var(--color-gov-bg)] py-2">
  <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 text-xs font-mono">
    <span>
      <span className="text-[color:var(--color-gov-label)]">UEI:</span>{' '}
      <span className="text-[color:var(--color-gov-value)] font-bold">ABC123DEF456</span>
    </span>
    <span>
      <span className="text-[color:var(--color-gov-label)]">CAGE:</span>{' '}
      <span className="text-[color:var(--color-gov-value)] font-bold">9XYZ8</span>
    </span>
    <span>
      <span className="text-[color:var(--color-gov-label)]">SAM.gov:</span>{' '}
      <a
        href="https://sam.gov/entity/ABC123DEF456"
        className="text-[color:var(--color-gov-value)] font-bold underline hover:opacity-80"
      >
        Active (exp. 12/2025)
      </a>
    </span>
    <span>
      <span className="text-[color:var(--color-gov-label)]">NAICS:</span>{' '}
      <span className="text-[color:var(--color-gov-value)] font-bold">541512</span>
    </span>
    <div className="ml-auto">
      <Button variant="ghost" size="sm">
        📄 Capability Statement
      </Button>
    </div>
  </div>
</div>
```

---

## Performance Budget

| Metric       | Target   | Current    | Status             |
| ------------ | -------- | ---------- | ------------------ |
| LCP          | ≤ 2.5s   | ⚠️ Measure | Run Lighthouse     |
| INP          | ≤ 200ms  | ⚠️ Measure | Run Lighthouse     |
| CLS          | ≤ 0.1    | ⚠️ Measure | Run Lighthouse     |
| TTFB         | ≤ 0.8s   | ⚠️ Measure | Run Lighthouse     |
| Total bundle | ≤ 200 KB | ⚠️ Measure | Check build output |

**Optimization Checklist:**

- [ ] Images: WebP, lazy load, `sizes` attribute
- [ ] Fonts: Variable font, `font-display: swap`
- [ ] CSS: Critical inlined, rest deferred
- [ ] JS: Code-split by route
- [ ] Third-party scripts: Minimal, async loaded

---

## Tools

### Design

- **Figma** — Design mockups, component library
- **Penpot** — Open-source alternative

### Development

- **Storybook** — Component workshop, visual testing
- **Tailwind Intellisense** — VSCode autocomplete

### Accessibility

- **axe DevTools** — Browser extension
- **@axe-core/playwright** — Automated CI checks
- **WebAIM Contrast Checker** — Verify color ratios

### Performance

- **Lighthouse** — Core Web Vitals
- **WebPageTest** — Real-device testing
- **Polypane** — Multi-breakpoint preview

---

## Implementation Checklist

### Phase 1: Foundation

- [ ] Install Inter Variable font
- [ ] Add CSS custom properties (colors, spacing, type)
- [ ] Create `Button` component with all variants
- [ ] Create `Card` component family
- [ ] Update `globals.css` with design tokens

### Phase 2: Components

- [ ] Refactor homepage hero with new typography
- [ ] Apply spacing scale to all sections
- [ ] Replace inline styles with semantic color vars
- [ ] Ensure all buttons use `Button` component
- [ ] Wrap content blocks in `Card` components

### Phase 3: Verification

- [ ] Run axe audit (0 violations target)
- [ ] Run Lighthouse audit (90+ score target)
- [ ] Test keyboard navigation (all interactive elements)
- [ ] Test screen reader (VoiceOver / NVDA)
- [ ] Verify contrast ratios (WebAIM)

### Phase 4: Polish

- [ ] Add micro-interactions (hover, focus states)
- [ ] Optimize images (WebP, lazy load)
- [ ] Add loading states for async actions
- [ ] Create 404 and error pages
- [ ] Add print stylesheet

---

## Reference

- [Every Layout](https://every-layout.dev/) — Composable layout primitives
- [Tailwind CSS](https://tailwindcss.com/) — Utility-first CSS
- [Radix UI](https://www.radix-ui.com/) — Accessible component primitives (shadcn uses this)
- [WCAG 2.2](https://www.w3.org/WAI/WCAG22/quickref/) — Accessibility guidelines
- [USWDS](https://designsystem.digital.gov/) — U.S. Web Design System (reference for federal UX patterns)

---

**Last Updated:** 2026-08-03  
**Maintained By:** Osaka Oaks Platform Team
