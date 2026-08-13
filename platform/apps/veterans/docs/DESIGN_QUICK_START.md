# Design System Quick Start

**Get your site looking professional in 30 minutes**

---

## What Changed

You now have:

1. **Professional typography scale** — Fluid, responsive headings
2. **Semantic color system** — Theme-aware design tokens
3. **Reusable components** — `Button` and `Card` families
4. **8px spacing grid** — Consistent rhythm

---

## Immediate Wins (Copy-Paste Ready)

### 1. Update Homepage Hero (app/page.tsx)

**Replace this:**

```tsx
<section className="hero">
  <h1>Welcome to Osaka Oaks</h1>
  <p>We build stuff</p>
  <button>Learn More</button>
</section>
```

**With this:**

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

### 2. Create Professional Capability Cards

**Old way:**

```tsx
<div className="card">
  <h3>Cloud Engineering</h3>
  <p>We do cloud stuff</p>
</div>
```

**New way:**

```tsx
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/Card';
import { Button } from '@/components/Button';

<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
  <Card variant="elevated" padding="lg">
    <CardHeader>
      <CardTitle>Cloud & Platform Engineering</CardTitle>
      <CardDescription>
        Kubernetes, IaC, GovCloud migration, container orchestration
      </CardDescription>
    </CardHeader>
    <CardContent>
      <ul className="space-y-2 text-sm text-[color:var(--color-fg-muted)]">
        <li>• Kubernetes orchestration</li>
        <li>• Infrastructure as code (Terraform, Pulumi)</li>
        <li>• Cloud migration (AWS GovCloud, Azure Gov)</li>
        <li>• Container security and compliance</li>
      </ul>
    </CardContent>
    <CardFooter>
      <Button variant="outline" size="sm">
        Learn More
      </Button>
    </CardFooter>
  </Card>
</div>;
```

### 3. Fix Section Spacing

**Wrap every major section:**

```tsx
<section className="py-20">
  <div className="mx-auto max-w-7xl px-4">
    <div className="mb-12 text-center">
      <h2 className="text-2xl font-semibold">Core Capabilities</h2>
      <p className="mx-auto mt-4 max-w-2xl text-[color:var(--color-fg-muted)]">
        Supporting description text here
      </p>
    </div>

    {/* Section content */}
  </div>
</section>
```

### 4. Update All Buttons

**Find and replace:**

```tsx
// Old
<button className="btn btn-primary">Click Me</button>;

// New
import { Button } from '@/components/Button';
<Button variant="primary">Click Me</Button>;
```

**Button variants:**

```tsx
<Button variant="primary">Download Capability Statement</Button>
<Button variant="secondary">Contact Us</Button>
<Button variant="outline">Learn More</Button>
<Button variant="ghost">View Details</Button>
```

**Button sizes:**

```tsx
<Button size="sm">Small</Button>   {/* 32px tall */}
<Button size="md">Medium</Button>  {/* 40px tall - default */}
<Button size="lg">Large</Button>   {/* 48px tall */}
```

---

## Color Migration Guide

### Old System → New System

| Old Token           | New Token                | Usage                       |
| ------------------- | ------------------------ | --------------------------- |
| `var(--ink)`        | `var(--color-fg)`        | Primary text                |
| `var(--muted-text)` | `var(--color-fg-muted)`  | Secondary text              |
| `var(--fog)`        | `var(--color-fg-subtle)` | Tertiary text, labels       |
| `var(--paper)`      | `var(--color-bg)`        | Page background             |
| `var(--surface)`    | `var(--color-bg-subtle)` | Card backgrounds            |
| `var(--gold)`       | `var(--color-accent)`    | Primary accent              |
| `var(--danger)`     | `var(--color-danger)`    | Errors, destructive actions |
| `var(--ok)`         | `var(--color-success)`   | Success states              |

### Example Migration

**Before:**

```tsx
<div className="bg-[var(--surface)] text-[color:var(--ink)] border-[var(--fog)]">
  <p className="text-[color:var(--muted-text)]">Description</p>
  <button className="bg-[var(--gold)]">Click</button>
</div>
```

**After:**

```tsx
<div className="bg-[var(--color-bg-subtle)] text-[color:var(--color-fg)] border-[var(--color-border)]">
  <p className="text-[color:var(--color-fg-muted)]">Description</p>
  <Button variant="primary">Click</Button>
</div>
```

---

## Typography Quick Reference

### Headings

```tsx
<h1 className="text-3xl font-bold leading-tight">
  Hero Headline (40-72px)
</h1>

<h2 className="text-2xl font-semibold">
  Page Title (32-56px)
</h2>

<h3 className="text-xl font-semibold">
  Section Heading (24-36px)
</h3>
```

### Body Text

```tsx
<p className="text-base leading-relaxed text-[color:var(--color-fg-muted)]">
  Standard body text (16-18px)
</p>

<p className="text-lg font-medium">
  Lead paragraph — larger, more emphasis (18-24px)
</p>

<p className="text-sm text-[color:var(--color-fg-muted)]">
  Small text, fine print (14-16px)
</p>
```

---

## Layout Patterns

### Three-Zone Header (Already Fixed)

```tsx
<div className="flex items-center gap-6">
  <div className="shrink-0">{/* Logo */}</div>
  <nav className="min-w-0 flex-1">{/* Nav */}</nav>
  <div className="ml-auto shrink-0">{/* Actions */}</div>
</div>
```

### Responsive Card Grid (No Breakpoints Needed)

```tsx
<div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
  {items.map((item) => (
    <Card key={item.id} />
  ))}
</div>
```

### Content + Sidebar

```tsx
<div className="grid gap-10 lg:grid-cols-[1fr_16rem]">
  <main className="min-w-0">{/* Content */}</main>
  <aside className="hidden lg:block">
    <div className="sticky top-24">{/* Sidebar */}</div>
  </aside>
</div>
```

### Centered Content Well

```tsx
<div className="mx-auto w-full max-w-7xl px-4 md:px-8">
  {/* Content auto-centers and respects safe padding */}
</div>
```

---

## Testing Your Changes

### 1. Visual Check

```bash
npm run dev
# Open http://localhost:3003
# Test at widths: 320px, 768px, 1024px, 1920px
```

### 2. Accessibility Check

```bash
npm run test:a11y
# Or manually: run axe DevTools in browser
```

### 3. Contrast Check

- Use [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- Target: 7:1+ for body text, 4.5:1+ minimum

---

## Component Import Reference

```tsx
// Button
import { Button } from '@/components/Button';

// Cards
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/Card';

// Usage
<Card variant="elevated" padding="lg">
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>
    <p>Content here</p>
  </CardContent>
  <CardFooter>
    <Button>Action</Button>
  </CardFooter>
</Card>;
```

---

## Common Mistakes to Avoid

### ❌ Don't Do This

```tsx
// Mixing old and new color systems
<div className="bg-[var(--surface)] text-[color:var(--color-fg)]">

// Hardcoded colors
<div className="bg-blue-500 text-white">

// Arbitrary spacing
<div className="p-[23px] mb-[47px]">

// Missing semantic HTML
<div onClick={handleClick}>Click me</div>
```

### ✅ Do This Instead

```tsx
// Use one color system consistently
<div className="bg-[var(--color-bg-subtle)] text-[color:var(--color-fg)]">

// Use semantic colors
<div className="bg-[var(--color-accent)] text-[color:var(--color-accent-fg)]">

// Use spacing scale
<div className="p-6 mb-12"> {/* 24px, 48px */}

// Use semantic elements
<Button onClick={handleClick}>Click me</Button>
```

---

## Performance Checklist

After implementing design changes:

- [ ] Run `npm run build` — check bundle size
- [ ] Run Lighthouse — target 90+ performance score
- [ ] Test image lazy loading
- [ ] Verify no layout shift (CLS < 0.1)
- [ ] Check font loading (should see text immediately)

---

## Next Steps

1. **Week 1:** Update homepage hero and capability cards
2. **Week 2:** Migrate all buttons to `Button` component
3. **Week 3:** Wrap all content sections in spacing utilities
4. **Week 4:** Full accessibility audit

---

## Getting Help

- **Documentation:** `/docs/DESIGN_SYSTEM.md` (full guide)
- **Examples:** Open any page in Storybook (if installed)
- **Inspect:** Use browser DevTools to see computed values

---

**Last Updated:** 2026-08-03
