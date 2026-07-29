# Profile Service

Standalone canonical identity API (ADR-0004). **Outside every app.**

```
Profile Service (own DB, API)
        │
   person_id + links + shared attrs + assurance
        │
 ┌──────┼──────────┬──────────┐
LedgerLens  VetConnect  NihonQuest  BizApp
```

## Quick start

```bash
# from platform/
pnpm install
pnpm --filter @platform/profile-service test
pnpm --filter @platform/profile-service dev
# → http://127.0.0.1:8787/health
```

Without `DATABASE_URL`, the service uses an **in-memory** store (fine for local linking tests).  
For real persistence: apply `schema/001_init.sql` on Neon/Supabase/Postgres, then set `DATABASE_URL`.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness |
| POST | `/v1/resolve` | IdP `(idp, sub)` → `person_id` + profile |
| GET | `/v1/profile/:personId` | Read shared profile |
| PATCH | `/v1/profile/:personId` | Update shared attributes |
| POST | `/v1/links` | Explicit account link (`attach_to_person_id`) |

Auth: optional `Authorization: Bearer $PROFILE_SERVICE_TOKEN`.

## Attributes

See `schema/attributes.md` — login attributes on `identity_link`, shared profile on `profile`, domain data in each app.

## Apps

- VeteransConnect / LedgerLens call `@platform/profile-client` from BFF after federal login (`@platform/auth-federal`).
- Each app stores only `person_id` + domain tables.

## Env

See `.env.example`.
