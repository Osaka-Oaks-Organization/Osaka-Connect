# VeteransConnect

VeteransConnect is a Next.js 14 application combining a public government-contracting website with authenticated veteran and workforce portals. It provides VA-oriented dashboards, forms and facility lookup, benefit-case views, shipment tracking, learning content, staff/admin views, and optional AI assistance.

This is an integration-stage application. Some features use live APIs when credentials are configured and intentionally return demo or in-memory data otherwise. Read [Implementation boundaries](#implementation-boundaries) before treating it as production-ready.

## What it does

### Public site

- Company, capabilities, certifications, contract vehicles, past performance, careers, and contact pages
- Public USPS, FedEx, and UPS shipment lookup
- Public learning curriculum
- Privacy, terms, accessibility, and sitemap pages

### Citizen portal

Citizen routes use Login.gov or ID.me. VA-related pages require an IAL2 session.

- Dashboard and application profile
- Benefits and benefit-case/claim views
- Service-history and VA-service information
- VA forms search and facility lookup
- Learning-progress persistence
- VA Veteran Confirmation sandbox integration

### Workforce portal

Workforce authentication uses Okta. Roles normalize to `user`, `staff`, and `admin`.

- Staff dashboard and shipment view
- API-services overview
- Admin membership listing
- Role-based route protection

### Integration behavior

| Integration              | Purpose                                                  | Without configuration                                    |
| ------------------------ | -------------------------------------------------------- | -------------------------------------------------------- |
| Profile Service          | Canonical identity and `person_id` resolution            | Login and `/api/smoke` fail                              |
| PostgreSQL/Neon          | Membership, profile, progress, permissions, audit schema | Limited no-op/in-memory fallbacks                        |
| Login.gov / ID.me / Okta | Citizen/workforce OIDC                                   | Explicit local dev auth can be used                      |
| VA API                   | Confirmation, forms, facilities                          | Forms/facilities use demo data; confirmation returns 503 |
| USPS/FedEx/UPS           | Shipment tracking                                        | Generated demo timeline                                  |
| OpenRouter/Groq          | Server-side assistant                                    | Configuration error                                      |

## Architecture

```text
Browser
  |
  v
Next.js app (port 3003)
  |-- public pages and tracking BFF
  |-- signed HTTP-only `vc_session` cookie
  |-- middleware authentication, IAL2, and RBAC checks
  |-- Profile Service (canonical person_id; separate service)
  |-- PostgreSQL via Prisma (optional app persistence)
  |-- Login.gov / ID.me / Okta OIDC
  `-- VA and carrier APIs (server-side credentials)
```

IdP tokens establish an application session; VA credentials are never application identity. Citizen VA routes reject IAL1 workforce sessions. See [ARCHITECTURE.md](ARCHITECTURE.md) and [`docs/adr`](docs/adr) for design context.

## Repository layout

```text
app/              Next.js pages and API route handlers
src/components/   Shared UI and portal components
src/domain/       Domain types and models
src/infra/        Database, identity, carrier, session, audit adapters
src/lib/          Authentication, RBAC, VA, LLM, shared helpers
src/ports/        Application-facing interfaces
prisma/           Prisma schema, migrations, and seed
scripts/          CI and identity helpers
tests/            Smoke and accessibility tests
docs/             Architecture, setup, and integration notes
```

## Prerequisites

- Node.js 20+
- npm (`package-lock.json` is included)
- A separate Profile Service, normally at `http://localhost:8787`
- PostgreSQL only when persistent app data is required
- Docker/Compose only for container workflows

Real authentication and integrations additionally require provider credentials.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run db:generate
npm run dev
```

Set at least these development values in `.env.local`:

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3003
SESSION_SECRET=replace-with-a-long-random-development-secret
PROFILE_SERVICE_URL=http://localhost:8787
ALLOW_DEV_AUTH=true
```

Start the separate Profile Service before signing in; its source is not in this repository. Open <http://localhost:3003> and verify:

```bash
curl --fail http://localhost:3003/api/health
```

When IdP credentials are absent and `ALLOW_DEV_AUTH=true`, auth entry routes can fall back to development authentication. Never enable this setting in a real deployed environment. Explicit development identities are:

```text
/api/auth/dev-login                                      citizen user, IAL2
/api/auth/dev-login?plane=workforce&role=staff          workforce staff, IAL1
/api/auth/dev-login?plane=workforce&role=admin          workforce admin, IAL1
```

Development auth still requires the Profile Service.

## Database

The app starts without `DATABASE_URL`. To enable persistent memberships, profiles, and learning progress:

```bash
# Set DATABASE_URL in .env.local first
npm run db:generate
npm run db:push
npm run db:seed
```

Use `npm run db:migrate` for managed development migrations. `npm run db:reset` destroys data and must only be used intentionally in development.

## Configuration

Use [`.env.example`](.env.example) as the source of truth. Important groups:

- Core: `NEXT_PUBLIC_APP_URL`, `SESSION_SECRET`, `SESSION_DURATION_SECONDS`
- Development only: `ALLOW_DEV_AUTH`
- Profile/database: `PROFILE_SERVICE_*`, `DATABASE_URL`
- Identity: `LOGIN_GOV_*`, `ID_ME_*`, `OKTA_*`
- VA: `VA_API_URL`, `VA_API_KEY_*`
- Carriers: `USPS_*`, `FEDEX_*`, `UPS_*`, `TRACK_CACHE_TTL_SEC`
- AI: `LLM_PROVIDER`, `LLM_MODEL`, provider API keys
- Public company metadata: `NEXT_PUBLIC_UEI`, `NEXT_PUBLIC_CAGE`, related fields

Do not commit env files, private keys, API keys, or session secrets. `NEXT_PUBLIC_*` values are browser-visible and must never contain secrets.

## Commands

| Command                       | Purpose                                         |
| ----------------------------- | ----------------------------------------------- |
| `npm run dev`                 | Development server on port 3003                 |
| `npm run build` / `npm start` | Build/start production app                      |
| `npm run lint`                | ESLint checks                                   |
| `npm run format:check`        | Prettier validation                             |
| `npm run type-check`          | TypeScript validation                           |
| `npm test`                    | Vitest unit tests                               |
| `npm run test:smoke`          | Vitest smoke suite                              |
| `npm run test:a11y`           | Playwright accessibility suite                  |
| `make ci-quick`               | Depth, type, and unit checks                    |
| `make ci`                     | Lint, format, type, tests, artifacts            |
| `make ci-live`                | Running-app and optional Profile Service checks |

## Docker

The standalone compose file builds this directory:

```bash
docker compose up --build -d
docker compose ps
curl --fail http://localhost:3003/api/health
```

Include local PostgreSQL with:

```bash
docker compose --profile db up --build -d
```

The container reads `.env.local` when present and expects `private.pem` when Login.gov key-file authentication is used.

`docker-compose.prod.yml` is a broader reference topology with PostgreSQL, Keycloak, Valkey, MinIO, Meilisearch, the app, and optional Nginx. Several services are not active dependencies of current code, and its app build context assumes a larger repository layout. Validate it before target-environment use.

## Route overview

| Surface                                                             | Access        | Notes                                      |
| ------------------------------------------------------------------- | ------------- | ------------------------------------------ |
| `/`, `/capabilities`, `/about`, etc.                                | Public        | GovCon site                                |
| `/track`, `/api/track`                                              | Public        | Live carriers or demo fallback             |
| `/learn`                                                            | Public read   | Saving progress requires login             |
| `/dashboard`, `/profile`                                            | Valid session | Citizen or workforce                       |
| `/claims`, `/benefits`, `/service-history`, `/forms`, `/facilities` | IAL2          | Citizen VA surfaces                        |
| `/staff`                                                            | Staff/admin   | Normally Okta                              |
| `/admin`                                                            | Admin         | Membership administration                  |
| `/api-services`                                                     | Staff/admin   | Integration catalog/status UI              |
| `/api/health`                                                       | Public        | Liveness, not full readiness               |
| `/api/smoke`                                                        | Public        | Mutating Profile Service integration probe |

## Implementation boundaries

- `/api/health` is liveness only. Its detailed database check does not execute a PostgreSQL query, and its Redis check does not ping Redis.
- `/api/smoke` resolves a synthetic Profile Service identity and can create data. Limit it to test environments unless this is acceptable.
- Benefit cases currently use an in-process repository and disappear on restart. The Prisma model is not wired to it.
- Forms/facilities return labeled demo data without their VA keys. Veteran Confirmation has no demo fallback.
- Tracking uses process-local cache and labeled demo timelines without carrier credentials.
- Learning progress uses process memory without `DATABASE_URL`; membership writes become no-ops.
- Prisma defines audit/session tables, but live login uses the signed-cookie implementation.
- Security, privacy, accessibility, dependency, and infrastructure review are required before real veteran data is processed.

## Security

- Never use real SSNs or production PII in local/demo testing.
- Do not log OIDC codes, tokens, cookies, keys, or credentials.
- Rotate any secret exposed in source, logs, tickets, or chat.
- Production requires a high-entropy `SESSION_SECRET` (code minimum: 16 characters).
- Keep `ALLOW_DEV_AUTH` disabled in production.
- Keep callback URLs exactly aligned with IdP registrations.

See [RUNBOOK.md](RUNBOOK.md) for deployment, monitoring, troubleshooting, rollback, recovery, and incident procedures.

## License

Private/proprietary unless the repository owner states otherwise. No `LICENSE` file is currently present in this directory.
