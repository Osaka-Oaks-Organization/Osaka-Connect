# Profile Service — Identity Linking Rules

**Status:** Normative (ADR-0004)  
**Date:** 2026-07-21

These rules are the heart of the service. Getting them wrong is an account-takeover bug, not a UX bug.

---

## Principles

1. **Resolve by `(idp, external_sub)` only** — never by email alone.
2. **No silent merges.** Matching emails may *suggest* a link in the UI; they never auto-merge persons.
3. **Assurance is sticky on the link.** Apps gate sensitive actions on `assurance_level` of the active link (and the app's declared IAL floor from ADR-0003).
4. **Low-assurance identities never create a high-assurance anchor.**

---

## IdP classes

| Class | IdPs | May create new `person`? | May be `is_anchor`? | Default IAL |
|---|---|---|---|---|
| **Anchor-eligible** | `login_gov`, `id_me`, `okta` (workforce) | Yes | Yes | IAL2 (gov) / IAL1+workforce policy (Okta) |
| **Attach-only** | `auth0` social, `firebase`, `line` | Only for consumer/customer planes that declare IAL1 and have no sensitive cross-link | No (unless sole link on a consumer-only person) | IAL1 |
| **Audit mirror** | `authentik` | No | No | n/a — not a login plane |

Plane mapping (fixed):

| IdP | Plane |
|---|---|
| `okta` | `workforce` |
| `auth0` | `customer` |
| `login_gov`, `id_me` | `citizen` |
| `firebase`, `line` | `consumer` |
| `authentik` | `audit` |

---

## Resolve algorithm (`POST /v1/resolve` or equivalent)

Input: verified claims from the app BFF after IdP JWT validation: `idp`, `external_sub`, `plane`, `assurance_level`, optional `verified_email`, optional `display_name`.

```
1. LOOKUP identity_link WHERE idp = ? AND external_sub = ?
2. IF found:
     a. IF person.status = 'deleted' → reject (410 / account closed)
     b. IF person.status = 'suspended' → reject (403) unless caller is system-admin path
     c. UPDATE last_seen_at; optionally refresh verified_email / assurance_level
        (assurance may increase; NEVER decrease without an explicit re-proof event)
     d. RETURN person_id + profile + active_link + grants
3. IF not found → go to CREATE-OR-ATTACH
```

### CREATE-OR-ATTACH

```
4. IF idp is Anchor-eligible:
     a. CREATE person (status=active)
     b. CREATE identity_link (is_anchor=true, assurance from token)
     c. CREATE profile (defaults; seed display_name/locale if present)
     d. Emit Authentik audit: person.created + link.created
     e. RETURN
5. IF idp is Attach-only:
     a. IF request includes explicit link_token / session proving an existing person_id
        → ATTACH (see Explicit link)
     b. ELSE IF app plane allows standalone consumer person (Nihon Quest / business IAL1):
        → CREATE person + link with is_anchor=false (consumer-only person)
        → NOTE: this person MUST NOT unlock VeteransConnect IAL2 actions
          until an Anchor-eligible link is added
     c. ELSE → reject 401/403 with reason code NEED_ANCHOR_OR_EXPLICIT_LINK
```

**Forbidden:** create a citizen-plane (VeteransConnect / LedgerLens) person from Firebase/LINE/Google alone.

---

## Explicit link (`POST /v1/links`)

Safe triggers only:

| Trigger | Required proof |
|---|---|
| User-initiated "Link accounts" | Re-authenticate both sides in one session (or challenge both IdPs); write audit event |
| Verified-anchor attach | Active session already has Anchor-eligible link; attaching Attach-only IdP after re-auth of that IdP |
| Support-assisted | `system-admin` grant + ticket id; never email-match alone |

### Explicit link steps

```
1. Authenticate identity A (usually current session) → person_A
2. Authenticate identity B (second IdP) → (idp_B, sub_B)
3. LOOKUP (idp_B, sub_B)
   a. IF unbound → INSERT link on person_A
   b. IF bound to person_A → idempotent OK
   c. IF bound to person_B ≠ person_A → CONFLICT
        → Do NOT auto-merge
        → Return 409 LINK_COLLISION with both person_ids
        → Merge is a separate, audited admin workflow (future)
4. Emit Authentik audit: link.created {person_id, idp, sub, actor}
```

### Unlink (`DELETE /v1/links/{link_id}`)

- Cannot unlink the last remaining link on a person (orphan prevention) unless deleting the person.
- Cannot unlink the sole `is_anchor` link while Attach-only links remain that would inherit sensitive grants — either transfer anchor or strip high-assurance grants first.
- Emit audit: `link.deleted`.

---

## Assurance gating (apps)

Apps **must not** treat "logged in" as "proofed."

| Action class | Required on active_link |
|---|---|
| Nihon Quest play, consumer prefs | IAL1 |
| Business-app org member | IAL1 + AAL2 (per ADR-0003) |
| VeteransConnect "confirmed veteran" / LedgerLens IAL2 surfaces | IAL2 (login_gov or id_me link) |

Profile service returns `active_link.assurance_level`. Enforcement stays in app middleware + RLS; the service is the source of the claim.

---

## Email handling

- Store `verified_email` on the link when the IdP asserts a verified email claim.
- **May** power UI suggestions: "We see the same email on another login — link accounts?"
- **Must not** power automatic `person` merge or automatic `identity_link` insert across IdPs.
- Email changes: update the link row; profile has no email column (avoids a second source of truth). Display/contact email for apps can be derived from the active or preferred link.

---

## Collision & merge policy (v1)

| Situation | v1 behavior |
|---|---|
| Same `(idp, sub)` twice | Unique constraint; upsert last_seen |
| Two persons, user wants one | Explicit link returns 409; admin merge deferred |
| Admin merge | Out of scope for v1 — requires dual control + audit |

---

## Audit events (Authentik)

Every mutation emits:

- `person.created` / `person.suspended` / `person.deleted`
- `link.created` / `link.updated` / `link.deleted`
- `link.collision` (409 path)
- `profile.updated`

Payload includes `person_id`, `idp`, `external_sub`, `actor_person_id` or `actor_system`, `request_id`.

---

## Test cases (must pass before LedgerLens migration)

1. Login.gov first login → creates person + anchor link IAL2.
2. Same Login.gov sub again → resolves same person_id; no second person.
3. Firebase login alone → consumer person; cannot satisfy VeteransConnect IAL2 gate.
4. Firebase after Login.gov session + explicit link → one person, two links; IAL2 actions still require gov link as active session.
5. Two different persons, matching email, no explicit link → remain separate.
6. Explicit link with only email match and no second re-auth → rejected.
7. Delete person → cascades links, profile, grants; apps observe status or webhook.
