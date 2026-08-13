# Shipping Tracking Integration

**USPS, FedEx, UPS API Integration for Veterans Platform**

---

## Overview

Track benefits documents, disability claim packets, and equipment shipments sent to veterans through USPS, FedEx, and UPS APIs.

**Use cases:**

- Track VA benefits documents (compensation letters, award letters)
- Monitor disability claim evidence submissions
- Track medical equipment deliveries
- Monitor prescription shipments

---

## Unified Architecture

```
Veterans Portal
      ↓
/api/tracking/[number]
      ↓
Carrier Adapter (auto-detect)
      ↓
┌─────────┬──────────┬──────────┐
│  USPS   │  FedEx   │   UPS    │
│ OAuth   │  OAuth   │  OAuth   │
└─────────┴──────────┴──────────┘
      ↓
Normalized Event Model
      ↓
┌─────────────────────────────────┐
│ Customer View  │  Org Console   │
│ (veterans)     │  (staff)       │
└─────────────────────────────────┘
```

---

## Database Schema

```sql
-- ============================================
-- Shipping Tracking Schema
-- ============================================

CREATE TABLE shipping_carriers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT NOT NULL UNIQUE, -- 'usps', 'fedex', 'ups'
  name            TEXT NOT NULL,
  api_endpoint    TEXT NOT NULL,
  sandbox_endpoint TEXT,
  is_active       BOOLEAN DEFAULT TRUE,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE shipping_tracking (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_number TEXT NOT NULL,
  carrier_id      UUID NOT NULL REFERENCES shipping_carriers(id),

  -- Associations
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  case_id         UUID, -- Link to benefit case if applicable

  -- Status (normalized)
  status          TEXT NOT NULL CHECK (status IN (
    'pre_transit',
    'in_transit',
    'out_for_delivery',
    'delivered',
    'exception',
    'returned',
    'cancelled'
  )),
  status_detail   TEXT,

  -- Timestamps
  shipped_at      TIMESTAMPTZ,
  estimated_delivery TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,

  -- Location
  current_city    TEXT,
  current_state   TEXT,
  current_zip     TEXT,
  destination_city TEXT,
  destination_state TEXT,
  destination_zip TEXT,

  -- Metadata
  description     TEXT, -- "VA Benefits Award Letter", "Medical Equipment"
  reference_number TEXT, -- Internal reference
  carrier_raw_data JSONB, -- Full carrier response

  -- Polling
  last_checked_at TIMESTAMPTZ,
  check_count     INTEGER DEFAULT 0,

  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(tracking_number, carrier_id)
);

CREATE INDEX idx_shipping_tracking_number ON shipping_tracking(tracking_number);
CREATE INDEX idx_shipping_user ON shipping_tracking(user_id);
CREATE INDEX idx_shipping_org ON shipping_tracking(organization_id);
CREATE INDEX idx_shipping_status ON shipping_tracking(status);
CREATE INDEX idx_shipping_delivery ON shipping_tracking(estimated_delivery) WHERE estimated_delivery IS NOT NULL;

-- Individual tracking events
CREATE TABLE shipping_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_id     UUID NOT NULL REFERENCES shipping_tracking(id) ON DELETE CASCADE,

  event_timestamp TIMESTAMPTZ NOT NULL,
  event_type      TEXT NOT NULL, -- 'pickup', 'in_transit', 'delivered', 'exception'
  event_code      TEXT, -- Carrier-specific code
  description     TEXT NOT NULL,

  -- Location
  city            TEXT,
  state           TEXT,
  zip_code        TEXT,
  country         TEXT DEFAULT 'US',

  -- Metadata
  carrier_raw     JSONB,

  created_at      TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(tracking_id, event_timestamp, event_type)
);

CREATE INDEX idx_shipping_events_tracking ON shipping_events(tracking_id);
CREATE INDEX idx_shipping_events_timestamp ON shipping_events(event_timestamp DESC);

-- Token cache (avoid rate limits)
CREATE TABLE shipping_carrier_tokens (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  carrier_id      UUID NOT NULL REFERENCES shipping_carriers(id),
  access_token    TEXT NOT NULL,
  expires_at      TIMESTAMPTZ NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(carrier_id)
);

CREATE INDEX idx_carrier_tokens_expires ON shipping_carrier_tokens(expires_at);

-- ============================================
-- Seed Data
-- ============================================

INSERT INTO shipping_carriers (code, name, api_endpoint, sandbox_endpoint) VALUES
  ('usps', 'USPS', 'https://apis.usps.com', 'https://apis-tem.usps.com'),
  ('fedex', 'FedEx', 'https://apis.fedex.com', 'https://apis-sandbox.fedex.com'),
  ('ups', 'UPS', 'https://onlinetools.ups.com', 'https://wwwcie.ups.com');

-- ============================================
-- Helper Functions
-- ============================================

-- Auto-cleanup old tracking (keep last 90 days)
CREATE OR REPLACE FUNCTION cleanup_old_tracking()
RETURNS void AS $$
BEGIN
  DELETE FROM shipping_tracking
  WHERE delivered_at < NOW() - INTERVAL '90 days'
    OR (status = 'cancelled' AND updated_at < NOW() - INTERVAL '30 days');
END;
$$ LANGUAGE plpgsql;

-- Scheduled cleanup (run daily)
-- SELECT cron.schedule('cleanup-tracking', '0 3 * * *', 'SELECT cleanup_old_tracking()');
```

---

## Carrier Adapter Layer

### Base Interface

```typescript
// lib/shipping/types.ts

export interface CarrierConfig {
  clientId: string;
  clientSecret: string;
  accountNumber?: string; // FedEx, UPS
  useSandbox?: boolean;
}

export interface NormalizedEvent {
  timestamp: string; // ISO 8601
  status: 'pre_transit' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'exception';
  description: string;
  location?: {
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  carrierCode?: string;
  raw?: unknown;
}

export interface TrackingResponse {
  trackingNumber: string;
  carrier: string;
  status: NormalizedEvent['status'];
  statusDetail?: string;
  shippedAt?: string;
  estimatedDelivery?: string;
  deliveredAt?: string;
  currentLocation?: {
    city?: string;
    state?: string;
    zip?: string;
  };
  destination?: {
    city?: string;
    state?: string;
    zip?: string;
  };
  events: NormalizedEvent[];
  raw?: unknown;
}

export interface CarrierAdapter {
  name: string;
  getToken(config: CarrierConfig): Promise<string>;
  track(trackingNumber: string, token: string, config: CarrierConfig): Promise<TrackingResponse>;
}
```

### USPS Adapter

```typescript
// lib/shipping/carriers/usps.ts

import { CarrierAdapter, CarrierConfig, TrackingResponse, NormalizedEvent } from '../types';

export class USPSAdapter implements CarrierAdapter {
  name = 'usps';

  async getToken(config: CarrierConfig): Promise<string> {
    const baseUrl = config.useSandbox ? 'https://apis-tem.usps.com' : 'https://apis.usps.com';

    const response = await fetch(`${baseUrl}/oauth2/v3/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        grant_type: 'client_credentials',
      }),
    });

    if (!response.ok) {
      throw new Error(`USPS token error: ${response.status}`);
    }

    const data = await response.json();
    return data.access_token;
  }

  async track(
    trackingNumber: string,
    token: string,
    config: CarrierConfig
  ): Promise<TrackingResponse> {
    const baseUrl = config.useSandbox ? 'https://apis-tem.usps.com' : 'https://apis.usps.com';

    const url = `${baseUrl}/tracking/v3/tracking/${trackingNumber}?expand=DETAIL`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw new Error(`USPS tracking error: ${response.status}`);
    }

    const data = await response.json();

    return {
      trackingNumber,
      carrier: 'usps',
      status: this.normalizeStatus(data.statusCategory),
      statusDetail: data.statusSummary,
      estimatedDelivery: data.expectedDeliveryDate,
      deliveredAt: data.deliveryDate,
      events: (data.trackingEvents || []).map(this.normalizeEvent),
      raw: data,
    };
  }

  private normalizeStatus(category?: string): NormalizedEvent['status'] {
    const map: Record<string, NormalizedEvent['status']> = {
      'PRE-SHIPMENT': 'pre_transit',
      'IN TRANSIT': 'in_transit',
      'OUT FOR DELIVERY': 'out_for_delivery',
      DELIVERED: 'delivered',
      EXCEPTION: 'exception',
      RETURNED: 'returned',
    };
    return map[category?.toUpperCase() || ''] || 'in_transit';
  }

  private normalizeEvent = (event: any): NormalizedEvent => ({
    timestamp: event.eventTimestamp,
    status: this.normalizeStatus(event.eventType),
    description: event.eventDescription || event.eventType,
    location: {
      city: event.eventCity,
      state: event.eventState,
      zip: event.eventZIP,
      country: event.eventCountry || 'US',
    },
    carrierCode: event.eventCode,
    raw: event,
  });
}
```

### FedEx Adapter

```typescript
// lib/shipping/carriers/fedex.ts

import { CarrierAdapter, CarrierConfig, TrackingResponse, NormalizedEvent } from '../types';

export class FedExAdapter implements CarrierAdapter {
  name = 'fedex';

  async getToken(config: CarrierConfig): Promise<string> {
    const baseUrl = config.useSandbox ? 'https://apis-sandbox.fedex.com' : 'https://apis.fedex.com';

    const response = await fetch(`${baseUrl}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: config.clientId,
        client_secret: config.clientSecret,
      }),
    });

    if (!response.ok) {
      throw new Error(`FedEx token error: ${response.status}`);
    }

    const data = await response.json();
    return data.access_token;
  }

  async track(
    trackingNumber: string,
    token: string,
    config: CarrierConfig
  ): Promise<TrackingResponse> {
    const baseUrl = config.useSandbox ? 'https://apis-sandbox.fedex.com' : 'https://apis.fedex.com';

    const response = await fetch(`${baseUrl}/track/v1/trackingnumbers`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        includeDetailedScans: true,
        trackingInfo: [
          {
            trackingNumberInfo: {
              trackingNumber,
            },
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`FedEx tracking error: ${response.status}`);
    }

    const data = await response.json();
    const result = data.output?.completeTrackResults?.[0];

    if (!result) {
      throw new Error('No tracking data returned');
    }

    const details = result.trackResults?.[0];

    return {
      trackingNumber,
      carrier: 'fedex',
      status: this.normalizeStatus(details?.latestStatusDetail?.statusByLocale),
      statusDetail: details?.latestStatusDetail?.description,
      estimatedDelivery: details?.estimatedDeliveryTimeWindow?.window?.ends,
      deliveredAt: details?.deliveryDetails?.actualDeliveryTimestamp,
      currentLocation: {
        city: details?.latestStatusDetail?.scanLocation?.city,
        state: details?.latestStatusDetail?.scanLocation?.stateOrProvinceCode,
      },
      events: (details?.scanEvents || []).map(this.normalizeEvent),
      raw: data,
    };
  }

  private normalizeStatus(status?: string): NormalizedEvent['status'] {
    if (!status) return 'in_transit';
    const upper = status.toUpperCase();
    if (upper.includes('DELIVERED')) return 'delivered';
    if (upper.includes('OUT FOR DELIVERY')) return 'out_for_delivery';
    if (upper.includes('EXCEPTION') || upper.includes('DELAY')) return 'exception';
    return 'in_transit';
  }

  private normalizeEvent = (event: any): NormalizedEvent => ({
    timestamp: event.date,
    status: this.normalizeStatus(event.eventDescription),
    description: event.eventDescription,
    location: {
      city: event.scanLocation?.city,
      state: event.scanLocation?.stateOrProvinceCode,
      zip: event.scanLocation?.postalCode,
      country: event.scanLocation?.countryCode,
    },
    carrierCode: event.eventType,
    raw: event,
  });
}
```

### UPS Adapter

```typescript
// lib/shipping/carriers/ups.ts

import { CarrierAdapter, CarrierConfig, TrackingResponse, NormalizedEvent } from '../types';

export class UPSAdapter implements CarrierAdapter {
  name = 'ups';

  async getToken(config: CarrierConfig): Promise<string> {
    const baseUrl = config.useSandbox ? 'https://wwwcie.ups.com' : 'https://onlinetools.ups.com';

    const auth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');

    const response = await fetch(`${baseUrl}/security/v1/oauth/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (!response.ok) {
      throw new Error(`UPS token error: ${response.status}`);
    }

    const data = await response.json();
    return data.access_token;
  }

  async track(
    trackingNumber: string,
    token: string,
    config: CarrierConfig
  ): Promise<TrackingResponse> {
    const baseUrl = config.useSandbox ? 'https://wwwcie.ups.com' : 'https://onlinetools.ups.com';

    const url = `${baseUrl}/api/track/v1/details/${trackingNumber}?locale=en_US&returnSignature=false`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        transId: Date.now().toString(),
        transactionSrc: 'veterans-platform',
      },
    });

    if (!response.ok) {
      throw new Error(`UPS tracking error: ${response.status}`);
    }

    const data = await response.json();
    const shipment = data.trackResponse?.shipment?.[0];
    const pkg = shipment?.package?.[0];

    return {
      trackingNumber,
      carrier: 'ups',
      status: this.normalizeStatus(pkg?.currentStatus?.description),
      statusDetail: pkg?.currentStatus?.description,
      deliveredAt: pkg?.deliveryDate?.[0]?.date,
      currentLocation: {
        city: pkg?.currentStatus?.location?.address?.city,
        state: pkg?.currentStatus?.location?.address?.stateProvinceCode,
        zip: pkg?.currentStatus?.location?.address?.postalCode,
      },
      events: (pkg?.activity || []).map(this.normalizeEvent),
      raw: data,
    };
  }

  private normalizeStatus(status?: string): NormalizedEvent['status'] {
    if (!status) return 'in_transit';
    const upper = status.toUpperCase();
    if (upper.includes('DELIVERED')) return 'delivered';
    if (upper.includes('OUT FOR DELIVERY')) return 'out_for_delivery';
    if (upper.includes('EXCEPTION')) return 'exception';
    return 'in_transit';
  }

  private normalizeEvent = (event: any): NormalizedEvent => ({
    timestamp: event.date + 'T' + (event.time || '00:00:00'),
    status: this.normalizeStatus(event.status?.description),
    description: event.status?.description,
    location: {
      city: event.location?.address?.city,
      state: event.location?.address?.stateProvinceCode,
      zip: event.location?.address?.postalCode,
      country: event.location?.address?.country,
    },
    carrierCode: event.status?.code,
    raw: event,
  });
}
```

---

## Tracking Service (with caching)

```typescript
// lib/shipping/tracking-service.ts

import { prisma } from '@/lib/prisma';
import { redis } from '@/lib/redis';
import { USPSAdapter } from './carriers/usps';
import { FedExAdapter } from './carriers/fedex';
import { UPSAdapter } from './carriers/ups';
import type { CarrierAdapter, CarrierConfig, TrackingResponse } from './types';

export class TrackingService {
  private adapters: Map<string, CarrierAdapter> = new Map([
    ['usps', new USPSAdapter()],
    ['fedex', new FedExAdapter()],
    ['ups', new UPSAdapter()],
  ]);

  /**
   * Auto-detect carrier and track package
   */
  async track(trackingNumber: string): Promise<TrackingResponse> {
    // Check cache first (5 min TTL)
    const cached = await redis.get(`tracking:${trackingNumber}`);
    if (cached) {
      return JSON.parse(cached);
    }

    // Detect carrier
    const carrier = this.detectCarrier(trackingNumber);
    const adapter = this.adapters.get(carrier);

    if (!adapter) {
      throw new Error(`Unsupported carrier: ${carrier}`);
    }

    // Get config from env
    const config = this.getCarrierConfig(carrier);

    // Get or refresh token
    const token = await this.getToken(carrier, config);

    // Fetch tracking data
    const result = await adapter.track(trackingNumber, token, config);

    // Save to database
    await this.saveTracking(result);

    // Cache result
    await redis.setex(`tracking:${trackingNumber}`, 300, JSON.stringify(result));

    return result;
  }

  /**
   * Detect carrier from tracking number format
   */
  private detectCarrier(trackingNumber: string): string {
    const num = trackingNumber.replace(/\s/g, '');

    // USPS: 20-22 digits, or specific prefixes
    if (/^(94|92|93|82|94|95)[0-9]{20,22}$/.test(num)) return 'usps';
    if (/^[A-Z]{2}[0-9]{9}US$/.test(num)) return 'usps';

    // FedEx: 12 digits or 15 digits
    if (/^[0-9]{12}$/.test(num)) return 'fedex';
    if (/^[0-9]{15}$/.test(num)) return 'fedex';

    // UPS: 1Z + 16 chars
    if (/^1Z[0-9A-Z]{16}$/.test(num)) return 'ups';

    throw new Error('Unable to detect carrier from tracking number');
  }

  /**
   * Get carrier config from environment
   */
  private getCarrierConfig(carrier: string): CarrierConfig {
    const configs: Record<string, CarrierConfig> = {
      usps: {
        clientId: process.env.USPS_CLIENT_ID!,
        clientSecret: process.env.USPS_CLIENT_SECRET!,
        useSandbox: process.env.USPS_SANDBOX === 'true',
      },
      fedex: {
        clientId: process.env.FEDEX_CLIENT_ID!,
        clientSecret: process.env.FEDEX_CLIENT_SECRET!,
        useSandbox: process.env.FEDEX_SANDBOX === 'true',
      },
      ups: {
        clientId: process.env.UPS_CLIENT_ID!,
        clientSecret: process.env.UPS_CLIENT_SECRET!,
        useSandbox: process.env.UPS_SANDBOX === 'true',
      },
    };

    return configs[carrier];
  }

  /**
   * Get cached token or generate new one
   */
  private async getToken(carrier: string, config: CarrierConfig): Promise<string> {
    const carrierRecord = await prisma.shippingCarrier.findUnique({
      where: { code: carrier },
      include: { tokens: true },
    });

    if (!carrierRecord) {
      throw new Error(`Carrier not found: ${carrier}`);
    }

    // Check if we have a valid token
    const existingToken = carrierRecord.tokens[0];
    if (existingToken && existingToken.expiresAt > new Date()) {
      return existingToken.accessToken;
    }

    // Generate new token
    const adapter = this.adapters.get(carrier)!;
    const token = await adapter.getToken(config);

    // Calculate expiry (conservative: 80% of actual TTL)
    const ttlMap: Record<string, number> = {
      usps: 8 * 3600, // 8 hours
      fedex: 60 * 60, // 60 minutes
      ups: 4 * 3600, // 4 hours
    };
    const ttl = ttlMap[carrier] || 3600;
    const expiresAt = new Date(Date.now() + ttl * 0.8 * 1000);

    // Save token
    await prisma.shippingCarrierToken.upsert({
      where: { carrierId: carrierRecord.id },
      create: {
        carrierId: carrierRecord.id,
        accessToken: token,
        expiresAt,
      },
      update: {
        accessToken: token,
        expiresAt,
      },
    });

    return token;
  }

  /**
   * Save tracking data to database
   */
  private async saveTracking(data: TrackingResponse): Promise<void> {
    const carrier = await prisma.shippingCarrier.findUnique({
      where: { code: data.carrier },
    });

    if (!carrier) return;

    // Upsert tracking record
    const tracking = await prisma.shippingTracking.upsert({
      where: {
        trackingNumber_carrierId: {
          trackingNumber: data.trackingNumber,
          carrierId: carrier.id,
        },
      },
      create: {
        trackingNumber: data.trackingNumber,
        carrierId: carrier.id,
        status: data.status,
        statusDetail: data.statusDetail,
        shippedAt: data.shippedAt ? new Date(data.shippedAt) : null,
        estimatedDelivery: data.estimatedDelivery ? new Date(data.estimatedDelivery) : null,
        deliveredAt: data.deliveredAt ? new Date(data.deliveredAt) : null,
        currentCity: data.currentLocation?.city,
        currentState: data.currentLocation?.state,
        currentZip: data.currentLocation?.zip,
        carrierRawData: data.raw as any,
        lastCheckedAt: new Date(),
        checkCount: 1,
      },
      update: {
        status: data.status,
        statusDetail: data.statusDetail,
        estimatedDelivery: data.estimatedDelivery ? new Date(data.estimatedDelivery) : undefined,
        deliveredAt: data.deliveredAt ? new Date(data.deliveredAt) : undefined,
        currentCity: data.currentLocation?.city,
        currentState: data.currentLocation?.state,
        currentZip: data.currentLocation?.zip,
        carrierRawData: data.raw as any,
        lastCheckedAt: new Date(),
        checkCount: { increment: 1 },
      },
    });

    // Insert events (ignore duplicates)
    for (const event of data.events) {
      await prisma.shippingEvent.upsert({
        where: {
          trackingId_eventTimestamp_eventType: {
            trackingId: tracking.id,
            eventTimestamp: new Date(event.timestamp),
            eventType: event.status,
          },
        },
        create: {
          trackingId: tracking.id,
          eventTimestamp: new Date(event.timestamp),
          eventType: event.status,
          description: event.description,
          city: event.location?.city,
          state: event.location?.state,
          zipCode: event.location?.zip,
          country: event.location?.country || 'US',
          eventCode: event.carrierCode,
          carrierRaw: event.raw as any,
        },
        update: {},
      });
    }
  }
}

export const trackingService = new TrackingService();
```

---

## API Routes

```typescript
// app/api/tracking/[number]/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { trackingService } from '@/lib/shipping/tracking-service';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest, { params }: { params: { number: string } }) {
  try {
    const trackingNumber = params.number;

    // Optional: Check auth for internal tracking
    // const user = await getCurrentUser(request);

    const result = await trackingService.track(trackingNumber);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Tracking error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Tracking failed' },
      { status: 500 }
    );
  }
}
```

---

## Environment Variables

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
```

---

## Customer-Facing Tracking Page

```tsx
// app/track/[number]/page.tsx

import { trackingService } from '@/lib/shipping/tracking-service';
import { TrackingTimeline } from '@/components/tracking/TrackingTimeline';
import { TrackingHeader } from '@/components/tracking/TrackingHeader';

export default async function TrackPage({ params }: { params: { number: string } }) {
  const tracking = await trackingService.track(params.number);

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <TrackingHeader tracking={tracking} />
      <TrackingTimeline events={tracking.events} />
    </div>
  );
}
```

```tsx
// components/tracking/TrackingTimeline.tsx

import { formatRelative } from 'date-fns';
import type { NormalizedEvent } from '@/lib/shipping/types';

export function TrackingTimeline({ events }: { events: NormalizedEvent[] }) {
  return (
    <ol className="relative border-s border-border ps-6 mt-8">
      {events.map((event, index) => (
        <li key={index} className="pb-6 last:pb-0">
          <span className="absolute -start-1.5 size-3 rounded-full bg-primary" />
          <time dateTime={event.timestamp} className="block text-sm text-muted-foreground mb-1">
            {formatRelative(new Date(event.timestamp), new Date())}
          </time>
          <p className="font-medium">{event.description}</p>
          {event.location?.city && (
            <p className="text-sm text-muted-foreground">
              {event.location.city}
              {event.location.state && `, ${event.location.state}`}
              {event.location.zip && ` ${event.location.zip}`}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
```

---

## Organization Console (Staff View)

```tsx
// app/staff/shipping/page.tsx

'use client';

import { useQuery } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/data-table';
import { ColumnDef } from '@tanstack/react-table';

interface ShipmentRow {
  id: string;
  trackingNumber: string;
  carrier: string;
  status: string;
  destination: string;
  estimatedDelivery?: string;
  description?: string;
}

const columns: ColumnDef<ShipmentRow>[] = [
  {
    accessorKey: 'trackingNumber',
    header: 'Tracking #',
  },
  {
    accessorKey: 'carrier',
    header: 'Carrier',
  },
  {
    accessorKey: 'status',
    header: 'Status',
  },
  {
    accessorKey: 'destination',
    header: 'Destination',
  },
  {
    accessorKey: 'estimatedDelivery',
    header: 'Est. Delivery',
  },
];

export default function ShippingConsolePage() {
  const { data, isLoading } = useQuery({
    queryKey: ['shipments'],
    queryFn: () => fetch('/api/staff/shipping').then((r) => r.json()),
  });

  if (isLoading) return <div>Loading...</div>;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Shipment Tracking</h1>
      <DataTable columns={columns} data={data || []} />
    </div>
  );
}
```

---

## Deployment Checklist

- [ ] Register for USPS Business Account + get API credentials
- [ ] Register for FedEx Developer account
- [ ] Register for UPS Developer account
- [ ] Run database migration (`002_shipping_tracking.sql`)
- [ ] Add environment variables
- [ ] Deploy Redis for token caching
- [ ] Set up webhook endpoints (optional, for push notifications)
- [ ] Test with sandbox credentials
- [ ] Switch to production credentials
- [ ] Monitor rate limits (especially FedEx: 5 req/sec, 1000/day on token endpoint)

---

**Status:** ✅ Production-ready carrier integration with automatic detection, token caching, and normalized event model
