# VA API Client Library

Unified client for VA Lighthouse APIs (sandbox + production). **Track B** — separate from Login.gov app login (Track A) and Profile Service.

## Security

- Store client IDs, secrets, and API keys in 1Password / deployment env only.
- **Never commit credentials.** If keys appeared in chat or git history, rotate them at [developer.va.gov](https://developer.va.gov/).
- Env name examples: `VA_OAUTH_CLIENT_ID_BENEFITS_CLAIMS`, `VA_API_KEY_VETERAN_CONFIRMATION`.

## Auth modes

| Mode | Use for |
|---|---|
| **Authorization Code Grant (+ PKCE)** | Benefits Claims, Service History, Appeals, Direct Deposit, etc. — user consents; Login.gov/ID.me appear on VA’s page with **VA sandbox test users** |
| **API key** | Veteran Confirmation, Forms, Facilities, Address Validation, Intake (server-side only) |

Sandbox host: `https://sandbox-api.va.gov`

## Architecture

```
Login.gov/ID.me (your RP) → Profile Service (person_id)
                                    │
App BFF ── VA OAuth / API key ──► sandbox-api.va.gov
         (keyed by person_id in your DB; never treat VA token as app identity)
```

## Usage

```typescript
import { BenefitsClaimsService, VAApiKeyClient } from '@platform/va-api';

// OAuth-backed service — tokens from user ACG flow
const claims = new BenefitsClaimsService({ /* from env */ });

// API key — confirmation
const keys = new VAApiKeyClient({
  baseUrl: process.env.VA_SANDBOX_BASE_URL!,
  apiKey: process.env.VA_API_KEY_VETERAN_CONFIRMATION!,
});
```

## Related

- Profile Service: `services/profile` (ADR-0004)
- Federal login helpers: `@platform/auth-federal`
- App env templates: `apps/veterans/.env.example`, `apps/ledgerlens/.env.example`
