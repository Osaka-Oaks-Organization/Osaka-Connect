# Okta Developer CLI & custom domain (`login.osakaoaks.org`)

Workforce IdP for VeteransConnect. Companion: [IDENTITY_BROKER_SETUP.md](./IDENTITY_BROKER_SETUP.md).

| Item                          | Value                                            |
| ----------------------------- | ------------------------------------------------ |
| Integrator org (API / Admin)  | `https://integrator-6797994.okta.com`            |
| Branded sign-in host (target) | `https://login.osakaoaks.org`                    |
| App callback                  | `http://localhost:3003/api/auth/okta/callback`   |
| Groups                        | `vc-admin`, `vc-staff` → ID token `groups` claim |

Official guides: [Customize domain](https://developer.okta.com/docs/guides/custom-url-domain/main/) · [Web redirect sign-in](https://developer.okta.com/docs/guides/sign-into-web-app-redirect/nodeexpress/main/) · [Groups claim](https://developer.okta.com/docs/guides/customize-tokens-groups-claim/main/).

> **Note:** Okta’s older Developer CLI is still useful for login/apps create, but management is primarily Admin Console + API. Prefer scoped OAuth tokens for API work long-term.

---

## 1. Re-authenticate the Okta CLI

**⚠️ IMPORTANT:** Okta API tokens expire after **30 days of inactivity**. If you get `HTTP 401 E0000011 "Invalid token provided"`, your token is stale.

### Fresh Token Required

**If CLI auth fails:**

1. **Admin Console → Security → API → Tokens → Create Token**
2. Copy token **immediately** (shown only once)
3. Run `okta login` and paste the new token

**Detailed fix guide:** See `docs/OKTA_CLI_TOKEN_REFRESH.md` for complete troubleshooting.

### Quick Re-auth

```bash
# Interactive — opens browser / device flow
okta login

# When prompted:
# Okta Org URL: https://integrator-6797994.okta.com
# Okta API token: [paste fresh token from Admin Console]
# Overwrite ~/.okta/okta.yaml? YES

# Verify token works
curl -H "Authorization: SSWS YOUR_TOKEN" \
  https://integrator-6797994.okta.com/api/v1/users/me | jq .status
# Should return: "ACTIVE"
```

**Note:** `okta apps list` is **not a real command**. Use `okta apps create`, `okta apps delete`, or the Admin Console.

---

## 2. Custom domain `login.osakaoaks.org`

### DNS (osakaoaks.org registrar)

Okta’s wizard shows the **exact** records. Typical pattern:

| Type    | Host                                              | Target / value                                                                        |
| ------- | ------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `CNAME` | `login`                                           | `{yourOrg}.customdomains.okta.com` (e.g. `integrator-6797994.customdomains.okta.com`) |
| `TXT`   | `_oktaverification.login` (or as shown in wizard) | Okta verification string                                                              |
| `TXT`   | `_acme-challenge.login` (Okta-managed cert)       | ACME challenge from wizard                                                            |

**Current check:** `login.osakaoaks.org` already CNAMEs to `integrator-6797994.customdomains.okta.com` — finish verification + cert in Admin Console if HTTPS discovery still fails.

Do **not** put a CNAME on the zone apex (`osakaoaks.org`); only the `login` subdomain.

### Admin Console

1. **Customizations → Brands** → select (or create) brand → **Domains** → **Add domain**
2. Enter `login.osakaoaks.org`
3. Choose **Okta-managed** certificate (Let's Encrypt) unless you must bring your own TLS
4. Add DNS records Okta displays → **Verify**
5. Wait for TLS provision (minutes to hours after DNS propagates)

After the custom domain is **Active**:

- Hosted sign-in: `https://login.osakaoaks.org`
- Org Admin / API host usually remains `https://integrator-6797994.okta.com`
- Set OIDC app **Issuer** / **Issuer mode** to use the custom domain (or Dynamic issuer for multibrand)

Update `.env.local` when live:

```bash
OKTA_DOMAIN=login.osakaoaks.org
OKTA_ORG_URL=https://login.osakaoaks.org
OKTA_ISSUER=https://login.osakaoaks.org/oauth2/default
OKTA_CLIENT_ID=…
OKTA_CLIENT_SECRET=…
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
```

Until the custom domain is verified, keep using `integrator-6797994.okta.com` in env so local auth still works.

```bash
OKTA_DOMAIN=integrator-6797994.okta.com
OKTA_ORG_URL=https://integrator-6797994.okta.com
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
```

Verify discovery:

```bash
curl -sS 'https://login.osakaoaks.org/oauth2/default/.well-known/openid-configuration' | jq .issuer
# or until custom domain is ready:
curl -sS 'https://integrator-6797994.okta.com/oauth2/default/.well-known/openid-configuration' | jq .issuer

OKTA_DOMAIN=login.osakaoaks.org npm run identity:discover -- okta
```

---

## 3. Gen3 Sign-In Widget & logotype

Requires the brand mapped to the custom domain (preview is limited without a domain).

1. **Customizations → Brands → [brand] → Pages → Sign-in page** (Gen3)
2. Upload **Osaka Oaks** logo (transparent PNG/SVG; ~60px height)
3. Colors (align with site sky credentials strip):
   - Primary: `#0284c7`
   - Background / text: keep WCAG AA contrast
4. Optional: customize error pages + email templates on the same brand
5. Publish

If you customize HTML/CSS/JS on hosted pages, review **CSP** for the custom domain ([Okta CSP guide](https://developer.okta.com/docs/guides/custom-url-domain/main/)).

---

## 4. Trusted origins + OIDC web app

### Trusted Origins

**Security → API → Trusted Origins → Add Origin**

| Name         | Origin                                                 | CORS | Redirect |
| ------------ | ------------------------------------------------------ | ---- | -------- |
| Local VC     | `http://localhost:3003`                                | ✓    | ✓        |
| Prod (later) | `https://veteransconnect.osakaoaks.org` (or your host) | ✓    | ✓        |

### Application

**Applications → Create App Integration → OIDC → Web Application**

- Name: `VeteransConnect`
- Sign-in redirect: `http://localhost:3003/api/auth/okta/callback`
- Sign-out redirect: `http://localhost:3003/`
- Assignments: groups `Everyone` (or restrict later)
- Create groups **`vc-admin`**, **`vc-staff`**
- **Sign On → OpenID Connect ID Token**: add **Groups** claim (filter: matches regex `.*` or include `vc-.*`)

CLI alternative (after `okta login`):

**⚠️ CLI has rough edges with multi-line URIs — Admin Console UI is more reliable.**

If using CLI, URIs **must be comma-separated on ONE line**:

```bash
okta apps create \
  --app-name veterans \
  --redirect-uri "http://localhost:3003/api/auth/okta/callback,http://localhost:5173/login/callback,https://veteranconnect.vercel.app/login/callback" \
  --post-logout-redirect-uri "http://localhost:3003,http://localhost:5173,https://veteransconnect.vercel.app"
```

**If you pasted URIs on separate lines previously:** The CLI silently corrupted them. Delete the app and recreate via Admin Console UI.

Copy Client ID / Secret into `.env.local` (never `NEXT_PUBLIC_*`).

---

## 5. App verification

```bash
npm run identity:okta-setup
npm run identity:discover -- okta
npm run identity:simulate -- okta
# With ALLOW_DEV_AUTH or real Okta:
open http://localhost:3003/api/auth/okta
```

---

## Troubleshooting

| Symptom                      | Fix                                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| CLI `E0000011` Invalid token | `okta login --org-url https://integrator-6797994.okta.com`                                     |
| Custom domain verify fails   | Dig TXT/CNAME; wait for DNS; match Okta wizard **exactly** (host vs FQDN differs by registrar) |
| Branding not visible         | Brand must be mapped to an **Active** custom domain                                            |
| 400 redirect_uri mismatch    | Exact match in app + Trusted Origins                                                           |
| Groups missing in session    | ID token Groups claim + assign user to `vc-staff` / `vc-admin`                                 |

---

## References

- [developer.okta.com/docs/guides/custom-url-domain](https://developer.okta.com/docs/guides/custom-url-domain/main/)
- [Sign users in (web redirect)](https://developer.okta.com/docs/guides/sign-into-web-app-redirect/nodejs/main/)
- Org Admin: `https://integrator-6797994-admin.okta.com` (typical Integrator admin host)
