# IdP setup: Okta Developer + LINE (LIFF CLI)

Wire **workforce (Okta)** and **consumer (LINE / LIFF)** into apps via Profile Service.

```
Okta  ──workforce──► Profile Service ──person_id──► vc-staff / system admin
LINE  ──consumer───► Profile Service ──person_id──► nihongo (Nihon Quest) / LIFF
```

CLIs already on this machine: `okta`, `liff-cli`.

---

## 1. Okta Developer (workforce)

### A. Register / login (once)

```bash
# New free developer org
okta register

# Or attach CLI to an existing org
okta login
```

Credentials land in `~/.okta/okta.yaml` (org URL + API token). Do not commit that file.

### B. Create a web app for vc-staff

```bash
okta apps create
# Choose: Web → OIDC → Next.js / generic
# Redirect URI: http://localhost:3002/api/auth/okta/callback
# Logout redirect: http://localhost:3002
```

Or non-interactive (batch):

```bash
okta apps create \
  --app-name "vc-staff" \
  --redirect-uri "http://localhost:3002/api/auth/okta/callback" \
  --batch
```

Show config:

```bash
okta apps config --app <app-name-or-id>
```

### C. Env (vc-staff)

Copy from `apps/vc-staff/.env.example`:

| Var | From |
|---|---|
| `OKTA_ORG_URL` | `https://dev-XXXX.okta.com` |
| `OKTA_ISSUER` | usually `{OKTA_ORG_URL}/oauth2/default` |
| `OKTA_CLIENT_ID` | app client id |
| `OKTA_CLIENT_SECRET` | if confidential web app |
| `OKTA_REDIRECT_URI` | callback URL |
| `PROFILE_SERVICE_URL` | `http://127.0.0.1:8787` |

### D. Groups → system roles (ADR-0003)

In Okta Admin → Directory → Groups, create:

- `sys-admin-vc-staff`
- `support-readonly-vc-staff`

Add Groups claim to the authorization server (Access token or ID token).  
`@platform/auth-okta` maps these via `systemRolesFromGroups()`.

### E. Login → Profile

1. Browser → Okta authorize (`buildOktaAuthorizeUrl`)
2. Callback → exchange code → verify JWT
3. `mapOktaClaims(claims)` → `POST /v1/resolve` (`idp: okta`, anchor-eligible)
4. Session stores **`person_id` only**

---

## 2. LINE Developers + LIFF CLI (consumer)

### A. Console (browser) — create channel first

1. Open [LINE Developers Console](https://developers.line.biz/console/)
2. Create a **Provider** (e.g. OsakaOaks)
3. Create a **LINE Login** channel (or Messaging API channel that supports LIFF)
4. Note **Channel ID** + **Channel secret**
5. Under LIFF: you can create apps in console *or* with CLI below

### B. Register channel with LIFF CLI

```bash
liff-cli channel add <CHANNEL_ID>
# paste Channel Secret when prompted

liff-cli channel use <CHANNEL_ID>
```

### C. Create LIFF app for Nihon Quest

```bash
liff-cli app create \
  --name "Nihon Quest" \
  --endpoint-url "https://shiritori.osakaoaks.org" \
  --view-type full

# Local HTTPS proxy while developing (requires mkcert localhost.* in cwd)
# Terminal 1: pnpm --filter @platform/nihongo dev
# Terminal 2:
liff-cli serve \
  --liff-id <LIFF_ID> \
  --url http://localhost:3000/
```

`mkcert` setup (once):

```bash
brew install mkcert
mkcert -install
mkcert localhost   # creates localhost.pem + localhost-key.pem
```

### D. Env (nihongo)

| Var | From |
|---|---|
| `LINE_CHANNEL_ID` | Console |
| `LINE_CHANNEL_SECRET` | Console (server only) |
| `LINE_LIFF_ID` | `liff-cli app create` output |
| `LINE_REDIRECT_URI` | if using web LINE Login (optional vs LIFF) |
| `PROFILE_SERVICE_URL` | `http://127.0.0.1:8787` |

### E. LIFF login → Profile

1. LIFF app: `liff.init({ liffId })` → `liff.login()` if needed → `liff.getProfile()` + `liff.getAccessToken()`
2. Send token to **your BFF** (never trust browser-only `userId`)
3. BFF verifies with LINE userinfo / ID token
4. `mapLineProfile` / `resolveInputFromLineIdentity` → `POST /v1/resolve` with `allow_standalone_consumer: true`
5. Session stores **`person_id`**
6. To link LINE to an existing Login.gov person later: explicit link (`attach_to_person_id`) — never email merge

---

## 3. Which app uses which IdP

| App | IdP | Package | Profile flags |
|---|---|---|---|
| vc-staff | Okta | `@platform/auth-okta` | anchor-eligible, IAL1 workforce |
| nihongo | LINE / LIFF | `@platform/auth-line` | standalone consumer IAL1 |
| veterans / ledgerlens | Login.gov / ID.me | `@platform/auth-federal` | IAL2 citizen |
| business-app | Auth0 (+ LINE social optional) | future `@platform/auth-org` | IAL1 + AAL2 |

---

## 4. Smoke checklist

```bash
# Profile service
pnpm --filter @platform/profile-service dev

# Okta
okta login
okta apps config --app vc-staff

# LINE
liff-cli app list

# Resolve smoke (memory store)
curl -s http://127.0.0.1:8787/health
curl -s -X POST http://127.0.0.1:8787/v1/resolve \
  -H 'content-type: application/json' \
  -d '{"idp":"okta","external_sub":"okta-test-1","assurance_level":"IAL1","display_name":"Staff User"}'
curl -s -X POST http://127.0.0.1:8787/v1/resolve \
  -H 'content-type: application/json' \
  -d '{"idp":"line","external_sub":"Uline-test-1","assurance_level":"IAL1","allow_standalone_consumer":true,"display_name":"LINE User","locale_hint":"ja"}'
```

---

## Security

- Channel secret, Okta client secret, and `~/.okta/okta.yaml` stay out of git.
- LINE `userId` from the browser is **not** proof — verify access/ID token server-side.
- LINE never creates a VeteransConnect IAL2 anchor (linking-rules).
