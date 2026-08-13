# GovCon IT Webapp — Build Reference

Consolidated architecture decisions, terminology, and checklists for **Osaka Oaks LLC · VeteransConnect**.  
Last updated: August 2026

> **As built in this repository:** Next.js App Router (not Vite + React Router v8), citizen identity = Login.gov / ID.me, workforce = Okta, app DB = Neon + Prisma, AI = OpenRouter/Groq via `/api/llm`. Patterns below (registry, 4-click CI, Section tokens, Prompt API) are implemented with Next.js equivalents.

---

## 0. Stack at a glance

| Layer                | Reference choice            | **This repo**                                                          | Why here                            |
| -------------------- | --------------------------- | ---------------------------------------------------------------------- | ----------------------------------- |
| Frontend             | Vite + React + TS           | **Next.js 14 + React 18 + TS**                                         | Existing BFF, middleware, VA APIs   |
| Routing              | React Router v8 Data        | **App Router + [`src/routes/registry.ts`](../src/routes/registry.ts)** | Same registry / `path()` / depth CI |
| Styling              | Tailwind v4 + shadcn        | **Tailwind 3 + shadcn-style UI**                                       | Brand CSS + Radix/CVA               |
| Identity (citizen)   | Keycloak                    | **Login.gov / ID.me (IAL2)**                                           | ADR-0003 federal plane              |
| Identity (workforce) | Keycloak                    | **Okta OIDC**                                                          | Staff/admin groups → roles          |
| Authorization        | Keycloak → Casbin → OpenFGA | **Okta roles + [`rbac.ts`](../src/lib/rbac.ts) + CASL UX**             | Server is security boundary         |
| Database             | Postgres + pgvector         | **Neon Postgres + Prisma**                                             | Membership / cases; vectors later   |
| AI                   | OpenRouter + Groq           | **[`llm.ts`](../src/lib/llm.ts) + `/api/llm`**                         | No browser keys; no public chatbot  |
| Testing              | Vitest + Playwright + axe   | **Vitest + `check:depth` (+ Playwright a11y stub)**                    | See §10                             |

Related docs: [`HOSTED_INFERENCE.md`](./HOSTED_INFERENCE.md) · [`WEB_UI_GLOSSARY.md`](./WEB_UI_GLOSSARY.md) · [`WEB_UX_FRAMEWORK.md`](./WEB_UX_FRAMEWORK.md) · [`FULL_STACK_CLI.md`](./FULL_STACK_CLI.md) · [`PRE_LAUNCH_CHECKLIST.md`](./PRE_LAUNCH_CHECKLIST.md)

---

## 1. Identity & access

### Planes

| Plane                   | IdP               | Session             | Assurance                           |
| ----------------------- | ----------------- | ------------------- | ----------------------------------- |
| Citizen (veterans)      | Login.gov / ID.me | `person_id` + IAL2  | Required for VA Track B             |
| Workforce (staff/admin) | Okta              | `person_id` + roles | Groups → `user` / `staff` / `admin` |

Profile Service still owns canonical identity. Okta Account Console is _not_ a substitute for Login.gov IAL2.

### Authorization ladder (this repo)

1. **Okta groups / session roles** — route + feature RBAC (`middleware.ts`)
2. **Server `can()` / `requireRole()`** — API and pages
3. **CASL** — hide buttons only ([`ability.ts`](../src/lib/ability.ts))
4. **Casbin / OpenFGA** — only when resource graphs appear

> **Security rule:** CASL is UX. Server RBAC is security. Apply permission filters to search queries, not just routes.

Keycloak Docker snippets in the industry reference remain valid if you stand up a separate IdP lab — they are **not** the production path for VeteransConnect.

---

## 2. Routing architecture

### Version note (industry)

`react-router-dom` is gone; package is `react-router` (v8). This app does **not** migrate to RR v8 — we keep Next.js and port the **registry patterns**.

### Registry — single source of truth

Never hardcode URL strings in components. Use `path("cap.cloud")` from [`src/routes/registry.ts`](../src/routes/registry.ts).

Drives: primary nav, breadcrumbs, ⌘K palette, sitemap, [`scripts/check-depth.mjs`](../scripts/check-depth.mjs).

```bash
npm run check:depth   # also runs in make ci-quick / predev
```

### Patterns (Next.js equivalents)

| RR v8 pattern    | Here                                         |
| ---------------- | -------------------------------------------- |
| Pathless layout  | `AppShell` chrome around pages               |
| Guard as layout  | `middleware.ts` + role checks                |
| `lazy` per route | Next.js code splitting per `app/**/page.tsx` |
| `RequireRole`    | middleware `/staff`, `/admin`                |

---

## 3. Sections, hashtags, scroll-spy

- Tokens: [`src/lib/section-tokens.ts`](../src/lib/section-tokens.ts) (full class names only)
- Component: [`src/components/Section.tsx`](../src/components/Section.tsx) — `scroll-mt-24`, copyable `#`
- Hash after paint: [`src/lib/useHashScroll.ts`](../src/lib/useHashScroll.ts)
- On-this-page: [`src/components/OnThisPage.tsx`](../src/components/OnThisPage.tsx) — `rootMargin: "-96px 0px -70% 0px"`

---

## 4. Four clicks or less

| Mechanism          | Implementation            |
| ------------------ | ------------------------- |
| Mega / primary nav | Registry `inNav`          |
| Breadcrumbs        | `Breadcrumbs`             |
| ⌘K                 | `CommandPalette`          |
| Footer sitemap     | `/sitemap` + footer links |
| CI                 | `check-depth` ≤ 4         |

---

## 5. GovCon site content spec

### Skip splash

Home is the landing page. Audience routing = hero CTAs only.

### Audience (30 seconds)

| Reader          | Needs                                            |
| --------------- | ------------------------------------------------ |
| CO / Specialist | UEI, CAGE, SAM, NAICS, set-aside, vehicle        |
| Prime capture   | Sub capability, differentiator, past performance |
| SBLO            | Socioeconomic certs, size standard               |
| Candidate       | Clearance, remote, benefits                      |
| Veteran         | Login.gov / product dashboard                    |

### Landing order

1. Hero — what / for whom + CTAs (Capability Statement, Contact, Teaming, Veteran login)
2. **Credentials strip** ([`GovCredentialsStrip`](../src/components/GovCredentialsStrip.tsx)) — env-driven; **no invented UEI/CAGE/8(a)**
3. Capabilities tiles
4. Contract vehicles (honest “open market / teaming” until awarded)
5. Past performance (personnel disclaimer)
6. Compliance
7. Named POCs

### Credentials rules

- Selectable text, never an image
- Link SAM to real entity when active
- Size standard under primary NAICS when known
- Only `held: true` certs in [`company.ts`](../src/lib/company.ts)

> Misrepresenting socioeconomic status can become FCA evidence. Counsel-review before external distribution.

### CMMC language (Aug 2026 — verify before publishing)

- Phase 1 self-assessments still matter; Phase 2 third-party timeline was disrupted mid-2026
- Advertise verified self-assessment / SPRS when real — **do not** invent scores or suspended-phase cert dates

### Capability statement

Ungated HTML at `/capability-statement`; PDF when 508-tagged. Four quadrants: company data · competencies · past performance · differentiators.

### Site map (2 clicks)

See live registry. Key public routes: `/`, `/capabilities/*`, `/government-contracting`,
`/contract-vehicles`, `/past-performance`, `/small-business`, `/capability-statement`,
`/certifications`, `/about`, `/careers`, `/contact`, `/insights`, `/accessibility`, `/sitemap`.

`/small-business` and `/government-contracting` are the underrated CO/prime pages
(Melvin Jarrel Spiller + Shaun Coombs partnership).

### Leave off

AI chatbot as primary contact · stock handshake photos · gated cap statement · empty marketing adjectives · agency seals · heavy autoplay animation.

---

## 6. AI layer (hosted, zero local downloads)

Full detail: [`HOSTED_INFERENCE.md`](./HOSTED_INFERENCE.md).

| Rule                                | Implementation                                             |
| ----------------------------------- | ---------------------------------------------------------- |
| OpenRouter gateway / Groq fast path | `LLM_PROVIDER` + keys server-only                          |
| Zod second gate                     | `extractWithSchema` / `AutofillSnippetSchema`              |
| Prompt API only if `available`      | `complete-client.ts`                                       |
| No public chatbot                   | Contact = named human                                      |
| Cache by hash                       | `sha256Hex` + Neon (wire table when ready)                 |
| Injection                           | Schema constrain · human confirms · delimit untrusted text |

**Commercial model families:** prefer Apache 2.0 / MIT (e.g. Qwen). Retrieval quality beats model size.

---

## 7–8. UI terminology & UX discipline

See [`WEB_UI_GLOSSARY.md`](./WEB_UI_GLOSSARY.md) and [`WEB_UX_FRAMEWORK.md`](./WEB_UX_FRAMEWORK.md).

Landmarks in chrome: skip link · credentials eyebrow · header · nav · main · fat footer · legal bar.

GovCon five: Jakob’s Law · content over chrome · performance · 508 as sales asset · 15-second UEI/NAICS test.

---

## 9. Lifecycle tooling

| Stage         | This repo                                   |
| ------------- | ------------------------------------------- |
| CI            | GitLab CI + `make ci` / `ci-quick`          |
| Lint / format | ESLint + Prettier                           |
| Unit          | Vitest (+ JUnit)                            |
| Depth         | `npm run check:depth`                       |
| E2E / a11y    | Playwright + axe stub (`npm run test:a11y`) |
| Deploy        | Vercel / Docker                             |
| DB            | Prisma + Neon                               |
| Secrets       | Env / Vercel env (not in git)               |

---

## 10. Pre-launch checklist

Canonical copy: [`PRE_LAUNCH_CHECKLIST.md`](./PRE_LAUNCH_CHECKLIST.md).

**Validation task:** five users — “Find this company’s UEI and NAICS.” If &gt;15 seconds, move the credentials strip.
