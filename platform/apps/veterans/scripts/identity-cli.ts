#!/usr/bin/env npx tsx
/**
 * Identity Broker CLI — discovery, claim normalize, Login.gov keypair guidance.
 *
 *   pnpm identity:discover okta|login_gov|id_me
 *   pnpm identity:simulate id_me|login_gov|okta
 *   pnpm identity:keypair
 *   pnpm identity -- help
 */
import fs from 'fs';
import path from 'path';
import { CentralizedIdentityBroker } from '../src/infra/identity-broker';
import type { ProviderType } from '../src/ports/identity';

// Load .env.local if present
const envLocalPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envLocalPath)) {
  const content = fs.readFileSync(envLocalPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (key && !process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const broker = new CentralizedIdentityBroker();
const command = process.argv[2] ?? 'help';
const arg = process.argv[3];

const PROVIDERS: ProviderType[] = ['okta', 'login_gov', 'id_me', 'authentik'];

function asProvider(raw: string | undefined, fallback: ProviderType): ProviderType {
  const p = (raw ?? fallback) as ProviderType;
  if (!PROVIDERS.includes(p)) {
    throw new Error(`Unknown provider "${raw}". Use: ${PROVIDERS.join(' | ')}`);
  }
  return p;
}

async function fetchDiscovery(provider: ProviderType) {
  const url = broker.getDiscoveryEndpoint(provider);
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    /* non-JSON */
  }
  return { url, status: res.status, ok: res.ok, json };
}

async function main() {
  switch (command) {
    case 'discover': {
      const provider = asProvider(arg, 'okta');
      console.log(`\n🔍 OIDC discovery — ${provider}`);
      const { url, status, ok, json } = await fetchDiscovery(provider);
      console.log(`URL:    ${url}`);
      console.log(`HTTP:   ${status} ${ok ? 'OK' : 'FAIL'}`);
      if (json) {
        console.log(`issuer: ${json.issuer ?? '(missing)'}`);
        console.log(`auth:   ${json.authorization_endpoint ?? '(missing)'}`);
        console.log(`token:  ${json.token_endpoint ?? '(missing)'}`);
        console.log(`jwks:   ${json.jwks_uri ?? '(missing)'}`);
        if (Array.isArray(json.acr_values_supported)) {
          console.log(`acr:    ${(json.acr_values_supported as string[]).slice(0, 4).join(', ')}…`);
        }
      } else {
        console.log('(no JSON body — check VPN / provider availability)');
      }
      console.log('');
      break;
    }

    case 'discover-all': {
      console.log('\n🔍 Probing all sandbox discovery documents…\n');
      for (const provider of ['okta', 'login_gov', 'id_me'] as ProviderType[]) {
        try {
          const { url, status, ok, json } = await fetchDiscovery(provider);
          const issuer = json?.issuer ?? '—';
          console.log(
            `${ok ? '✓' : '✗'} ${provider.padEnd(10)} HTTP ${status}  issuer=${issuer}\n    ${url}`
          );
        } catch (e) {
          console.log(`✗ ${provider.padEnd(10)} ${e instanceof Error ? e.message : e}`);
        }
      }
      console.log('');
      break;
    }

    case 'simulate-claim':
    case 'simulate': {
      const provider = asProvider(arg, 'id_me');
      const mockClaims: Record<string, unknown> =
        provider === 'login_gov'
          ? {
              sub: 'uuid_login_gov_12345',
              email: 'veteran.user@example.gov',
              acr: 'urn:acr.login.gov:verified-facial-match-required',
              aal: 'http://idmanagement.gov/ns/assurance/aal/2',
              verified_at: '2026-08-04T12:00:00Z',
            }
          : provider === 'id_me'
            ? {
                sub: 'idme_sub_98765',
                email: 'veteran.user@example.com',
                verified: true,
                military: true,
                groups: ['veteran', 'usmc_veteran'],
              }
            : {
                sub: 'okta_sub_55555',
                email: 'staff.user@osakaoaks.org',
                groups: ['vc-staff', 'vc-admin'],
                amr: ['mfa'],
              };

      const normalized = broker.normalizeClaims(provider, mockClaims);
      console.log(`\n🔄 Normalized claim — ${provider}`);
      console.log(JSON.stringify(normalized, null, 2));
      console.log('');
      break;
    }

    case 'generate-keypair':
    case 'keypair': {
      console.log(`\n🔑 Login.gov / private_key_jwt RSA keypair & X.509 Certificate Generator`);
      console.log(`
  openssl req -nodes -x509 -days 365 -newkey rsa:2048 -keyout private.pem -out public.crt

Upload public.crt to portal.int.identitysandbox.gov (Partner Portal).
Keep private.pem in LOGIN_GOV_PRIVATE_KEY secret store — never in client bundles.
`);
      break;
    }

    case 'logingov-yaml': {
      const kind = (arg ?? 'pass').toLowerCase();
      console.log(`\n📄 Login.gov sandbox IdV mock YAML (${kind})`);
      console.log(
        `Save as mock-id.yml — upload the SAME file to front, back, and selfie boxes.\n` +
          `Never enter real PII. Docs: https://developers.login.gov/testing/\n`
      );
      if (kind === 'fail' || kind === 'vendor') {
        console.log(`# first_name triggers: Bad=unverified | Fail=vendor down | Parse=parse error | Time=timeout
document:
  first_name: Fail
  last_name: Smith
  middle_name: Q
  address1: 1 Microsoft Way
  address2: Apt 3
  city: Bayside
  state: WA
  zipcode: '99237'
  dob: '1938-10-06'
  phone: +1 206-555-1212
  state_id_number: '123456789'
  state_id_type: drivers_license
  state_id_jurisdiction: 'WA'
  state_id_expiration: '2030-01-01'
  state_id_issued: '2020-01-01'
  issuing_country_code: 'US'
`);
      } else if (kind === 'mva') {
        console.log(`document:
  first_name: Susan
  last_name: Smith
  middle_name: Q
  address1: 1 Microsoft Way
  address2: Apt 3
  city: Bayside
  state: NY
  zipcode: '11364'
  dob: '1938-10-06'
  phone: +1 314-555-1212
  state_id_number: 'mvatimeout'
  state_id_type: 'drivers_license'
  state_id_jurisdiction: 'WA'
  state_id_expiration: '2030-01-01'
  state_id_issued: '2020-01-01'
  issuing_country_code: 'US'
`);
      } else {
        console.log(`document:
  first_name: Susan
  last_name: Smith
  middle_name: Q
  address1: 1 Microsoft Way
  address2: Apt 3
  city: Bayside
  state: NY
  zipcode: '11364'
  dob: '1938-10-06'
  phone: +1 314-555-1212
  state_id_number: '123456789'
  state_id_type: drivers_license
  state_id_jurisdiction: 'NY'
  state_id_expiration: '2030-01-01'
  state_id_issued: '2020-01-01'
  issuing_country_code: 'US'
doc_auth_result: Passed
portrait_match_results:
  FaceMatchResult: Pass
  FaceErrorMessage: 'Successful. Liveness: Live'
`);
      }
      console.log(`\nVariants: npm run identity:logingov-yaml -- pass|fail|mva`);
      console.log(
        `SSN sandbox: only 900-xx-xxxx / 666-xx-xxxx succeed; 000-00-0000 = vendor outage.`
      );
      console.log(`Phones: 703-555-5555 / 5888 / 5999 simulate failures.\n`);
      break;
    }

    case 'logingov-checklist': {
      console.log(`
📋 Login.gov Partner Portal checklist (VeteransConnect)

  Portal:     https://portal.int.identitysandbox.gov/
  Discovery:  https://idp.int.identitysandbox.gov/.well-known/openid-configuration
  Guide:      docs/LOGIN_GOV_INTEGRATION_2026.md

  [ ] Team created (.gov/.mil) + contractors added
  [ ] Configuration: OIDC private_key_jwt
  [ ] Redirect URI:  http://localhost:3003/api/auth/callback
  [ ] Failure URL:   http://localhost:3003/auth/failure-to-proof
  [ ] public.crt uploaded (npm run identity:keypair)
  [ ] LOGIN_GOV_CLIENT_ID + LOGIN_GOV_PRIVATE_KEY in .env.local
  [ ] ACR facial-match-required + AAL aal2 (defaults in code)
  [ ] npm run identity:discover -- login_gov → HTTP 200
  [ ] GET /api/auth/login-gov → 302 to idp.int.identitysandbox.gov

  Prod blocker: signed IAA listing this integration + ATO HTTPS domain.
`);
      break;
    }

    case 'okta-setup': {
      console.log(`
🏢 Okta setup — integrator-6797994 → login.osakaoaks.org

  Org (current):  https://integrator-6797994.okta.com
  Admin Console:  https://integrator-6797994-admin.okta.com
  Guide:          docs/OKTA_DEVELOPER_SETUP.md

1. Re-auth CLI (token expired → HTTP 401). Run in YOUR terminal (needs browser + TTY):
   $ okta login
   $ okta apps

2. Create OIDC web app:
   $ okta apps create --app-name VeteransConnect \\
       --redirect-uri http://localhost:3003/api/auth/okta/callback
   Or Admin → Applications → OIDC → Web Application

3. Groups vc-admin / vc-staff + Groups claim on default auth server
   Trusted Origin: http://localhost:3003 (CORS + Redirect)

4. .env.local (before custom domain):
   OKTA_DOMAIN=integrator-6797994.okta.com
   OKTA_ORG_URL=https://integrator-6797994.okta.com
   OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
   OKTA_CLIENT_ID=…
   OKTA_CLIENT_SECRET=…
   OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback

5. Custom domain login.osakaoaks.org (Admin, not CLI):
   Customizations → Brands → Domains — DNS already CNAMEs to
   integrator-6797994.customdomains.okta.com; confirm Active + TLS
   Gen3 Sign-in page → upload Osaka Oaks logotype → publish
   Security → API → Authorization Servers → default → Issuer =
   Custom URL (login.osakaoaks.org)  ← discovery currently still shows
   issuer=integrator-6797994.okta.com until this flips
   Then set OKTA_* hosts to login.osakaoaks.org

6. Verify:
   $ curl -sS https://login.osakaoaks.org/oauth2/default/.well-known/openid-configuration | jq .issuer
   $ OKTA_DOMAIN=login.osakaoaks.org npm run identity:discover -- okta
`);
      break;
    }

    case 'status': {
      console.log(`
🔐 Osaka Oaks identity status (this repo)

  Plane          Path                         IdP
  ─────────────  ───────────────────────────  ─────────────────────────
  Workforce      /api/auth/okta               Okta OIDC (broker candidate)
  Citizen        /api/auth/login-gov|id-me    Direct OIDC (ATO exception OK)
  Normalize API  GET/POST /api/identity/broker
  Profile SoR    PROFILE_SERVICE_URL          person_id after resolve

  This week: Okta Dev + ID.me sandbox (self-serve).
  Login.gov: agency IAA required — keep Cloud Function / BFF path when sponsor lands.
`);
      break;
    }

    default: {
      console.log(`
🔐 Identity Broker CLI

  pnpm identity:status
  pnpm identity:discover <okta|login_gov|id_me>
  pnpm identity:discover-all
  pnpm identity:simulate <okta|login_gov|id_me>
  pnpm identity:keypair
  pnpm identity:logingov-yaml [pass|fail|mva]
  pnpm identity:logingov-checklist
  pnpm identity:okta-setup

  (or: npm run identity:… — same scripts)

Docs: docs/OKTA_DEVELOPER_SETUP.md · docs/LOGIN_GOV_INTEGRATION_2026.md · docs/IDENTITY_BROKER_SETUP.md
`);
      break;
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
