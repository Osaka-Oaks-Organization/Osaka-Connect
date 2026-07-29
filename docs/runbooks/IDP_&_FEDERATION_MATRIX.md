---
title: IdP & Federation Matrix
tags: [iam, oidc, saml, okta, auth0, authentik, line, login.gov, id.me, firebase]
status: reference
created: 2026-07-15
review-by: 2027-01-15
---

# IdP & federation matrix

> [!abstract] TL;DR
> Pick the **plane** from who the user is, not from which IdP you already have a login to. Pick **OIDC** unless the relying party leaves you no choice. Everything else — roles, scopes, assurance — follows from those two.

---

## 1. The plane gate

Answer in order. Stop at the first yes.

- [ ] Is this person **paid by Osaka Oaks** (employee/contractor)? → **Workforce · Okta**
- [ ] Does the app require **government-grade identity proofing** (IAL2)? → **Citizen · Login.gov and/or ID.me**
- [ ] Is this person a **member of a customer organization**? → **Customer · Auth0**
- [ ] Is this an anonymous-ish **end consumer / player**? → **Consumer · Firebase**

If two boxes are checked for one app, the app is doing two jobs. Split it, or the tenant boundary is a comment rather than a control.

**Authentik is never an answer to this gate.** It is the audit system of record — the receiver, not an IdP for humans.

## 2. Provider comparison

| | Okta | Auth0 | Authentik | Firebase | Login.gov | ID.me |
|---|---|---|---|---|---|---|
| **Plane** | Workforce | Customer | Audit SoR | Consumer | Citizen | Citizen |
| **Hosting** | SaaS | SaaS | Self-hosted | SaaS | Gov SaaS | SaaS |
| **Protocols** | OIDC, SAML2 | OIDC, SAML2 | OIDC, SAML2, LDAP | OIDC | OIDC, SAML2 | OIDC, SAML2 |
| **Client auth** | secret / PKCE | secret / PKCE | secret / PKCE | API key | **`private_key_jwt`** | secret |
| **Identity proofing** | ✗ | ✗ | ✗ | ✗ | **IAL1/IAL2** | **Verified** |
| **MFA** | Full incl. FastPass | Yes | Yes | Basic | PIV/CAC, TOTP, phone | TOTP, phone |
| **LINE support** | ✗ | **First-party** | Generic OAuth (DIY) | ✗ | ✗ | ✗ |
| **User lifecycle** | SCIM in/out | Limited | Limited | ✗ | N/A — not yours | N/A — not yours |
| **Onboarding lead** | Days | Hours | Hours | Hours | **Weeks–months (sponsorship)** | **Weeks (agreement)** |
| **Free ceiling** | n/a (paid) | 25k MAU, **2 social** | Self-hosted | Generous | n/a | n/a |
| **Emits to Authentik** | Event Hooks | Log Streams | — | Blocking function | App-side only | App-side only |

> [!warning] Two ceilings that decide architecture
> **Auth0 free = 2 social connections.** LINE + Google fills it. A third provider is a paid-plan decision, not a config decision.
> **Login.gov and ID.me need agreements.** They are calendar items measured in weeks. Start them the sprint you decide, not the sprint you build.

## 3. OIDC vs SAML

```mermaid
flowchart TB
  Q1{"Does the relying party<br/>support OIDC?"}
  Q1 -->|yes| OIDC["OIDC + Authorization Code + PKCE<br/>✔ default"]
  Q1 -->|no| Q2{"Is the RP replaceable<br/>within this quarter?"}
  Q2 -->|yes| OIDC
  Q2 -->|no| SAML["SAML 2.0 — by exception.<br/>Record it in the ADR.<br/>Metadata URL in app.yaml,<br/>never a pasted cert."]
```

| | OIDC | SAML 2.0 |
|---|---|---|
| Token | JWT, JSON, JWKS-verified | XML assertion, XML-DSig |
| Key rotation | Fetch JWKS, honor `kid` | Swap certs by hand, per SP |
| Mobile / SPA | Native fit (PKCE) | Awkward — needs a web view |
| Vuln class | Mostly implementation (skipped `aud`/`nonce` checks) | **Signature wrapping, canonicalization, replay** — structural |
| Discovery | `/.well-known/openid-configuration` | Metadata XML |
| Where it's mandatory | — | Some federal SPs, some legacy vendors |

**Default OIDC. SAML by exception, documented.** The SAML vuln classes are the kind that survive code review because the XML library, not your code, is where they live.

### Prohibited, everywhere

| Flow | Why |
|---|---|
| Implicit (`response_type=token`) | Token in the URL fragment → browser history, referrer, logs |
| Resource Owner Password (ROPC) | The app touches the password; defeats federation, MFA, and every proofing claim |
| Unpinned `redirect_uri` wildcards | Open redirector → token theft |
| Long-lived access tokens (>1h) | You cannot revoke a JWT. Schema caps at 3600s; longer needs an ADR |

## 4. Assurance levels — what each IdP can actually assert

| Level | Meaning | Who can assert it |
|---|---|---|
| **IAL1** | Self-asserted identity. Nobody checked. | Auth0 (LINE, Google), Firebase, Okta |
| **IAL2** | Evidence-based proofing, remote or in-person | Login.gov (IAL2), ID.me (verified) |
| **IAL3** | In-person / supervised remote | Neither, in our config |
| **AAL1** | Single factor | Firebase default |
| **AAL2** | MFA — something you have | Okta, Auth0, Login.gov, ID.me |
| **AAL3** | Hardware-based, phishing-resistant | Okta FastPass / WebAuthn, Login.gov PIV/CAC |

> [!danger] The claim that has to be checked
> Declaring `ial: 2` in `app.yaml` does nothing on its own. Requesting `acr_values=.../ial/2` does nothing on its own. **The validator must compare the returned `acr` to the required value and reject a mismatch** (runbook §3.3). Skip that and "we support Login.gov IAL2" is marketing, not a control.

## 5. Claims cheat sheet

| Claim | Use | Trap |
|---|---|---|
| `iss` | Half the user key | Must be an exact string match, not a prefix |
| `sub` | The other half | Unique **per issuer only**. Four planes → collisions |
| `aud` | Is this token for me? | Skipping it accepts tokens minted for a different app in the same tenant |
| `exp` / `nbf` | Freshness | Clock skew ≤ 60s. NTP is not optional |
| `nonce` | Replay defense | Must be checked against the value you sent — generating it isn't checking it |
| `acr` | Assurance actually delivered | See §4 |
| `email` | Display | **Not** an identifier. Mutable, reusable, absent for LINE without approval |
| `role` | Supabase's Postgres role | Auth0 strips non-namespaced claims from **access** tokens — use the ID token |
| `https://osakaoaks.org/orgs` | Org context for RLS | Context, not authority. The DB row decides |

## 6. Per-app assignment

| App | Plane | IdP | Protocol | IAL/AAL | Roles from |
|---|---|---|---|---|---|
| business-app | Customer | Auth0 (LINE, Google) | OIDC | 1 / 2 | `organization_members` |
| business-app admin | Workforce | Okta | OIDC | 1 / 2 | Okta group `sys-admin-business-app` |
| VeteransConnect | Citizen | Login.gov, ID.me | OIDC | **2** / 2 | `organization_members` + `identity_links` |
| LedgerLens | Citizen | Login.gov | OIDC | **2** / 2 | `organization_members` |
| Nihon Quest | Consumer | Firebase | OIDC | 1 / 1 | none (single-player scope) |
| AWS console | Workforce | Okta | SAML2 *(exception — AWS IdC)* | 1 / 3 | Okta group → permission set |
| `myauth` | **?** | **?** | **?** | **?** | **?** |

> [!question] `myauth` — unresolved
> This term doesn't map to anything in ADR-0001 or ADR-0002, and the two plausible readings pull the architecture in opposite directions:
>
> 1. **Japan's MyNumber / マイナポータル (JPKI)** — a fifth *citizen* plane for Japan, mirroring what Login.gov/ID.me do for the US. Card-and-reader or smartphone JPKI, a very different proofing and consent model, and its own agreement process. If this is what's meant, it's an ADR of its own, not a row in this table.
> 2. **An in-house "my auth" credential store** — which contradicts the first line of the README ("no application stores passwords") and would be a fifth plane invisible to Authentik, i.e. the exact thing ADR-0002 rejected Supabase Auth for.
> 3. Something else entirely — a vendor or internal tool not in these docs.
>
> **Resolve before the manifest schema hardens.** The `provider` enum in `schemas/iam.schema.json` is a closed list on purpose; adding a value is the moment to have this argument, and it's much cheaper now than after two apps depend on the answer.
