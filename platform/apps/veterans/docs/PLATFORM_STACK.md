# VeteransConnect locked platform stack

One shared Next.js app with two experiences (citizen + workforce), not two tech stacks.
This document locks the free/OSS-first choices for **this** product — adapting the
LedgerLens-style guidance without replacing federal identity.

## Five layers (do not collapse)

| Layer                   | Owns                              | Technology                                                                            |
| ----------------------- | --------------------------------- | ------------------------------------------------------------------------------------- |
| **Identity**            | Who is the user (auth, MFA, SSO)  | Citizen: Login.gov / ID.me · Workforce: Okta (OIDC; pluggable later)                  |
| **Authorization**       | What they can do                  | Session roles + Neon `app_membership` / `permission` · middleware RBAC · CASL UX-only |
| **Profile**             | App prefs (locale, theme, notify) | Neon `user_profile` via `/api/profile`                                                |
| **Shared identity SoR** | person_id, grants, links          | Profile Service `/v1/resolve`                                                         |
| **Audit**               | Who did what                      | Neon `audit_log`                                                                      |

Identity providers are behind OIDC claims → Nest-less BFF in Next.js API routes.
**Never** put citizen auth on Keycloak. Keycloak/Zitadel remain optional for other Osaka Oaks products or future workforce IdP swaps — abstract as OIDC, not Keycloak APIs.

## Locked stack (this repo)

| Layer                | Pick                                        | Notes                                             |
| -------------------- | ------------------------------------------- | ------------------------------------------------- |
| Frontend             | Next.js App Router + React + TypeScript     | Single codebase for GovCon + veteran app          |
| Styling              | Tailwind + CSS variables                    | Existing design tokens                            |
| Components           | shadcn-style + Radix                        | Shared across citizen + staff                     |
| Tables               | TanStack Table (+ Virtual later)            | Staff/admin dense grids; no AG Grid Enterprise    |
| Forms                | React Hook Form + Zod (where used)          | Profile prefs use Zod on PATCH                    |
| Client state         | Zustand (as needed) + TanStack Query        |                                                   |
| Identity (citizen)   | Login.gov / ID.me IAL2                      | Federal requirement                               |
| Identity (workforce) | Okta OIDC                                   | Groups → `user` / `staff` / `admin`               |
| Authorization        | Postgres RBAC tables + `src/lib/rbac.ts`    | Coarse roles in IdP; fine-grained in DB over time |
| Profile prefs        | Postgres `user_profile`                     | Not in IdP                                        |
| ORM                  | Prisma                                      | Neon PostgreSQL                                   |
| Cache / jobs         | Valkey/Redis + BullMQ when needed           | Not required for MVP profile                      |
| Storage              | S3-compatible (MinIO / R2) when docs land   |                                                   |
| AI                   | OpenRouter / Groq via `/api/llm`            | Keys never `NEXT_PUBLIC_*`                        |
| Observability        | Prefer OTel + Grafana path; Sentry optional |                                                   |

## Data ownership

```
IdP (Login.gov | ID.me | Okta)
        │  OIDC
        ▼
BFF /api/auth/*  →  Profile Service resolve  →  person_id
        │
        ├─ Session cookie (HMAC) — roles for gate
        ├─ app_membership upsert (Neon)
        ├─ user_profile prefs (Neon)
        └─ audit_log (Neon)
```

## APIs

| Endpoint                     | Purpose                                              |
| ---------------------------- | ---------------------------------------------------- |
| `GET /api/auth/me`           | Session + Profile Service + membership + app_profile |
| `PATCH /api/profile`         | Update Neon prefs only                               |
| `GET /api/admin/memberships` | Staff+ list of `app_membership`                      |

## UI surfaces

| Experience | Layout         | Examples                            |
| ---------- | -------------- | ----------------------------------- |
| Citizen    | Simple, guided | Dashboard, claims, `/profile` prefs |
| Workforce  | Dense tables   | `/staff`, `/admin` membership grids |

## Explicit non-goals

- Do not replace Login.gov/ID.me with Keycloak for veterans.
- Do not store profile PII dump in Okta/Keycloak attributes.
- Do not treat CASL / client `can()` as security boundary.
- Do not invent UEI/CAGE/certs in marketing until held.

## Apply schema

```bash
pnpm db:generate
# with DATABASE_URL:
pnpm db:push
```

See also: [FULL_STACK.md](./FULL_STACK.md), [ADR-0004](./adr/ADR-0004.md), [IDENTITY_IMPLEMENTATION.md](./IDENTITY_IMPLEMENTATION.md).
