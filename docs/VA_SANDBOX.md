# VA API Platform sandbox (Track B)

This is **not** Login.gov RP registration. Login.gov appears during VA’s OAuth
consent as the user’s IdP for **test accounts** from your VA welcome email.

## Docs

- https://developer.va.gov/
- Benefits Claims ACG / test users on developer.va.gov
- Veteran Service History & Eligibility authorization-code docs
- Sandbox host: `https://sandbox-api.va.gov`

## Split from Profile Service

| Concern | System |
|---|---|
| App session / `person_id` | Login.gov or ID.me **your RP** → Profile Service |
| Claims / confirmation / history | VA OAuth or API keys (this track) |

Never use a VA access token as the app’s primary identity.

## VeteransConnect priority

1. Veteran Confirmation (API key)
2. Benefits Claims (OAuth)
3. Veteran Service History & Eligibility (OAuth)

## LedgerLens priority

1. Benefits Claims (read)
2. Direct Deposit Management (if in scope)
3. VA Letter Generator (if in scope)

## Secrets

Put client IDs and API keys in 1Password / deployment env only.  
If keys were pasted into chat, rotate API keys at developer.va.gov.
