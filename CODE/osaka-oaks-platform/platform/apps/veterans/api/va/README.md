# VA API sandbox (Track B)

Helpers for the VA Lighthouse sandbox. Implementation: [`sandbox.ts`](./sandbox.ts).

## Base URL

[https://sandbox-api.va.gov](https://sandbox-api.va.gov)

## Rules

* Store client IDs and API keys in a secrets manager — never commit them.
* VA access tokens are **not** VeteransConnect session identity.

## Priority APIs

* Veteran Confirmation (API key)
* Benefits Claims (OAuth ACG)
* Veteran Service History & Eligibility (OAuth ACG)

## Auth notes

* OAuth: redirect to `sandbox-api.va.gov/oauth2/<api>/v1/authorization`
* User picks Login.gov or ID.me with VA sandbox test users (not your RP)
* Exchange code for a Bearer token, then call VA resource APIs
* API-key APIs: server-side `apikey` header only — never expose to the browser
