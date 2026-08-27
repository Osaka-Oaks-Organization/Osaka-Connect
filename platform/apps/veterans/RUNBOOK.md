# VeteransConnect Operations Runbook

Last reviewed: 2026-08-18

This runbook covers the Next.js application in this repository. Replace `<app-url>` and the ownership placeholders with environment-specific values before operational use.

## Service summary

| Item                   | Value                          |
| ---------------------- | ------------------------------ |
| Runtime                | Next.js 14 / Node.js 20        |
| Default port           | 3003                           |
| Liveness               | `GET /api/health`              |
| Identity dependency    | Separate Profile Service       |
| Citizen IdPs           | Login.gov, ID.me               |
| Workforce IdP          | Okta                           |
| App database           | Optional PostgreSQL via Prisma |
| Deployment definitions | Standalone Compose and Vercel  |

The app serves public GovCon content and tracking, an IAL2 citizen portal, and role-protected workforce/admin views.

## Operational truths

- `/api/health` proves the web process answers HTTP; it does not prove dependency readiness.
- `/api/health?detailed=true` is not authoritative: its database check treats `DATABASE_URL` as HTTP and Redis is not actually pinged.
- `/api/smoke` resolves a new synthetic Profile Service identity. It has a write-like side effect and is not a production liveness probe.
- Login requires Profile Service even without PostgreSQL.
- Benefit cases are process-memory data and are lost on restart.
- Learning progress is process-memory data without PostgreSQL.
- Forms, facilities, and tracking label demo results when credentials are absent. Confirmation returns 503 without its VA key.
- `docker-compose.prod.yml` includes reference services not wired into current runtime and needs target-specific validation.

## Ownership

| Responsibility           | Primary | Backup | Contact |
| ------------------------ | ------- | ------ | ------- |
| Application on-call      | TBD     | TBD    | TBD     |
| Identity/Profile Service | TBD     | TBD    | TBD     |
| Database/platform        | TBD     | TBD    | TBD     |
| Security/privacy         | TBD     | TBD    | TBD     |
| Provider integrations    | TBD     | TBD    | TBD     |

Escalate suspected PII or credential exposure immediately. Never paste sensitive values into tickets or chat.

## Quick triage

```bash
export VC_APP_URL=https://<app-url>
curl --fail --silent --show-error "$VC_APP_URL/api/health"
curl --silent --show-error --include "$VC_APP_URL/"
```

Local Docker:

```bash
docker compose ps
docker compose logs --tail=200 veterans
```

| Observation                    | Likely cause/action                                      |
| ------------------------------ | -------------------------------------------------------- |
| Health fails                   | Check app/proxy/DNS/platform state and logs              |
| Health passes; login is 502    | Check Profile Service or IdP exchange                    |
| State mismatch/redirect loop   | Check canonical origin, callback, cookies, shared secret |
| IAL2 required                  | Use citizen IAL2 login; verify provider claims           |
| `source: demo`                 | Corresponding VA/carrier credential is absent            |
| Progress disappears            | Configure PostgreSQL and verify writes                   |
| Claims disappear after restart | Known in-memory implementation limitation                |

## Pre-deployment

1. Identify the commit, environment, rollback artifact, and migration impact.
2. Confirm no env file, private key, token, cookie, or credential is in the change set.
3. Run:

   ```bash
   npm install
   make ci
   npm run build
   ```

4. For UI changes also run `npm run test:a11y`.
5. Verify configuration:

   - Canonical HTTPS `NEXT_PUBLIC_APP_URL`
   - High-entropy, shared `SESSION_SECRET`
   - `ALLOW_DEV_AUTH` absent or `false`
   - Reachable `PROFILE_SERVICE_URL` and token if required
   - Intended `DATABASE_URL` when persistence is expected
   - Exact IdP issuer/client/scopes/callback configuration
   - Server-only VA, carrier, and LLM credentials

Expected callback paths:

```text
Login.gov: /api/auth/callback or /api/auth/login-gov/callback (confirm active env)
ID.me:     /api/auth/callback
Okta:      /api/auth/okta/callback
```

The Login.gov template references both callback styles. Confirm the actual `LOGIN_GOV_REDIRECT_URI` and provider registration.

Before database migration, verify a recoverable backup, review SQL/locking risk, and confirm compatibility during rollout. Never use `npm run db:reset` on shared or production data.

## Deployment

### Standalone Docker Compose

```bash
docker compose build veterans
docker compose up -d veterans
docker compose ps
curl --fail http://localhost:3003/api/health
```

Optional local PostgreSQL:

```bash
docker compose --profile db up -d --build
```

Notes:

- `.env.local` is loaded when present.
- Login.gov key-file auth expects `./private.pem` mounted read-only.
- Compose defaults sessions to 300 seconds unless overridden.
- Container health does not cover Profile Service or IdPs.

### Vercel

```bash
npm run deploy:preview
# Validate the returned preview URL, then:
npm run deploy:prod
```

Use the deployment platform as the source of the actual hostname.

### Reference production stack

Do not deploy `docker-compose.prod.yml` without validating its build context, Keycloak database/schema setup, TLS, non-default secrets, exposed ports, volumes/backups, image pins, Nginx upstreams, and whether Valkey/MinIO/Meilisearch are truly required by the app.

## Post-deployment verification

```bash
export VC_APP_URL=https://<app-url>
curl --fail "$VC_APP_URL/api/health"
curl --fail --head "$VC_APP_URL/"
```

Confirm health contains `"ok":true` and `"app":"veterans"`. Then verify:

- Public pages and navigation load.
- Citizen and workforce login start at the expected providers.
- Citizen IAL2 reaches dashboard and VA routes.
- Workforce staff reaches `/staff` but not citizen VA data.
- Only admin reaches `/admin`.
- Logout clears the app session.
- Forms, facilities, and tracking return the expected live/demo source.

In non-production only, test Profile Service integration with:

```bash
curl --fail "$VC_APP_URL/api/smoke"
```

This can create synthetic identity data. Locally, `make ci-live` checks app health and only invokes smoke when local Profile Service health is reachable.

## Monitoring

Monitor:

- `/api/health` availability and latency
- 5xx and latency by route
- Login/callback failures by IdP
- Protected-route 401/403 rates
- Profile Service errors and latency
- Database health, query latency, storage, and connections
- VA/carrier errors and rate limits
- Restarts, CPU, memory, and demo-source responses in live environments

Do not log PII, authorization codes, tokens, cookies, SSNs, or request bodies. Use `/api/health` only for liveness; do not page on detailed health until corrected, and do not use `/api/smoke` as a frequent probe.

## Troubleshooting

### App will not start

1. Find the first runtime exception.
2. Confirm Node 20 and a successful `npm run build`.
3. In production, verify `SESSION_SECRET` exists and is at least 16 characters.
4. Run `npm run db:generate` during build.
5. If `DATABASE_URL` is set, verify network, TLS, credentials, and schema.

### Profile Service/login failure

1. Test `PROFILE_SERVICE_URL` from the app runtime, not the operator laptop.
2. Check Profile Service health/logs and token configuration.
3. Verify DNS, firewall, and TLS trust.
4. Do not bypass canonical `person_id` resolution in production.

### OIDC state mismatch or redirect loop

1. Use one canonical hostname and scheme through the entire flow.
2. Match callback URI exactly at the IdP.
3. Preserve external HTTPS proxy headers.
4. Keep environment and `SESSION_SECRET` consistent across instances.
5. Check cookie rejection, clock skew, and callback latency.
6. Clear the affected site's cookies and retry; never copy callback query values into tickets.

### IAL2 or role failure

- IAL2: confirm Login.gov/ID.me entry, requested ACR/IAL, and returned assurance.
- Workforce role: confirm Okta group claims normalize to `user`, `staff`, or `admin`; sign out/in after group changes.
- Staff routes require staff/admin; admin routes require admin.

### Database data missing

1. Confirm `DATABASE_URL` in the running instance and verify schema/reachability.
2. Confirm a stable `person_id` across logins.
3. Without DB, membership writes are no-ops and progress is memory-only.
4. Benefit cases remain memory-only even with Prisma configured.

### VA failure

1. Use an IAL2 citizen session.
2. Call authenticated `/api/va/status`; it reports configured key classes, not values.
3. Verify `VA_API_URL` and feature-specific `VA_API_KEY_*`.
4. Check subscription, sandbox status, quota, and request format.
5. Confirmation 503 with unset-key text is configuration; forms/facilities `source: demo` is expected without keys.

Never use real SSNs in ad hoc tests or logs.

### Tracking or AI failure

- Tracking: inspect `carriers_configured` and `source`, carrier selection, both credentials, host, quota, and sandbox/production match. Cache is process-local.
- AI: verify production access approval/`LLM_PUBLIC_ENABLED`, provider/key/model availability, and data-handling approval.

## Rollback

1. Stop the rollout and record the failing deployment/commit.
2. Promote/redeploy the last known-good immutable artifact.
3. Keep the current schema if backward-compatible.
4. Re-run liveness, auth, RBAC, and source checks.
5. Monitor recovery before closing the incident.

Prefer a previously tagged Docker image; for Vercel, promote/redeploy a known-good deployment. Do not use `prisma migrate reset`. Prefer forward fixes for additive migrations; restore/reverse only with database-owner approval, a verified backup, and an assessment of data written by the new version.

## Backup and recovery

This repository does not define automated backups. Platform owners must provide PostgreSQL point-in-time recovery or encrypted backups, retention/access controls, isolated restore tests, and documented RTO/RPO. Process-memory benefit cases, caches, and fallback progress cannot be backed up.

## Security incident

1. Preserve sanitized evidence and timestamps; notify security/privacy.
2. Revoke/rotate exposed credentials at their providers.
3. Rotate `SESSION_SECRET` if session integrity is affected; all sessions will end.
4. Remove exposure from runtime configuration and deployment history where supported.
5. Search source, logs, artifacts, and browser bundles without printing values.
6. Assess affected identities/data and follow the approved notification process.
7. Record cause, scope, remediation, and prevention.

Rotation is mandatory for a secret committed to Git, even if the file is later deleted.

## Routine maintenance

| Frequency          | Task                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------- |
| Every deployment   | CI, config review, liveness, auth/RBAC, integration-source checks                      |
| Weekly             | Error/login trends, provider health, unexpected demo fallbacks                         |
| Monthly            | Dependencies, expiring credentials, membership access, backup status                   |
| Quarterly          | Restore test, rotation review, incident drill, accessibility/security review           |
| Before cert expiry | Approve new keypair, upload public cert, deploy private material, test, retire old key |

Diagnostic helpers include `npm run identity:status` and `npm run identity:discover-all`; sanitize their output before attaching it to incident records.
