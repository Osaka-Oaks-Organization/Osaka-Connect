# 📦 Multi-Carrier Shipping & Tracking Subsystem — USPS, FedEx & UPS Integration

Specification for integrating multi-carrier tracking REST APIs (USPS, FedEx, UPS) into both **Customer-Facing Public Tracking Pages** and **Organization Operations Consoles**.

---

## 🏛️ 1. Carrier API Technical Landscape

All three major carriers use REST APIs authenticated with **OAuth 2.0 Client Credentials**.

| Carrier   | Portal                | Production Endpoint   | Sandbox Endpoint         | Token TTL | Auth Scheme                                        | Tracking API Shape                                |
| --------- | --------------------- | --------------------- | ------------------------ | --------- | -------------------------------------------------- | ------------------------------------------------- |
| **USPS**  | `developers.usps.com` | `apis.usps.com`       | `apis-tem.usps.com`      | ~8 hours  | Bearer Token (`POST /oauth2/v3/token` JSON)        | `GET /tracking/v3/tracking/{id}?expand=DETAIL`    |
| **FedEx** | `developer.fedex.com` | `apis.fedex.com`      | `apis-sandbox.fedex.com` | ~60 mins  | Bearer Token (`POST /oauth/token` form-encoded)    | `POST /track/v1/trackingnumbers` (Batch up to 30) |
| **UPS**   | `developer.ups.com`   | `onlinetools.ups.com` | `wwwcie.ups.com`         | ~4 hours  | Basic Auth Token (`POST /security/v1/oauth/token`) | `GET /api/track/v1/details/{id}` (Req `transId`)  |

---

## ⚡ 2. Token Caching & Rate-Limit Strategy

- **Rate Limit Safeguard**: Requesting OAuth tokens per tracking call triggers HTTP `401 Unauthorized` / rate limiting (e.g., FedEx token endpoint is capped at 5 req/sec).
- **Redis TTL Caching**: Cache tokens in Redis/Memory at **80% of TTL**:
  - USPS: Cache token for ~6.4 hours
  - FedEx: Cache token for ~48 minutes
  - UPS: Cache token for ~3.2 hours
- **Tracking Result Caching**: Cache tracking status by tracking number for 5–15 minutes to reduce API quota consumption and ensure instant page loads for public users.

---

## 🔄 3. Event Normalization Architecture

Each carrier returns different payload shapes (`trackingEvents[]`, `scanEvents[]`, `activity[]`). Normalize all events into a unified domain schema:

```typescript
export type NormalizedStatus =
  'label_created' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'exception';

export type NormalizedTrackingEvent = {
  timestamp: string; // ISO 8601 string
  status: NormalizedStatus;
  statusSummary: string; // e.g. "Delivered, Front Desk"
  location: string; // e.g. "Austin, TX 78701"
  rawEventCode?: string;
};

export type NormalizedTrackingResult = {
  trackingNumber: string;
  carrier: 'usps' | 'fedex' | 'ups';
  status: NormalizedStatus;
  statusSummary: string;
  estimatedDelivery?: string;
  events: NormalizedTrackingEvent[];
  fetchedAt: string;
};
```

---

## 🎨 4. Dual UI Surface Architecture

### Surface 1: Customer-Facing Public Tracking Page (`/track/[id]`)

- **Goal**: Fast, mobile-first, anonymous, zero cognitive load, 508 accessibility compliant.
- **Security**: Carrier API keys/secrets never reach the client bundle; calls route through `/api/track/[id]`.
- **UI Structure**: Status header, ETA badge, accessible vertical timeline (`<ol>` with sequence semantics).

### Surface 2: Organization Operations Console (`/console/shipments`)

- **Goal**: High data density, keyboard-first, bulk actions, exception queue management.
- **UI Structure**: Resizable three-pane master-detail shell (`react-resizable-panels`), virtualized shipment table (`TanStack Table` + `TanStack Virtual`), exception filters (stuck in transit > 48h, delivery exception), and command palette (`cmdk`).

---

## 📜 5. USPS REST API v3 Integration Example

```typescript
// Token Fetching
const tokenRes = await fetch('https://apis.usps.com/oauth2/v3/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    client_id: process.env.USPS_CLIENT_ID,
    client_secret: process.env.USPS_CLIENT_SECRET,
    grant_type: 'client_credentials',
  }),
});
const { access_token } = await tokenRes.json();

// Tracking Lookup
const trackingRes = await fetch(
  `https://apis.usps.com/tracking/v3/tracking/${trackingNum}?expand=DETAIL`,
  {
    headers: { Authorization: `Bearer ${access_token}` },
  }
);
```

---

## Implemented in this app

Quick start: [CARRIER_TRACKING.md](./CARRIER_TRACKING.md).

| Piece                       | Location                          |
| --------------------------- | --------------------------------- |
| Normalized types            | `src/domain/shipping/types.ts`    |
| Token + result cache        | `src/infra/carriers/cache.ts`     |
| USPS / FedEx / UPS adapters | `src/infra/carriers/`             |
| BFF                         | `GET /api/track?tracking_number=` |
| Customer UI                 | `/track`, `/track/[id]`           |
| Org UI                      | `/staff/shipments`                |

Secrets never use `NEXT_PUBLIC_*`. Demo timelines when credentials are unset.
