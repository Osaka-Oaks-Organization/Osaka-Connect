# Identity broker — CLI, API & sandbox setup

Companion to [IDENTITY_IMPLEMENTATION.md](./IDENTITY_IMPLEMENTATION.md) (pluggable provider interface) and ADR-0004 (Profile `person_id`).

| Guide                                                            | Use when                                             |
| ---------------------------------------------------------------- | ---------------------------------------------------- |
| **This file**                                                    | Architecture, gates, env, code map, push tip         |
| [IDENTITY_BROKER_QUICKSTART.md](./IDENTITY_BROKER_QUICKSTART.md) | 30-minute hands-on CLI / API sandbox walkthrough     |
| [LOGIN_GOV_INTEGRATION_2026.md](./LOGIN_GOV_INTEGRATION_2026.md) | Login.gov OIDC / ACR / partner-portal deep dive      |
| [PLATFORM_STACK_LOCK.md](./PLATFORM_STACK_LOCK.md)               | Locked citizen vs workforce IdPs for VeteransConnect |

**Rule:** each app holds **one** OIDC client. Prefer Okta as the hub; federate Login.gov / ID.me / PIV behind it. Do **not** wire three IdPs into every product.

```
LedgerLens ──┐
VeteransConnect ─┤── OIDC ──> Okta (login.osakaoaks.org)   ← workforce + future hub
PHP BFF ─────┘                    │
                                  ├── ID.me (sandbox → prod agreement)
                                  ├── Login.gov (agency IAA — hard gate)
                                  ├── PIV/CAC / LINE / Google
                                  └── out-of-band → Authentik (audit SoR)
```

**VeteransConnect exception:** citizen IAL2 may stay **direct** Login.gov / ID.me (existing BFF + PKCE) when an ATO reviewer requires no intermediary. Workforce stays Okta. Always normalize claims **before** Profile `/v1/resolve`.

| Pattern           | When                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| Broker (Okta hub) | LedgerLens, PHP BFF, most new apps                                                               |
| Direct IdP        | VeteransConnect citizen plane if sponsor mandates it                                             |
| Authentik         | **Out-of-band** System Log / event-hook ingest — not inline redirects (avoids SPOF + double hop) |

### Why broker (not multiplex)

|                          | Broker (Okta hub)      | Direct per-app          |
| ------------------------ | ---------------------- | ----------------------- |
| Secrets to rotate        | 1 per IdP, centrally   | N apps × M IdPs         |
| Add a 4th IdP            | One Okta config change | Touch every app         |
| Step-up / session policy | One place              | Duplicated              |
| Audit → Authentik        | One event stream       | Stitched from N sources |

---

## Side-by-side gates

|                    | Okta Dev                            | Login.gov                                        | ID.me                                                 |
| ------------------ | ----------------------------------- | ------------------------------------------------ | ----------------------------------------------------- |
| Who                | Anyone                              | Agency with IAA                                  | Org + commercial agreement                            |
| Self-serve sandbox | Yes                                 | `.gov` / `.mil` email (contractors need sponsor) | Yes                                                   |
| Time to prod       | Hours                               | 6+ weeks after sponsor                           | Weeks (sales)                                         |
| Client auth        | `client_secret` / `private_key_jwt` | `private_key_jwt` or PKCE (no implicit+secret)   | `client_secret` (+ optional RS256 payload encryption) |
| Cost               | MAU                                 | Per authentication → agency                      | Negotiated per verification                           |
| Prod domain        | None                                | `.gov` / `.mil` / dedicated `.com` + ATO         | Standard                                              |

Login.gov is a **contract deliverable**, not a product checkbox. You get it on a task order for an agency that already holds an IAA (or after the IAA is signed and your integration is listed).

---

## This week (Osaka Oaks)

1. **Okta Integrator Free** — [developer.okta.com/signup](https://developer.okta.com/signup)
   - Create App Integration → OIDC → Web Application
   - Redirect: `http://localhost:3003/api/auth/okta/callback`
   - Groups: `vc-admin`, `vc-staff` in ID token
   - Discovery: `https://{yourOktaDomain}/oauth2/default/.well-known/openid-configuration`
   - Later: Security → Identity Providers → Add OIDC (ID.me / Login.gov) + routing rules (or Gen3 `config.idps`)
2. **ID.me sandbox** — [developers.id.me/register](https://developers.id.me/register)
   - Issuer: `https://api.idmelabs.com/oidc` · Prod: `https://api.id.me/oidc`
   - Redirect: `http://localhost:3003/api/auth/callback` (localhost OK in sandbox only)
   - Affinity scopes (`military`, etc.) are **agreement-provisioned** — not unlocked by asking in the authorize URL alone
   - Production checklist requires **BFF** token exchange (SPA-held tokens fail review)
3. **Login.gov** — Pathfinder / agency sponsor, not DIY. Keep BFF + `private_key_jwt` ready; upload cert when the IAA lists your integration. Sandbox IdP: `https://idp.int.identitysandbox.gov` · Partner Portal: [portal.int.identitysandbox.gov](https://portal.int.identitysandbox.gov/) · Prod: `https://secure.login.gov` — see [LOGIN_GOV_INTEGRATION_2026.md](./LOGIN_GOV_INTEGRATION_2026.md)

---

## CLI (this repo)

Prefer **npm** here (`package-lock.json`). `pnpm` works if you use it at the monorepo root.

```bash
npm run identity:status
npm run identity:discover-all          # live HTTP probe of sandbox discovery docs
npm run identity:discover -- login_gov
npm run identity:discover -- id_me
npm run identity:discover -- okta      # needs OKTA_DOMAIN / OKTA_ORG_URL / OKTA_ISSUER
npm run identity:simulate -- id_me
npm run identity:simulate -- login_gov
npm run identity:keypair               # openssl X.509 guidance for Login.gov JWT
npm run identity:logingov-yaml         # sandbox document-proofing mock YAML
npm run okta:login                     # official Okta CLI (optional)
```

Or: `npx tsx scripts/identity-cli.ts help` · Hands-on: [IDENTITY_BROKER_QUICKSTART.md](./IDENTITY_BROKER_QUICKSTART.md)

### Env (`.env.local`)

```bash
OKTA_DOMAIN=dev-XXXXXX.okta.com
OKTA_ORG_URL=https://dev-XXXXXX.okta.com
OKTA_CLIENT_ID=…
OKTA_CLIENT_SECRET=…
OKTA_ISSUER=https://dev-XXXXXX.okta.com/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback

ID_ME_CLIENT_ID=…
ID_ME_CLIENT_SECRET=…
ID_ME_REDIRECT_URI=http://localhost:3003/api/auth/callback

LOGIN_GOV_CLIENT_ID=…               # after sandbox access
LOGIN_GOV_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----…"
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/callback
```

Never put IdP secrets in `NEXT_PUBLIC_*`.

---

## HTTP API sandbox

Docker live (`:3003`) or `pnpm dev`:

```bash
# Discovery URL only
curl -s 'http://localhost:3003/api/identity/broker?action=discover&provider=id_me' | jq

# Live fetch of discovery document
curl -s 'http://localhost:3003/api/identity/broker?action=fetch&provider=login_gov' | jq '.httpStatus,.document.issuer'

# Normalize mock claims
curl -s -X POST http://localhost:3003/api/identity/broker \
  -H 'content-type: application/json' \
  -d '{"provider":"id_me","claims":{"sub":"x","email":"v@example.com","verified":true,"military":true,"groups":["veteran"]}}' | jq
```

| Piece                | Path                                                                             |
| -------------------- | -------------------------------------------------------------------------------- |
| Broker impl          | `src/infra/identity-broker.ts`                                                   |
| Port / types         | `src/ports/identity.ts`                                                          |
| HTTP API             | `app/api/identity/broker/route.ts`                                               |
| CLI                  | `scripts/identity-cli.ts`                                                        |
| Tests                | `src/infra/identity-broker.test.ts`                                              |
| Existing auth routes | `/api/auth/okta`, `/api/auth/login-gov`, `/api/auth/id-me`, `/api/auth/callback` |

---

## Sandbox checklists

### ID.me

1. Register app → Client ID / Secret
2. Redirect `http://localhost:3003/api/auth/callback`
3. Exchange code **on the BFF** (tokens never in SPA)
4. `normalizeClaims('id_me', …)` → Profile `/v1/resolve`

### Login.gov

1. Agency sponsor → sandbox portal access
2. `npm run identity:keypair` → upload `public.crt` (keep `private.pem` server-only)
3. Register Failure to Proof URL: `http://localhost:3003/auth/failure-to-proof`
4. Request `acr_values` = `urn:acr.login.gov:verified-facial-match-required` (code default)
5. Separate sandbox vs production configs (accounts are not shared)
6. Optional: `npm run identity:logingov-yaml` / `npm run identity:logingov-checklist`
7. Deep dive: [LOGIN_GOV_INTEGRATION_2026.md](./LOGIN_GOV_INTEGRATION_2026.md)

### Okta as broker (next)

1. Add external IdPs under Security → Identity Providers
2. Routing rules (e.g. `login_hint` domain) or Gen3 widget `config.idps`
3. Every Osaka Oaks app keeps a **single** Okta `client_id`

---

## Claim normalization target

```typescript
{
  sub, email, provider, // 'okta' | 'login_gov' | 'id_me' | 'authentik'
  ial, aal, verifiedAt?, affiliations[], rawClaims
}
```

Login.gov and ID.me disagree on claim names — never let raw ACR / `military` flags leak into domain tables. Profile Service owns `person_id` (ADR-0004).

---

## Git push tip (stale `main` ref)

If GitLab rejects with `incorrect old value provided` / `cannot lock ref 'refs/heads/main'`:

```bash
git fetch origin
git status                    # confirm ahead/behind
git pull --rebase origin main # if remote moved
git push origin main
```

Do **not** force-push `main`. The error means the client’s expected SHA is stale (another push landed first) — fetch/rebase, then push again.
