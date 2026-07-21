# Login & Profile Attributes

Normative attribute catalog for Profile Service (ADR-0004).  
Apps consume these via `/v1/resolve` and `/v1/profile`. Domain data stays in each app.

---

## Layer split

| Layer | Where | Examples |
|---|---|---|
| **Login attributes** | `identity_link` (+ resolve request) | IdP subject, plane, IAL/AAL, verified email |
| **Profile attributes** | `profile` table | display name, locale, avatar, timezone, prefs |
| **App attributes** | each app DB keyed by `person_id` | claims drafts, ledgers, game progress |

---

## Login attributes (from IdP → resolve)

| Attribute | Type | Source | Notes |
|---|---|---|---|
| `idp` | enum | BFF after JWT verify | `login_gov` \| `id_me` \| `okta` \| `auth0` \| `firebase` \| `line` |
| `external_sub` | string | JWT `sub` | Unique only with `idp` |
| `plane` | enum | derived from IdP | `citizen` for Login.gov/ID.me |
| `assurance_level` | `IAL1`\|`IAL2`\|`IAL3` | JWT `acr` / IdP claims | Sticky on link; may increase, not decrease |
| `aal` | `AAL1`\|`AAL2`\|`AAL3`\|null | JWT | Optional |
| `verified_email` | string\|null | JWT if email verified | Never used for silent merge |
| `is_anchor` | boolean | linking rules | Set by service, not client |
| `given_name` | string\|null | JWT (Login.gov/ID.me) | Seeded into profile on create |
| `family_name` | string\|null | JWT | Seeded into profile on create |
| `locale_hint` | `en`\|`ja`\|null | JWT / Accept-Language | Seed profile.locale |

### Login.gov / ID.me claim mapping

| IdP claim | Login attribute |
|---|---|
| `sub` | `external_sub` |
| `email` (when verified) | `verified_email` |
| `given_name` / `given_name` | `given_name` |
| `family_name` | `family_name` |
| `acr` containing IAL2 / `ial` = 2 | `assurance_level=IAL2` |
| `aal` / amr MFA | `aal=AAL2` typical |

### Okta claim mapping (workforce)

| Okta claim | Login attribute |
|---|---|
| `sub` | `external_sub` |
| `email` | `verified_email` |
| `given_name` / `family_name` / `name` | profile seed |
| `groups` | system roles via `systemRolesFromGroups` |
| `amr` incl. mfa | `aal=AAL2` |
| — | `assurance_level=IAL1`, `idp=okta`, plane `workforce` |

Package: `@platform/auth-okta` · Setup: `docs/IDP_SETUP_OKTA_LINE.md`

### LINE / LIFF mapping (consumer)

| LINE / LIFF field | Login attribute |
|---|---|
| `userId` / ID token `sub` | `external_sub` |
| `displayName` | `display_name` / `given_name` |
| `pictureUrl` | seed `avatar_uri` in app if desired |
| — | `assurance_level=IAL1`, `idp=line`, plane `consumer` |
| — | `allow_standalone_consumer=true` for Nihon Quest |

Package: `@platform/auth-line` · LIFF CLI: `liff-cli` · Setup: `docs/IDP_SETUP_OKTA_LINE.md`

---

## Profile attributes (shared, `/v1/profile`)

| Attribute | Type | Required | Shared across apps? |
|---|---|---|---|
| `person_id` | uuid | yes | yes — foreign key everywhere |
| `status` | active\|suspended\|deleted | yes | yes |
| `display_name` | string\|null | no | yes |
| `given_name` | string\|null | no | yes |
| `family_name` | string\|null | no | yes |
| `locale` | en\|ja | yes | yes |
| `avatar_uri` | uri\|null | no | yes |
| `timezone` | IANA string\|null | no | yes |
| `prefs` | object | yes (default `{}`) | **only cross-app prefs** |
| `updated_at` | datetime | yes | — |

### Allowed `prefs` keys (v1)

| Key | Type | Meaning |
|---|---|---|
| `marketing_opt_in` | boolean | Cross-app marketing (default false) |
| `reduce_motion` | boolean | Accessibility |
| `theme` | `system`\|`light`\|`dark` | UI preference if shared |

Anything app-specific (Nihon Quest SRS settings, LedgerLens chart defaults) stays in that app’s `domain/profile`.

---

## Response envelope (`/v1/resolve`, `/v1/profile`)

```json
{
  "person_id": "…",
  "status": "active",
  "display_name": "Alex Veteran",
  "given_name": "Alex",
  "family_name": "Veteran",
  "locale": "en",
  "avatar_uri": null,
  "timezone": "America/Chicago",
  "prefs": {},
  "updated_at": "2026-07-21T19:00:00.000Z",
  "active_link": {
    "idp": "login_gov",
    "external_sub": "…",
    "plane": "citizen",
    "assurance_level": "IAL2",
    "aal": "AAL2",
    "is_anchor": true
  },
  "grants": [
    { "app_id": "veteransconnect", "roles": ["member"], "org_id": null }
  ]
}
```

### App gating helpers

| App | Min `active_link.assurance_level` | Notes |
|---|---|---|
| VeteransConnect | IAL2 | Confirmed-veteran actions also call VA Confirmation API |
| LedgerLens | IAL2 | Same citizen plane |
| Nihon Quest | IAL1 | Firebase/LINE OK |
| Business app | IAL1 + AAL2 | Auth0 + MFA |

---

## Docs found / related

- `ADR-004.md` (this service)
- Vault: `ADR-003 Application IAM roles and federation.md`
- Vault: `ADR-004 Canonical Profile Service.md`
- `specs/linking-rules.md`
- Platform guide: Login.gov + ID.me under `apps/veterans/api/auth`
- VA sandbox: Track B (separate from these profile attributes) — see `docs/VA_SANDBOX.md`
