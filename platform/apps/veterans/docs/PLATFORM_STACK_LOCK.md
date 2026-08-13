# VeteransConnect — locked platform stack

Free / self-hostable where it matters. Do not collapse these five layers:

1. Identity — who you are (IdP + Profile Service)
2. Authorization — what you can do (Postgres roles/permissions + `rbac.ts`)
3. Profile — preferences (Postgres `user_profile`)
4. Business — cases, VA Track B, GovCon content
5. Audit — `audit_log`

## Identity (LOCKED for this app)

| Plane       | Provider                     | Notes                                                                                |
| ----------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| Citizen     | Login.gov / ID.me            | Federal IAL2 — not Keycloak, not Auth.js alone                                       |
| Workforce   | Okta OIDC                    | Groups → user/staff/admin                                                            |
| Abstraction | `src/ports/identity.ts`      | Pluggable OIDC; swap workforce IdP later                                             |
| Broker kit  | CLI + `/api/identity/broker` | Discovery + claim normalize — [IDENTITY_BROKER_SETUP.md](./IDENTITY_BROKER_SETUP.md) |

Industry “Keycloak for everything” applies to greenfield SaaS
(e.g. LedgerLens lab). It is **not** the VeteransConnect citizen path
(ADR-0003, ADR-0004, GOVCON_BUILD_REFERENCE).

```bash
npm run identity:status
npm run identity:discover-all
```

## Authorization

Coarse roles from IdP groups → `AppRole`. Fine permissions in `permission` /
`role_permission` tables + `src/lib/rbac.ts`. Enforce on server
(middleware + API).

## Profile

Profile Service = shared identity attributes.
`user_profile` = app preferences (facility, notify, theme).
No SSN / CUI / medical.

## Frontend (shared design system)

Next.js App Router · React · TypeScript · Tailwind · shadcn/ui · Radix ·
RHF · Zod · TanStack Query · TanStack Table (org dense screens) ·
CASL (UX only).

## Data / infra

Neon PostgreSQL + Prisma · Vercel deploy · optional Docker for Profile
Service. Valkey/MinIO/Meilisearch/BullMQ = platform roadmap, not required
for VC MVP.

## Org vs customer UX

Same packages; different layouts (citizen guided shell vs staff/admin
dense panes).

## Platform layers constant

```ts
export const PLATFORM_LAYERS = [
  'identity',
  'authorization',
  'profile',
  'business',
  'audit',
] as const;
```
