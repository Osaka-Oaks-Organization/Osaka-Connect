# Web UI / UX glossary — mapped to Osaka Oaks · VeteransConnect

Use these names when searching docs, talking to designers, or filing a11y issues. Each term maps to what we actually ship.

## 1. Page landmarks (Section 508)

| Term        | Also called          | HTML / role                | In this app                                                        |
| ----------- | -------------------- | -------------------------- | ------------------------------------------------------------------ |
| Header      | Masthead, chrome     | `<header>` / banner        | [`AppShell`](../src/components/AppShell.tsx) nav                   |
| Navigation  | Primary / global nav | `<nav>`                    | Registry-driven links + ⌘K                                         |
| Main        | Content well         | `<main id="main-content">` | AppShell main                                                      |
| Sidebar     | Rail, TOC            | `<aside>`                  | Optional `OnThisPage` pattern (docs pages)                         |
| Footer      | Fat footer, colophon | `<footer>` / contentinfo   | AppShell `site-footer`                                             |
| Skip link   | Bypass block         | `<a href="#main-content">` | `skip-link` in AppShell                                            |
| Eyebrow bar | Utility / gov strip  | —                          | [`GovCredentialsStrip`](../src/components/GovCredentialsStrip.tsx) |

**Chrome** = persistent UI around content (credentials strip + header + footer). Content = each `app/**/page.tsx`.

## 2. Header anatomy

| Term            | Here                                                         |
| --------------- | ------------------------------------------------------------ |
| Lockup          | “Osaka Oaks · VeteransConnect” brand link                    |
| Utility / CTA   | Capability Statement, Contact, Veteran login                 |
| Primary nav     | `navItems()` from [`registry.ts`](../src/routes/registry.ts) |
| Off-canvas      | Prefer shadcn Sheet on small screens (future)                |
| Sticky header   | `.nav` sticky top                                            |
| Breadcrumb      | [`Breadcrumbs`](../src/components/Breadcrumbs.tsx)           |
| Command palette | ⌘K [`CommandPalette`](../src/components/CommandPalette.tsx)  |

## 3. Hero anatomy (home)

| Term                    | Here                                               |
| ----------------------- | -------------------------------------------------- |
| Hero / above fold       | `.hero` on [`app/page.tsx`](../app/page.tsx)       |
| Eyebrow / kicker        | SDVOSB line above `<h1>`                           |
| Headline                | Mission `<h1>`                                     |
| Subhead / dek           | Supporting paragraph                               |
| Primary / secondary CTA | Capabilities / Cap statement / Teaming / Login.gov |
| Trust / credentials     | Strip under chrome (not a fake logo cloud)         |

No splash interstitial. No autoplay video.

## 4. Layout & grid

| Term            | Tailwind / CSS we use                |
| --------------- | ------------------------------------ |
| Container       | `.page`, max width via padding `4vw` |
| Gutter          | `.grid` gap                          |
| Feature grid    | Capability / leadership cards        |
| Full-bleed hero | `.hero` edge-to-edge                 |
| Vertical rhythm | Section spacing + `scroll-mt-24`     |

## 5. Body sections

| Term              | Component / pattern                                      |
| ----------------- | -------------------------------------------------------- |
| Section / band    | [`Section`](../src/components/Section.tsx) + `#` anchors |
| Design tokens     | [`section-tokens.ts`](../src/lib/section-tokens.ts)      |
| Card / tile       | `.card` / shadcn `Card`                                  |
| Callout / warning | `Section kind="warning"`                                 |
| Stat / metrics    | Avoid on GovCon hero (CO checklist first)                |
| CTA band          | End-of-page Contact / Cap statement buttons              |
| On-this-page      | Scroll-spy pattern (optional on long capability pages)   |

## 6. Overlays & feedback

| Term            | shadcn / ours      | Use on GovCon?                     |
| --------------- | ------------------ | ---------------------------------- |
| Dialog / Sheet  | Radix / shadcn     | Mobile nav later                   |
| Command palette | CommandPalette     | Yes — 0-click jump                 |
| Toast           | (add Sonner later) | Product app, not marketing primary |
| Skeleton        | —                  | Product loading states             |
| Empty / error   | Explicit copy      | Design all five screen states      |

## 7. UX vs UI (don’t conflate)

| Term           | Meaning                                            |
| -------------- | -------------------------------------------------- |
| UX             | Does it solve the CO’s 30-second checklist?        |
| UI             | Visual tokens, components, states                  |
| IxD            | Feedback, motion, affordances                      |
| IA             | Route registry, labels, 4-click depth              |
| Content design | Verbs on buttons (“Download capability statement”) |
| Service design | Email / phone / PDF / SAM outside the browser      |

UI is roughly the last 30%. Jakob’s Law wins for federal buyers: conventional layout, scannable credentials.

## 8. Interaction states to design

Every control: default → hover → focus-visible → active → disabled → loading → error → selected.

Every screen: **empty · loading · partial · ideal · error** (+ too-much, offline).

Motion: 150–250ms small, ease-out enter / ease-in exit; `prefers-reduced-motion: reduce` in CSS.

## 9. Forms & content (Contact page)

- Labels always visible; validate on blur; never disable submit without explanation
- Button labels = outcomes (“Contact capture”, not “Submit”)
- Error = what happened + what to do
- Public forms: **no CUI / classified / unnecessary PII**

## 10. Accessibility & performance (sales assets)

- WCAG 2.2 AA target; VPAT on request ([`/accessibility`](../app/accessibility/page.tsx))
- Keyboard, focus not obscured by sticky chrome, 24×24 min targets
- LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 — government networks are slow
- Per-route code splitting already helps; budget JS on marketing pages

## 11. GovCon five that matter most

1. **Jakob’s Law** — conventional nav; registry mega-menu, not novel IA
2. **Content over chrome** — credentials strip converts because of text, not polish
3. **Performance** — no heavy animation / autoplay
4. **508 as proof** — VPAT ready for IT sellers
5. **Five-user test** — “Find UEI and NAICS” in &lt;15 seconds

## 12. Open-source tool loop

| Job           | Tool                                |
| ------------- | ----------------------------------- |
| Design        | Penpot                              |
| Components    | Storybook + `@storybook/addon-a11y` |
| A11y          | axe, Lighthouse, NVDA/VoiceOver     |
| Analytics     | Plausible / PostHog (minimal)       |
| Icons / fonts | Lucide, Fontsource / Google Fonts   |
| Tokens        | Style Dictionary (optional)         |

See also [`GOVCON_BUILD_REFERENCE.md`](./GOVCON_BUILD_REFERENCE.md) · [`PRE_LAUNCH_CHECKLIST.md`](./PRE_LAUNCH_CHECKLIST.md) · [`FULL_STACK.md`](./FULL_STACK.md).
