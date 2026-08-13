# Login.gov integration — VeteransConnect (2026)

Official guide: [developers.login.gov](https://developers.login.gov).  
Runtime setup: [IDENTITY_BROKER_SETUP.md](./IDENTITY_BROKER_SETUP.md) · hands-on: [IDENTITY_BROKER_QUICKSTART.md](./IDENTITY_BROKER_QUICKSTART.md).

**Locked for this app:** citizen plane = Login.gov and/or ID.me at **IAL2** (facial-match ACR). Workforce = Okta. Do not replace citizen IdPs with Keycloak ([PLATFORM_STACK_LOCK.md](./PLATFORM_STACK_LOCK.md)).

---

## VeteransConnect as-built

| Item                     | Value                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| Protocol                 | **OIDC** (prefer over SAML) · Authorization Code + **PKCE** · **private_key_jwt** for token exchange |
| Start login              | `GET /api/auth/login-gov`                                                                            |
| Callback                 | `GET /api/auth/callback`                                                                             |
| Default ACR              | `urn:acr.login.gov:verified-facial-match-required` (NIST IAL2)                                       |
| Default AAL              | `http://idmanagement.gov/ns/assurance/aal/2`                                                         |
| Scopes                   | `openid email profile:name profile:verified_at`                                                      |
| Discovery (sandbox)      | `https://idp.int.identitysandbox.gov/.well-known/openid-configuration`                               |
| Discovery (prod)         | `https://secure.login.gov/.well-known/openid-configuration`                                          |
| Partner Portal (sandbox) | [portal.int.identitysandbox.gov](https://portal.int.identitysandbox.gov/)                            |
| Code                     | `src/lib/auth-federal.ts`, `src/infra/oidc.ts`, `app/api/auth/login-gov`                             |

```bash
npm run identity:discover -- login_gov
npm run identity:keypair          # openssl → private.pem + public.crt
npm run identity:logingov-yaml    # sandbox IdV mock YAML (pass|fail|mva)
npm run identity:logingov-checklist
npm run identity:simulate -- login_gov
```

---

## Integration checklist (Partner Portal)

Information you need before registering an application:

1. **IAA application name** (production) — must appear on a signed Interagency Agreement
2. **Public-facing friendly name** (shown to users on Login.gov)
3. **Protocol** — OIDC (`private_key_jwt` for this web app; PKCE also used on authorize)
4. **Service level** — Identity Verification with **facial-match-required** for VC IAL2 floor
5. **Attribute scopes** — at minimum `openid`, `email`, `profile:verified_at` (avoid requesting SSN unless required and approved)
6. **AAL** — default MFA or strict AAL2 (we request AAL2)
7. **Agency logo** (production required)
8. **Public/private key pair** — upload `public.crt`; keep `private.pem` in `LOGIN_GOV_PRIVATE_KEY`
9. Optional custom sign-in / sign-up / forgot-password help text
10. **Failure to Proof URL** (required for IdV) — `http://localhost:3003/auth/failure-to-proof` (sandbox) / HTTPS prod equivalent
11. **Cancel URL** (optional) — `http://localhost:3003/`
12. **Redirect URI** — `http://localhost:3003/api/auth/callback`

### Sandbox access

| Who                          | How                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| `.gov` / `.mil` email        | Self-serve at Partner Portal                                                          |
| Contractor                   | Agency partner adds you to a **Team** (Login.gov will not create contractor accounts) |
| State / local without `.gov` | Partner Support ticket                                                                |

Sandbox account ≠ production Login.gov account. Portal: `https://portal.int.identitysandbox.gov/` → Sign in with Login.gov → create Team → Configurations → Create configuration.

### Local env (`.env.local`)

Without Partner Portal credentials, leave `LOGIN_GOV_CLIENT_ID` empty and set
`ALLOW_DEV_AUTH=true` — `GET /api/auth/login-gov` redirects to `/api/auth/dev-login`
(local session only; never enabled in production).

```bash
ALLOW_DEV_AUTH=true
LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect:sp:osakaoaks-veteransconnect
LOGIN_GOV_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----
…
-----END PRIVATE KEY-----"
LOGIN_GOV_REDIRECT_URI=http://localhost:3003/api/auth/callback
# Optional overrides:
# LOGIN_GOV_ACR=facial-match-required   # auth-only | verified | facial-match-required | facial-match-preferred
# LOGIN_GOV_AAL=aal2                    # default | aal2 | phishing_resistant | hspd12
# LOGIN_GOV_SCOPES=openid email profile:name profile:verified_at
# LOGIN_GOV_ISSUER=https://idp.int.identitysandbox.gov
```

Generate keys:

```bash
npm run identity:keypair
# equivalent:
openssl req -nodes -x509 -days 365 -newkey rsa:2048 -keyout private.pem -out public.crt
```

Upload **only** `public.crt` to the Partner Portal. Put PEM private key in secrets — never `NEXT_PUBLIC_*`.

---

## Service levels (ACR) — 2026

| URN                                                 | Meaning                      | NIST IAL2?  |
| --------------------------------------------------- | ---------------------------- | ----------- |
| `urn:acr.login.gov:auth-only`                       | Email + password + MFA       | No          |
| `urn:acr.login.gov:verified`                        | IdV **without** facial match | **No**      |
| `urn:acr.login.gov:verified-facial-match-required`  | Facial match for all         | **Yes**     |
| `urn:acr.login.gov:verified-facial-match-preferred` | Facial for new users         | Conditional |

VeteransConnect defaults to **facial-match-required**. Do not treat `verified` alone as IAL2 in floor checks.

ACR + AAL are sent together as space-separated values in the OIDC `acr_values` query parameter.

### Authentication assurance (AAL)

| URN                                                        | Behavior                                        |
| ---------------------------------------------------------- | ----------------------------------------------- |
| `urn:gov:gsa:ac:classes:sp:PasswordProtectedTransport:duo` | Default MFA (30-day remembered device possible) |
| `http://idmanagement.gov/ns/assurance/aal/2`               | Strict AAL2 every time                          |
| `…/aal/2?phishing_resistant=true`                          | Security key / WebAuthn / PIV                   |
| `…/aal/2?hspd12=true`                                      | PIV/CAC only                                    |

---

## User flow (OIDC)

1. User hits `/api/auth/login-gov` → redirect to Login.gov authorize with ACR + PKCE
2. New users create an account at the requested assurance; returning users authenticate
3. User consents to share attributes with your SP
4. Callback `/api/auth/callback` → token (`private_key_jwt`) → map claims → Profile `/v1/resolve` → session(`person_id`)
5. App authorization (roles) is **ours** (Postgres RBAC) — Login.gov only authenticates / proofs

Unsupported: OIDC **implicit** flow, `client_secret` as the preferred Login.gov web method (use private_key_jwt).

---

## Attributes (OIDC scopes)

Request only what you need. VC default avoids SSN / address / phone unless a sponsor requires them.

| Need                        | Scope / claim                                             |
| --------------------------- | --------------------------------------------------------- |
| Stable user id              | `sub` (always)                                            |
| Email                       | `email`                                                   |
| Name                        | `profile` or `profile:name` → `given_name`, `family_name` |
| Proofing time               | `profile:verified_at` → `verified_at`                     |
| Address / phone / DOB / SSN | dedicated scopes — PII; store carefully or not at all     |

---

## Sandbox IdV testing

- Never enter real PII in sandbox
- SSN must start with `900` or `666` to “pass”; other prefixes fail; `000-00-0000` simulates vendor outage
- Upload the same mock YAML to front / back / selfie boxes (`npm run identity:logingov-yaml`)
- Facial match selfie needs a real face; ID photo can be any DL-shaped card
- In-person path auto-verifies in sandbox after barcode (no USPS visit)

Do **not** load-test the shared sandbox — mock Login.gov in your load tests.

---

## UX requirements

- Clear Sign in / Sign out with Login.gov
- Link to Login.gov Help Center (not the phone number)
- **Cancel URL** and **Failure to Proof URL** for IdV
- Agency logo in portal (production)

---

## Production (after IAA)

1. Signed IAA listing this integration (GTC-Order-Mod / 7600A–B)
2. Separate Partner Portal configuration marked Ready for Production
3. ATO environment; HTTPS redirect URIs on `.gov` / `.mil` / dedicated `.com`
4. Logo + public cert (2048-bit, 1–3 year expiry, positive serial ≥16 chars)
5. Failure to Proof URL
6. Point app at `https://secure.login.gov` (same paths as sandbox)
7. Submit launch via Partner Support — often ~2 weeks; deployments Tue/Thu

Certificate rotation on **our** SP key: upload new cert → wait for Login.gov deploy → switch private key → remove old cert (up to 2 weeks).

### SAML note

Prefer OIDC. If a broker forces SAML, use **2026** endpoints (`/api/saml/auth2026`, `metadata2026.xml`). Annual IdP cert rotation each spring — prefer metadata URL over hard-coded IdP certs. VC does not implement SAML natively.

---

## Security Event Tokens (RISC) — optional later

Login.gov can push account-disabled / password-reset / etc. to a `push_notification_url`, and RPs can POST fraud SETs to `/api/risc/security_events`. Not required for VC MVP; configure when ATO / IAA asks for continuous monitoring.

---

## References

- [Login.gov developers](https://developers.login.gov)
- [OIDC guide](https://developers.login.gov/oidc/)
- [Sandbox / testing](https://developers.login.gov/testing/)
- [Production](https://developers.login.gov/production/)
- Example client: [identity-oidc-sinatra](https://github.com/18F/identity-oidc-sinatra)
