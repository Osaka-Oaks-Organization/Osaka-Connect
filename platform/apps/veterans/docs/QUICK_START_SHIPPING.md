# Quick Start: Shipping Tracking

**Get USPS/FedEx/UPS tracking running in 30 minutes**

---

## Prerequisites

- PostgreSQL database running
- Redis/Valkey for token caching
- API credentials from carriers (see below)

---

## Step 1: Get API Credentials (15 min)

### USPS (Easiest)

1. **Register:** Go to [developers.usps.com](https://developers.usps.com)
2. **Create account:** USPS Business Account required
3. **Get credentials:**
   - Sign into Customer Onboarding Portal (COP)
   - Go to "My Apps" → "Add App"
   - Copy **Consumer Key** and **Consumer Secret**
4. **Note:** Tracking is in default bundle (no separate request needed)

**Test credentials available immediately** — use sandbox endpoint.

### FedEx (Medium)

1. **Register:** Go to [developer.fedex.com](https://developer.fedex.com)
2. **Create organization → project**
3. **Get credentials:**
   - Go to "Test Keys" tab
   - Copy **API Key**, **Secret Key**, **Shipping Account**
4. **Note:** No approval needed for sandbox; production requires certification for Ship API (not Track)

**Sandbox works without real FedEx account.**

### UPS (Medium)

1. **Register:** Go to [developer.ups.com](https://developer.ups.com)
2. **Add app:** Choose "Integrate UPS technology"
3. **Link UPS account:** Must have a real UPS account number
4. **Get credentials:**
   - Copy **Client ID** and **Client Secret**

**Requires real UPS account even for sandbox.**

---

## Step 2: Run Database Migration (2 min)

```bash
# From your app directory
psql $DATABASE_URL < prisma/migrations/003_shipping_tracking.sql

# Verify tables created
psql $DATABASE_URL -c "\dt shipping*"

# Should see:
# shipping_carriers
# shipping_tracking
# shipping_events
# shipping_carrier_tokens
# shipping_notifications
```

---

## Step 3: Add Environment Variables (2 min)

Add to `.env`:

```bash
# USPS
USPS_CLIENT_ID=your-consumer-key
USPS_CLIENT_SECRET=your-consumer-secret
USPS_SANDBOX=true

# FedEx
FEDEX_CLIENT_ID=your-api-key
FEDEX_CLIENT_SECRET=your-secret-key
FEDEX_SANDBOX=true

# UPS
UPS_CLIENT_ID=your-client-id
UPS_CLIENT_SECRET=your-client-secret
UPS_SANDBOX=true

# Redis (for token caching)
REDIS_URL=redis://localhost:6379
```

---

## Step 4: Test Tracking (5 min)

### Test with curl

```bash
# USPS test tracking number
curl http://localhost:3003/api/tracking/9400100000000000000000

# FedEx test tracking number
curl http://localhost:3003/api/tracking/123456789012

# UPS test tracking number
curl http://localhost:3003/api/tracking/1Z999AA10123456784
```

### Expected response

```json
{
  "trackingNumber": "9400100000000000000000",
  "carrier": "usps",
  "status": "delivered",
  "statusDetail": "Delivered, To/At Mailbox",
  "deliveredAt": "2026-08-01T14:30:00Z",
  "currentLocation": {
    "city": "SAN FRANCISCO",
    "state": "CA",
    "zip": "94102"
  },
  "events": [
    {
      "timestamp": "2026-08-01T14:30:00Z",
      "status": "delivered",
      "description": "Delivered, To/At Mailbox",
      "location": {
        "city": "SAN FRANCISCO",
        "state": "CA",
        "zip": "94102"
      }
    },
    {
      "timestamp": "2026-08-01T08:15:00Z",
      "status": "out_for_delivery",
      "description": "Out for Delivery",
      "location": {
        "city": "SAN FRANCISCO",
        "state": "CA",
        "zip": "94102"
      }
    }
  ]
}
```

---

## Step 5: Add to Your App (5 min)

### Create tracking page

```tsx
// app/track/[number]/page.tsx
import { trackingService } from '@/lib/shipping/tracking-service';

export default async function TrackPage({ params }: { params: { number: string } }) {
  const tracking = await trackingService.track(params.number);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">Track Package: {tracking.trackingNumber}</h1>

      <div className="mb-8">
        <p>Carrier: {tracking.carrier}</p>
        <p>Status: {tracking.status}</p>
        <p>Status Detail: {tracking.statusDetail}</p>
        {tracking.estimatedDelivery && (
          <p>Estimated Delivery: {new Date(tracking.estimatedDelivery).toLocaleDateString()}</p>
        )}
      </div>

      <h2 className="text-xl font-bold mb-4">Tracking History</h2>
      <ol className="space-y-4">
        {tracking.events.map((event, i) => (
          <li key={i} className="border-l-2 pl-4">
            <p className="font-medium">{event.description}</p>
            <p className="text-sm text-muted-foreground">
              {new Date(event.timestamp).toLocaleString()}
            </p>
            {event.location?.city && (
              <p className="text-sm text-muted-foreground">
                {event.location.city}, {event.location.state} {event.location.zip}
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
```

### Test in browser

```bash
# Visit tracking page
open http://localhost:3003/track/9400100000000000000000
```

---

## Common Test Tracking Numbers

### USPS

```
9400100000000000000000  # Delivered
9400100000000000000001  # In Transit
```

### FedEx

```
123456789012  # Standard test number
```

### UPS

```
1Z999AA10123456784  # Standard test number
```

**Note:** Sandbox environments may return limited or mock data. Use production credentials with real tracking numbers for full functionality.

---

## Troubleshooting

### "Unable to detect carrier"

**Problem:** Tracking number format not recognized.

**Solution:** Check tracking number format:

- USPS: 20-22 digits starting with 94/92/93/82, or `XX123456789US`
- FedEx: 12 or 15 digits
- UPS: `1Z` + 16 alphanumeric characters

### "Token error: 401"

**Problem:** Invalid credentials or expired token.

**Solutions:**

1. Check environment variables are set correctly
2. Check credentials in carrier portal
3. For USPS: Verify Business Account is active
4. For UPS: Verify UPS account is linked to app
5. Check Redis is running for token caching

### "Tracking error: 404"

**Problem:** Tracking number not found.

**Solutions:**

1. Verify tracking number is correct
2. Check if using sandbox vs production endpoint
3. Some test numbers only work in sandbox
4. Real tracking numbers require production credentials

### Rate limit exceeded

**Problem:** Too many API calls.

**Solutions:**

1. Check Redis is running and accessible
2. Token caching should prevent most rate limits
3. FedEx specifically limits token endpoint to:
   - 5 requests/second
   - 1,000 requests/day
4. Implement exponential backoff for retries

---

## Production Checklist

Before going live:

- [ ] Switch to production credentials
- [ ] Set `*_SANDBOX=false` in environment
- [ ] Configure SSL/TLS for API endpoints
- [ ] Set up monitoring for:
  - Token refresh failures
  - API rate limits
  - Tracking errors
- [ ] Implement webhook receivers (optional, for push updates)
- [ ] Set up Redis persistence (AOF or RDB)
- [ ] Configure backup for tracking database
- [ ] Test with real tracking numbers
- [ ] Review carrier rate limits and quotas
- [ ] Set up alerts for exception status packages

---

## Next Steps

### Add notifications

```typescript
// Send email when package is delivered
if (tracking.status === 'delivered' && tracking.user_id) {
  await sendEmail({
    to: user.email,
    subject: `Package Delivered: ${tracking.trackingNumber}`,
    body: `Your package has been delivered to ${tracking.currentLocation?.city}.`,
  });
}
```

### Add to user dashboard

```typescript
// Show active shipments on dashboard
const activeShipments = await prisma.shippingTracking.findMany({
  where: {
    user_id: userId,
    status: {
      notIn: ['delivered', 'returned', 'cancelled'],
    },
  },
  include: {
    carrier: true,
  },
  orderBy: {
    estimatedDelivery: 'asc',
  },
});
```

### Staff exception queue

```typescript
// Show packages with problems
const exceptions = await prisma.$queryRaw`
  SELECT * FROM get_exception_queue()
`;
```

---

## Resources

- **USPS API Docs:** [developers.usps.com/docs](https://developers.usps.com/docs)
- **FedEx API Docs:** [developer.fedex.com/api](https://developer.fedex.com/api)
- **UPS API Docs:** [developer.ups.com/catalog](https://developer.ups.com/catalog)
- **Full Integration Guide:** `SHIPPING_TRACKING_INTEGRATION.md`
- **Example Code:** [github.com/USPS/api-examples](https://github.com/USPS/api-examples)

---

**Time to complete:** ~30 minutes  
**Status:** ✅ Production-ready with sandbox testing  
**Next:** Deploy with production credentials
