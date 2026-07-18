---
title: Application IAM — Runbook
tags: [runbook, iam, oncall, okta, auth0, authentik, login.gov, id.me]
status: operational
created: 2026-07-15
review-by: 2027-01-15
---

# Runbook — Application IAM

> [!warning] Read first
> Every procedure here assumes **the manifest merges before the console changes.** `app.yaml` is the request; the IdP console is the fulfillment. A console change with no merged manifest is drift, and the next audit finds it.
>
> Nothing here is done from a laptop against production. `$USER` is a string you control; it is not evidence. Tier 1–2 work runs through GitHub Actions with OIDC, where the platform supplies the identity.

| Symptom | Jump to |
|---|---|
| New app needs identity | [§1](#1-onboard-a-new-application) |
| Adding LINE / Google / a social connection | [§2](#2-add-a-social-connection-auth0) |
| Login.gov or ID.me integration | [§3](#3-onboard-a-federal-idp-logingov--idme) |
| Secret/cert expiring or leaked | [§4](#4-rotate-a-secret-or-certificate) |
| Someone needs prod access *now* | [§5](#5-break-glass) |
| Token leaked / suspected takeover | [§6](#6-incident--credential-or-token-compromise) |
| Person leaving | [§7](#7-offboarding) |
| "Why is this 403?" | [§8](#8-troubleshooting) |
| Quarterly access review | [§9](#9-access-review) |

---

## 1. Onboard a new application

**Owner:** platform-team · **Duration:** ~2h + review · **Blast radius:** none until step 6

### 1.1 Declare it

```bash
mkdir -p apps/<name>/docs/adr apps/<name>/bin
cp templates/app.yaml apps/<name>/app.yaml
$EDITOR apps/<name>/app.yaml    # fill iam:, pick exactly one plane
```

Pick the plane from the gate in `docs/idp-federation-matrix.md` §1. If you can't answer "which plane" in one word, the app is doing two jobs — split it or fix the requirement.

### 1.2 Validate before touching any console

```bash
npx ajv validate --spec=draft2020 -c ajv-formats \
  -s schemas/iam.schema.json -d apps/<name>/app.yaml
```

Wire it into CI so it can't be skipped:

```yaml
# .github/workflows/pull-request.yml
- name: Validate app manifests
  run: |
    for f in apps/*/app.yaml; do
      npx ajv validate --spec=draft2020 -c ajv-formats \
        -s schemas/iam.schema.json -d "$f" || exit 1
    done
- name: No literal secrets in manifests
  run: |
    ! grep -RInE '(client_secret|channel_secret|private_key)\s*:\s*["'\'']?[A-Za-z0-9_\-]{16,}' apps/*/app.yaml
- name: Gitleaks
  uses: gitleaks/gitleaks-action@v2
```

### 1.3 Open the PR

`@org/security` is a required reviewer on `apps/*/app.yaml`. The diff **is** the access request. Reviewers check:

- [ ] Exactly one `iam.plane`
- [ ] `flow` is `authorization_code_pkce` (or `client_credentials` for M2M)
- [ ] `assurance.ial/aal` matches what the data actually warrants
- [ ] `enforcement.database: rls` for tier 1–2
- [ ] `cloud.static_credentials: false`
- [ ] `permitted_actions` is the minimum, not the convenient
- [ ] `audit.sink: authentik` present

### 1.4 Create the IdP application (after merge)

**Auth0 (customer plane):**

Dashboard → Applications → Create Application → *Single Page* or *Regular Web*.

```
Allowed Callback URLs:  https://<app>.osakaoaks.org/callback
Allowed Logout URLs:    https://<app>.osakaoaks.org/
Allowed Web Origins:    https://<app>.osakaoaks.org
Grant types:            Authorization Code  (uncheck Implicit, uncheck Password)
Token Endpoint Auth:    None (SPA) / Client Secret Post (server)
Refresh Token Rotation: ON, reuse interval 0
```

**Okta (workforce plane):**

Admin → Applications → Create App Integration → OIDC → Web/SPA. Then:

```
Assignments:   group  sys-admin-<name>          # never "Everyone"
Sign-on:       OIDC, Authorization Code + PKCE
Group claim:   filter  regex  ^sys-admin-<name>-.*
```

> [!tip] Okta group claim
> Put groups on the **ID token** and filter with a regex. Assigning "Everyone" and filtering client-side means every employee's token carries every group name — an information leak and a token-bloat 431 waiting to happen.

### 1.5 The role claim (Auth0 → Supabase)

Supabase assigns a Postgres role from the `role` claim. **Auth0 silently strips non-namespaced custom claims from access tokens** — set it on the ID token and send the ID token.

Auth0 → Actions → Library → new Post-Login Action:

```js
exports.onExecutePostLogin = async (event, api) => {
  api.idToken.setCustomClaim('role', 'authenticated');
  const orgs = event.user.app_metadata?.organizations ?? [];
  api.idToken.setCustomClaim('https://osakaoaks.org/orgs', orgs);
};
```

Verify the claim actually landed — do not trust the console preview:

```bash
# paste the id_token; confirm role=authenticated and the namespaced orgs claim
cut -d. -f2 <<<"$ID_TOKEN" | tr '_-' '/+' | base64 -d 2>/dev/null | jq .
```

### 1.6 Cloud role (OIDC trust, no keys)

```bash
# one-time per account: register GitHub as an OIDC provider
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com \
  --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1
```

Trust policy — scope `sub` to the **environment**, not to `repo:org/repo:*`:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::000000000000:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "repo:org/repo:environment:production"
      }
    }
  }]
}
```

> [!danger] The wildcard that ends you
> `"sub": "repo:org/repo:*"` lets **any branch in any fork's PR workflow** assume the role. Use `StringEquals` on an exact `environment:` or `ref:refs/heads/main` subject. `StringLike` with a trailing `*` is only acceptable when you can articulate exactly which refs it admits.

```yaml
permissions:
  contents: read     # default-deny at root; widen per job
  id-token: write
jobs:
  ship:
    environment: production   # required reviewers gate this
    steps:
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::000000000000:role/business-app-deploy
          aws-region: us-east-1
          # no access keys. ever.
```

### 1.7 Wire the audit sink

Authentik is not optional. Every plane emits, or the plane is not approved.

| Plane | Mechanism |
|---|---|
| Auth0 | Log Streams → Custom Webhook → Authentik endpoint |
| Okta | Event Hooks (`user.session.start`, `user.authentication.auth_via_mfa`) |
| Login.gov / ID.me | App-side: emit on token exchange (the IdP won't push to you) |
| Firebase | Cloud Function on `beforeSignIn` blocking trigger |

Confirm it arrives before you call the onboarding done:

```bash
# after one test login
curl -sf -H "Authorization: Bearer $AK_TOKEN" \
  "https://authentik.osakaoaks.org/api/v3/events/events/?action=login&page_size=5" \
  | jq '.results[] | {action, app: .context.application, user: .user.username, created}'
```

### 1.8 Exit criteria

- [ ] Manifest merged and validating in CI
- [ ] One successful login per configured connection
- [ ] Token decodes with all `claims.required` present
- [ ] RLS denies a cross-org read (test it — see §8.3)
- [ ] Authentik shows the login event
- [ ] No static credentials anywhere in the workflow

---

## 2. Add a social connection (Auth0)

**Duration:** ~1h (LINE: +1–2 weeks if email permission is needed)

> [!warning] Free-tier ceiling
> **2 social connections.** LINE + Google fills it. A third means a paid plan — get the budget answer before you start the integration, not after.

### 2.1 LINE

1. LINE Developers Console → Create a **LINE Login** channel (Provider → New channel).
2. Copy **Channel ID** + **Channel Secret**.
3. Channel → LINE Login → Callback URL: `https://login.osakaoaks.org/login/callback`
4. Auth0 → Authentication → Social → Create Connection → **LINE**:
   - Channel ID / Channel Secret from step 2
   - Scopes: `openid`, `profile`, `email`
5. Enable the connection **only** on the applications that need it.

> [!note] The email trap
> LINE's `email` scope requires a **separate email-permission approval** from LINE, and it takes real calendar time. Until it's granted, `event.user.email` is `undefined` for LINE users. Do not write code that assumes email exists — `(issuer, sub)` is the key (ADR-0003 D2), so this should be a display concern, not an auth one. If it's an auth one, that's the bug.

### 2.2 Google

Google Cloud Console → APIs & Services → Credentials → OAuth client ID → Web application.

```
Authorized redirect URI: https://<your-tenant>.us.auth0.com/login/callback
```

Auth0 → Social → Google → paste Client ID/Secret. **Turn off the dev keys** — Auth0's shared development keys rate-limit and leak your app's identity into a shared consent screen.

### 2.3 Record it

Add the connection to `app.yaml` → `iam.identity.connections` **in the same PR**. A connection that exists in the console and not the manifest is exactly the drift this whole system is built to prevent.

---

## 3. Onboard a federal IdP (Login.gov / ID.me)

**Duration:** weeks-to-months for the agreement; ~1 day of engineering
**Start the paperwork before you need it.** This is the item that slips launch dates.

### 3.1 Prerequisites (long lead)

| | Login.gov | ID.me |
|---|---|---|
| Prerequisite | Agency partnership / sponsorship; IAA for paid tiers | Signed partner agreement; scope review |
| Sandbox | `idp.int.identitysandbox.gov` | Sandbox tenant on request |
| Protocol | OIDC (preferred) or SAML 2.0 | OIDC (preferred) or SAML 2.0 |
| Client auth | **`private_key_jwt`** — you register a public key, no shared secret | Client secret |
| Proofing | IAL1 or IAL2 (`acr_values`) | Verified / unverified, scoped by group |

> [!important] Login.gov uses no client secret
> Client authentication is `private_key_jwt`. You generate a keypair, register the **public** key, and sign a JWT assertion at the token endpoint. There is no shared secret to leak — which is good — but there *is* a private key with a real lifecycle. See §4.3.

### 3.2 Generate and register the keypair (Login.gov)

```bash
# 2048-bit RSA, per environment. Never reuse sandbox keys in prod.
openssl req -nodes -x509 -days 365 -newkey rsa:2048 \
  -keyout login-gov-<env>.key -out login-gov-<env>.crt \
  -subj "/C=US/ST=TX/L=Austin/O=Osaka Oaks LLC/CN=<app>.osakaoaks.org"

chmod 0600 login-gov-<env>.key
```

Upload the `.crt` in the Login.gov partner dashboard. Store the `.key` as a GitHub Secret / Wrangler secret — never in the repo, never in `.env`.

```bash
gh secret set LOGIN_GOV_PRIVATE_KEY --env production < login-gov-prod.key
shred -u login-gov-prod.key    # it lives in the broker now, not on your disk
```

### 3.3 Request the assurance level you declared

```
GET /openid_connect/authorize
  ?client_id=urn:gov:gsa:openidconnect:sp:<app>
  &response_type=code
  &acr_values=http://idmanagement.gov/ns/assurance/ial/2
  &scope=openid+email+profile+social_security_number
  &redirect_uri=https://<app>.osakaoaks.org/callback
  &state=<128-bit random>
  &nonce=<128-bit random>
  &prompt=select_account
```

Then — and this is the step people skip — **verify the returned `acr` matches what you asked for.**

```js
// packages/auth/verify.ts — the check that makes IAL2 mean something
const REQUIRED_ACR = 'http://idmanagement.gov/ns/assurance/ial/2';
if (claims.acr !== REQUIRED_ACR) {
  throw new AuthError('assurance_not_met', { got: claims.acr, want: REQUIRED_ACR });
}
if (claims.nonce !== expectedNonce) throw new AuthError('nonce_mismatch');
if (claims.iss !== ISSUER) throw new AuthError('issuer_mismatch');
if (claims.aud !== CLIENT_ID) throw new AuthError('audience_mismatch');
```

Requesting IAL2 and not checking `acr` is the same as requesting IAL1. The IdP will happily return a lower level in some flows.

### 3.4 Scope discipline

`social_security_number` and similar scopes are **only** requested if the app genuinely needs them and `app.yaml` declares `pii: true`. Every extra scope is a consent-screen abandonment and a breach-notification obligation. Ask for the minimum; the partner review will ask you to justify each one anyway.

### 3.5 Account linking

A veteran who arrives via Login.gov on Monday and ID.me on Tuesday is **two** `(issuer, sub)` identities. Do not merge them on matching email — that's an account-takeover vector.

```sql
create table identity_links (
  id            bigserial primary key,
  person_id     uuid not null references people(id),
  issuer        text not null,
  subject       text not null,
  ial           smallint not null,
  linked_at     timestamptz not null default now(),
  linked_by_sub text not null,          -- who performed the link
  unique (issuer, subject)
);
```

Linking is an authenticated, explicit user action that emits a `role.change`-class audit event. It requires a live session on **both** identities.

---

## 4. Rotate a secret or certificate

**Trigger:** scheduled (annual), staff departure, or suspected exposure.
**Rule:** overlap first, cut over, *then* revoke. Never revoke-then-create — that's a self-inflicted outage.

### 4.1 Inventory what expires

```bash
# every secret_ref declared across the estate
yq -r '.name as $n | .iam.identity.connections[]? | [$n, .name, .secret_ref] | @tsv' apps/*/app.yaml

# SAML SP/IdP cert expiry, if you have any
for h in login.osakaoaks.org authentik.osakaoaks.org; do
  echo -n "$h  "
  echo | openssl s_client -servername "$h" -connect "$h":443 2>/dev/null \
    | openssl x509 -noout -enddate
done
```

### 4.2 Auth0 / Okta client secret

```
1. Console → Application → Credentials → Add a new secret   (both now valid)
2. gh secret set AUTH0_CLIENT_SECRET --env production < new-secret.txt
3. Redeploy. Watch login success rate for 30 min.
4. Console → revoke the OLD secret.
5. Update the rotation date in the ticket, not in a YAML field. (Derived facts stay true; typed facts rot.)
```

### 4.3 Login.gov private key

Login.gov accepts **multiple registered public keys** — use that.

```
1. Generate new keypair (§3.2), register the new public cert alongside the old.
2. Push the new private key to the secret broker.
3. Deploy. The token endpoint now signs with the new key; the old remains registered.
4. Confirm token exchanges succeed for 24h.
5. Remove the old public cert from the partner dashboard.
6. shred the local copies.
```

### 4.4 LINE channel secret

LINE issues **one** channel secret — reissuing invalidates the old immediately. There is no overlap window.

```
1. Schedule a window. Japanese users cannot log in during it.
2. LINE console → Channel → Basic settings → Issue new channel secret
3. Auth0 → Social → LINE → paste → Save
4. Test a LINE login immediately.
```

Rotate this during Japan's off-peak, not yours. JST is UTC+9; a comfortable Austin afternoon is the middle of a Tokyo night — which is the *good* direction, but confirm it against actual traffic in the Authentik events rather than assuming.

---

## 5. Break-glass

**Use when:** the pipeline is down and a tier-1 app is broken. Not when the pipeline is slow.

> [!danger] Preconditions
> - A second person is on the call. Break-glass is never solo.
> - You have already declared an incident. If it's not worth declaring, it's not worth break-glass.
> - The access is time-boxed and expires automatically.

```bash
# 1. Announce. This is the audit record humans read.
#    #platform-alerts: "BREAK GLASS <app> — <incident> — <your name> + <second>"

# 2. Assume the break-glass role from the bastion you own — NOT a laptop.
ssh bastion.osakaoaks.org
aws sts assume-role \
  --role-arn arn:aws:iam::000000000000:role/break-glass \
  --role-session-name "ig-$(date +%s)-$USER" \
  --duration-seconds 3600

# 3. Emit the event the machines read.
jq -nc --arg actor "$USER" --arg app "$APP" --arg inc "$INCIDENT" \
       --arg at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  '{event:"break_glass.use",app:$app,actor:$actor,incident:$inc,at:$at}' \
  | curl -sf -X POST "$AUDIT_SINK" -H 'content-type: application/json' --data-binary @-

# 4. Do the minimum. Nothing else.
```

**Within 24h:** post the session transcript in the incident channel, and open the PR that makes the break-glass unnecessary next time. A break-glass with no follow-up PR is a process that will be used again.

The break-glass role has its own CloudTrail alarm. Using it pages security. That's intended — the cost is the control.

---

## 6. Incident — credential or token compromise

**Sev:** 1 if prod tokens or a signing key. 2 otherwise.

### 6.1 First 15 minutes

```bash
# 1. Revoke the credential. Availability loss beats confidentiality loss.
#    Auth0:  Application → Credentials → revoke secret
#    Okta:   Application → deactivate
#    AWS:    aws iam delete-role-policy / detach, or delete the OIDC trust condition

# 2. Kill live sessions.
# Auth0 — all sessions for one user
curl -sf -X DELETE "https://$TENANT/api/v2/users/$USER_ID/sessions" \
  -H "Authorization: Bearer $MGMT_TOKEN"
# Auth0 — revoke refresh tokens (sessions alone don't do this)
curl -sf -X DELETE "https://$TENANT/api/v2/users/$USER_ID/refresh-tokens" \
  -H "Authorization: Bearer $MGMT_TOKEN"

# Okta
curl -sf -X DELETE "https://$OKTA/api/v1/users/$UID/sessions?oauthTokens=true" \
  -H "Authorization: SSWS $OKTA_TOKEN"
```

> [!warning] Access tokens do not revoke
> A JWT is valid until `exp` no matter what you do in the console. Revoking sessions and refresh tokens stops *new* tokens; it does not stop the one already in the attacker's hand. That is why `max_token_age_seconds` is capped at 3600 in the schema, and why anything longer needs an ADR.
>
> If you need immediate cutoff: rotate the signing key (invalidates every token from that issuer — a big hammer, and it works), or add the `jti` to a denylist the validator checks. Decide which *before* the incident.

### 6.2 Scope it

```bash
# What did this identity do? Authentik is the cross-plane answer.
curl -sf -H "Authorization: Bearer $AK_TOKEN" \
  "https://authentik.osakaoaks.org/api/v3/events/events/?page_size=200" \
  | jq '.results[] | select(.user.username=="<user>") | {action, app: .context.application, created, client_ip}'

# What did the cloud role do?
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=Username,AttributeValue=<session-name> \
  --start-time "$(date -u -d '7 days ago' +%Y-%m-%dT%H:%M:%SZ)" \
  | jq '.Events[] | {EventName, EventTime, SourceIPAddress}'
```

Rows the RLS policies allowed are the blast radius. Cross-reference `audit_logs.actor_sub` for the app-level view.

### 6.3 Then

- Rotate every secret that shared the exposure path, not just the one that leaked.
- If a **signing key** leaked: rotate the key, force re-auth for all users, and treat every token issued in the window as forged.
- Write the postmortem. The action item is almost always "this credential should not have existed" — static keys, an over-wide `sub` claim, a secret in an env file.

---

## 7. Offboarding

**Trigger:** departure, role change, contract end. **SLA:** workforce within 1h; customer within 24h.

```bash
# Workforce — Okta is the lifecycle system of record. Suspend, don't delete;
# deletion destroys the audit trail you'll want in six months.
curl -sf -X POST "https://$OKTA/api/v1/users/$UID/lifecycle/suspend" \
  -H "Authorization: SSWS $OKTA_TOKEN"
curl -sf -X DELETE "https://$OKTA/api/v1/users/$UID/sessions?oauthTokens=true" \
  -H "Authorization: SSWS $OKTA_TOKEN"
```

```sql
-- Customer — membership is authority. Removing the row removes access at the
-- next query, because RLS re-evaluates every time.
delete from organization_members
 where auth0_sub = $1 and organization_id = $2;

-- Never delete audit_logs rows. actor_sub outlives the account on purpose.
```

Checklist:

- [ ] Okta suspended, sessions + tokens killed
- [ ] Removed from every `sys-admin-*` group
- [ ] `organization_members` rows removed for each org
- [ ] CODEOWNERS entries updated (they're a grant, not a courtesy)
- [ ] Any secret they could read is rotated (§4) — *knowledge doesn't expire with the account*
- [ ] Break-glass roster updated

---

## 8. Troubleshooting

### 8.1 "Invalid token" / 401

Work down, not sideways:

```bash
# a. What's actually in the token?
cut -d. -f2 <<<"$TOKEN" | tr '_-' '/+' | base64 -d 2>/dev/null | jq .

# b. Do iss/aud match the manifest?
yq -r '.iam.identity | .issuer, .audience' apps/<name>/app.yaml

# c. Is the kid in the current JWKS? (rotation is the usual culprit)
KID=$(cut -d. -f1 <<<"$TOKEN" | tr '_-' '/+' | base64 -d 2>/dev/null | jq -r .kid)
curl -sf "$(yq -r '.iam.identity.jwks_uri' apps/<name>/app.yaml)" | jq -r --arg k "$KID" \
  'if any(.keys[]; .kid==$k) then "kid present" else "KID NOT IN JWKS — cached stale, or wrong tenant" end'

# d. Clock skew — the boring answer that's right surprisingly often
date -u; curl -sI https://api.osakaoaks.org | grep -i ^date
```

| Cause | Tell | Fix |
|---|---|---|
| Wrong token type sent to Supabase | `role` claim missing | Send the **ID token**, not the access token (§1.5) |
| Non-namespaced custom claim | Claim present in the Action, absent in the token | Auth0 strips it from access tokens — namespace it, or use the ID token |
| Stale JWKS cache | `kid` not in JWKS | Bound cache TTL to ~10 min; refetch on unknown `kid` |
| Clock skew | `exp`/`nbf` failures clustered | NTP; `clock_skew_seconds` ≤ 60 |
| Wrong tenant region | `iss` mismatch by hostname | `tenant_region` in `supabase/config.toml` must match Auth0 |

### 8.2 "Logged in but sees nothing"

Almost always RLS with a `sub` that doesn't match a membership row:

```sql
-- what does the DB think the caller is?
select current_setting('request.jwt.claims', true)::jsonb ->> 'sub' as caller_sub;

-- does that sub have a membership?
select * from organization_members where auth0_sub = '<caller_sub>';
```

If `caller_sub` is null, the JWT never reached Postgres — that's a client wiring problem, not an RLS problem. If it's present with no row, that's onboarding: the user authenticated but was never granted anything. **That is RLS working.**

### 8.3 Prove RLS actually denies

Do this once per app, in CI, forever. An untested policy is a hope.

```sql
-- run as the anon/authenticated role, impersonating org B's user
set local role authenticated;
set local request.jwt.claims = '{"sub":"auth0|USER_IN_ORG_B","role":"authenticated"}';
select count(*) from projects where organization_id = '<ORG_A_UUID>';
-- MUST be 0. If it isn't, stop the release.
```

### 8.4 LINE-specific

| Symptom | Cause |
|---|---|
| `email` undefined | LINE email permission not approved — expected, don't code around it |
| Callback mismatch | LINE console callback must be the **Auth0** callback, not your app's |
| Works in JP, fails in US | LINE session cookies; test in a clean profile before believing it |

---

## 9. Access review

**Cadence:** quarterly. **Owner:** platform-team, evidence to security.

```bash
# 1. Who holds system roles?
curl -sf -H "Authorization: SSWS $OKTA_TOKEN" \
  "https://$OKTA/api/v1/groups?q=sys-admin" \
  | jq -r '.[] | .id + " " + .profile.name' \
  | while read -r id name; do
      echo "== $name"
      curl -sf -H "Authorization: SSWS $OKTA_TOKEN" \
        "https://$OKTA/api/v1/groups/$id/users" | jq -r '.[].profile.login'
    done
```

```sql
-- 2. Who holds elevated org roles?
select o.name, m.auth0_sub, m.role, m.created_at
  from organization_members m
  join organizations o on o.id = m.organization_id
 where m.role in ('owner','admin')
 order by o.name;
```

```bash
# 3. Dormant identities — last-used is a QUERY, not a field.
curl -sf -H "Authorization: Bearer $AK_TOKEN" \
  "https://authentik.osakaoaks.org/api/v3/events/events/?action=login&page_size=1000" \
  | jq -r '.results[] | [.user.username, .created] | @tsv' \
  | sort -k1,1 -k2,2r | awk '!seen[$1]++'
# Anyone whose most recent login is >90d and who holds an elevated role:
# revoke first, ask second. Restoring access is cheap; the alternative isn't.
```

Evidence to keep: the three outputs above, plus the tickets for every revocation. That's the whole audit package — because nothing in it was hand-maintained.

---

## Appendix — what answers what

| Question | Answered by |
|---|---|
| Which IdP does this app trust? | `app.yaml` → `iam.identity`, validated in CI |
| What roles exist and where do they come from? | `app.yaml` → `iam.roles` |
| Who may change the IAM config? | `CODEOWNERS` |
| Who may deploy it? | GitHub Environment + required reviewers |
| Who may assume the cloud role? | IAM trust policy `sub` condition |
| Who logged in, when, from where? | Authentik — append-only, cross-plane |
| Was this user proofed to IAL2? | The `acr` claim, checked at validation (§3.3) |
| Is this identity still used? | Query the audit sink (§9) |
| What code was running when it happened? | OCI `image.revision` label |