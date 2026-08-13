# VeteransConnect full stack (ADR-0003 / ADR-0004)

Citizen plane app: Login.gov / ID.me → Profile Service (`person_id`) → domain + VA Track B.

## Architecture

```
Login.gov / ID.me (IAL2/AAL2)
        │  OIDC Auth Code + PKCE
        ▼
VeteransConnect BFF (/api/auth/*)
        │  mapFederalClaims + assertMeetsFloor
        ▼
Profile Service  POST /v1/resolve  →  person_id
        │
        ▼
Session cookie (person_id + assurance)
        │
   ┌────┴────┐
   ▼         ▼
Domain DB   VA sandbox (Track B)
(person_id) Confirmation / Claims / History
```

## Prerequisites

1. Profile Service running (`platform/services/profile` → `:8787`)
2. Copy env: `cp .env.example .env.local`
3. From monorepo root: `pnpm install --filter @platform/veterans...`

## Env (Track A vs Track B)

| Concern             | Vars                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------ |
| Profile             | `PROFILE_SERVICE_URL`, `PROFILE_SERVICE_TOKEN`                                       |
| Login.gov           | `LOGIN_GOV_CLIENT_ID`, `LOGIN_GOV_PRIVATE_KEY` (or secret), `LOGIN_GOV_REDIRECT_URI` |
| ID.me               | `ID_ME_CLIENT_ID`, `ID_ME_CLIENT_SECRET`, `ID_ME_REDIRECT_URI`                       |
| Session             | `SESSION_SECRET` (≥16 chars)                                                         |
| VA Confirmation     | `VA_API_KEY_VETERAN_CONFIRMATION`                                                    |
| VA Claims / History | OAuth client IDs (user consent — separate from app session)                          |

Redirect URI for both IdPs must be:

`http://localhost:3003/api/auth/callback`

## Run

```bash
# 1. Profile Service (memory store)
cd ../../services/profile && pnpm install && pnpm start   # :8787

# 2. VeteransConnect
cd ../apps/veterans
cp -n .env.example .env.local
ALLOW_DEV_AUTH=true pnpm dev                             # :3003

# Or one command (Docker):
pnpm docker:stack
```

## Verify

| Check                           | URL                        |
| ------------------------------- | -------------------------- |
| Health                          | `GET /api/health`          |
| Profile smoke (no login)        | `GET /api/smoke`           |
| Dev login (IAL2 session)        | `GET /api/auth/dev-login`  |
| Start Login.gov                 | `GET /api/auth/login-gov`  |
| Session                         | `GET /api/auth/me`         |
| VA confirmation (needs session) | `GET /api/va/confirmation` |

## Workforce (Okta + Neon + Vercel)

Staff/admin use Okta OIDC (`/api/auth/okta`), roles `user|staff|admin`, optional Neon
`AppMembership` via Prisma. Locked stack + profile layers: [PLATFORM_STACK.md](./PLATFORM_STACK.md).
CLI walkthrough: [FULL_STACK_CLI.md](./FULL_STACK_CLI.md).

## ADR mapping

| ADR rule                             | Implementation                                 |
| ------------------------------------ | ---------------------------------------------- |
| User key `(issuer, sub)` via Profile | `/v1/resolve` → session `person_id`            |
| IAL2 / AAL2 floor                    | `app.yaml` + `assertMeetsFloor` + middleware   |
| OIDC + PKCE only                     | `src/infra/oidc.ts` + auth routes              |
| No silent email merge                | Profile linking rules                          |
| VA ≠ identity                        | Track B routes require federal session first   |
| Okta = workforce only                | `plane: workforce` + RBAC; not citizen IAL2    |
| App domain keyed by `person_id`      | `schema/001_benefit_case.sql` + in-memory repo |

## Still open (launch blockers from ADR)

1. Login.gov vs ID.me for v1 (one or both)
2. Authentik audit emission on resolve/login
3. Explicit account-linking UI (`POST /v1/links`)
4. VA Benefits Claims / Service History ACG + PKCE token store
5. Postgres + RLS when leaving in-memory cases
