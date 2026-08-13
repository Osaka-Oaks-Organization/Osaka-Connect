# Web Layout Architecture & Composability Patterns

Reference for layout patterns, responsive strategies, zero-library primitives, and layout debugging.

---

## 1. The 5 Core Layout Patterns (Zero-Library CSS Primitives)

These five layout patterns cover all layout requirements across the website and application shell without requiring third-party layout frameworks.

### 1. Page Shell (Header / Main / Sticky Footer)

```tsx
<div className="grid min-h-dvh grid-rows-[auto_1fr_auto]">
  <Header />
  <main>{children}</main>
  <Footer />
</div>
```

### 2. Content Well (Centered, Constrained Width)

```tsx
<div className="mx-auto w-full max-w-7xl px-4 md:px-8">{children}</div>
```

### 3. Header Toolbar (Three-Zone Flex Cluster)

```tsx
<header className="sticky top-0 z-50 bg-slate-900 text-slate-100 border-b border-slate-800">
  <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4">
    {/* Zone 1: Brand Lockup (fixed, never shrinks) */}
    <a href="/" className="flex shrink-0 items-center gap-2">
      <span className="font-bold text-lg text-white">Osaka Oaks</span>
    </a>

    {/* Zone 2: Primary Nav (fluid, min-w-0 flex-1, scrolls or collapses) */}
    <nav className="hidden min-w-0 flex-1 xl:flex">
      <ul className="flex min-w-0 items-center gap-1 overflow-x-auto">
        {links.map((link) => (
          <li key={link.href} className="shrink-0">
            <a
              href={link.href}
              className="whitespace-nowrap rounded-md px-3 py-2 text-sm text-slate-300 hover:text-white"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>

    {/* Zone 3: Actions (fixed, never shrinks, pushed right) */}
    <div className="ml-auto flex shrink-0 items-center gap-2">
      <ThemeToggle />
      <a href="/capability-statement" className="btn btn-primary btn-sm">
        Capability Statement
      </a>
      <a href="/dashboard" className="btn btn-outline btn-sm">
        Veteran login
      </a>
      <button className="xl:hidden p-2 text-slate-300" aria-label="Open menu">
        ☰
      </button>
    </div>
  </div>
</header>
```

> **Critical Fix Note**: `min-w-0` on Zone 2 is essential. Flex children default to `min-width: auto`, which prevents shrinking below raw content size and causes nav links to bleed over the brand logo.

### 4. Intrinsic Card Grid (No Magic Breakpoints)

```tsx
<div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
  {cards.map((card) => (
    <div key={card.id} className="card p-6 border rounded-lg bg-surface">
      {card.content}
    </div>
  ))}
</div>
```

### 5. Documentation Layout (Content Well + Sticky TOC)

```tsx
<div className="grid gap-10 lg:grid-cols-[1fr_16rem]">
  <main className="min-w-0">{articleContent}</main>
  <aside className="hidden lg:block">
    <div className="sticky top-24">
      <TableOfContents />
    </div>
  </aside>
</div>
```

---

## 2. Interactive Runtime Behavior Libraries

Standard layout uses pure CSS Grid and Flexbox with Tailwind CSS v4. Specialized libraries are reserved exclusively for interactive runtime behaviors:

| Requirement                    | Preferred Library         | License | Usage                                   |
| ------------------------------ | ------------------------- | ------- | --------------------------------------- |
| Split Panes                    | `react-resizable-panels`  | MIT     | Side-by-side editors or preview drawers |
| Virtualized Lists (200+ items) | `@tanstack/react-virtual` | MIT     | Large contract or benefit claim feeds   |
| Data Tables                    | `@tanstack/react-table`   | MIT     | Headless tabular data rendering         |
| Drag & Drop                    | `@dnd-kit/core`           | MIT     | Accessible kanban or pipeline sorting   |
| Carousel                       | `embla-carousel-react`    | MIT     | Feature showcases                       |

---

## 3. Federal USWDS Compliance Reference

The **U.S. Web Design System (USWDS 3.0)** provided by GSA TTS is the federal standard for agency websites.

- **Contractor Marketing Portal vs Agency Sites**: For `OsakaOaks.com` (GovCon marketing & partner portal), custom Tailwind CSS + shadcn/ui provides maximum agility while demonstrating Section 508 compliance.
- **USWDS Capabilities**: Technical fluency with `@trussworks/react-uswds` is highlighted on `/capabilities` as an engineering core competency for agency deliverables.

---

## 4. Layout Debugging & Verification

- **Outline Debugging**:
  ```css
  /* Add to CSS during layout troubleshooting */
  * {
    outline: 1px solid rgba(255, 0, 0, 0.25) !important;
  }
  ```
- **Automated Verification**:
  - `npm run type-check`: `tsc --noEmit`
  - `npm run test:ci`: Vitest test suite
  - `npx tsx scripts/check-depth.mjs`: Automated 4-click depth traversal
  - `npx playwright test tests/a11y.spec.ts`: Automated WCAG 2.1 AA / Section 508 accessibility audit
