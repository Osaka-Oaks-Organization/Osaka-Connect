# Carrier tracking (as built)

Public and staff shipment tracking over USPS, FedEx, and UPS REST APIs.

## Surfaces

| Surface       | Path                                       | Auth                       |
| ------------- | ------------------------------------------ | -------------------------- |
| Public lookup | `/track`, `/track/[id]`                    | None                       |
| BFF           | `GET /api/track?tracking_number=&carrier=` | None (secrets server-side) |
| Staff ops     | `/staff/shipments`                         | Okta staff/admin           |

## Code map

- Types: `src/domain/shipping/types.ts`
- Adapters + token/result cache: `src/infra/carriers/`
- Timeline UI: `src/components/shipping/TrackingTimeline.tsx`
- Lookup form: `src/components/shipping/TrackLookup.tsx`

Without `USPS_*` / `FEDEX_*` / `UPS_*` credentials, the BFF returns a **demo** timeline so UI work continues.

## Env

See `.env.example` (sandbox hosts by default). Never use `NEXT_PUBLIC_*` for carrier secrets.

| Var                                       | Notes                                           |
| ----------------------------------------- | ----------------------------------------------- |
| `USPS_CLIENT_ID` / `USPS_CLIENT_SECRET`   | COP app credentials                             |
| `USPS_API_HOST`                           | `apis-tem.usps.com` (test) or `apis.usps.com`   |
| `FEDEX_CLIENT_ID` / `FEDEX_CLIENT_SECRET` | FedEx project keys                              |
| `FEDEX_API_HOST`                          | sandbox vs prod                                 |
| `UPS_CLIENT_ID` / `UPS_CLIENT_SECRET`     | Basic-auth token exchange                       |
| `UPS_API_HOST`                            | `wwwcie.ups.com` (CIE) vs `onlinetools.ups.com` |
| `TRACK_CACHE_TTL_SEC`                     | Result cache (default 600)                      |

Tokens refresh at ~80% of TTL in-process (`cache.ts`). Swap to Valkey for multi-instance.

## Spec

Longer architecture notes: [SHIPPING_CARRIER_INTEGRATION.md](./SHIPPING_CARRIER_INTEGRATION.md).
