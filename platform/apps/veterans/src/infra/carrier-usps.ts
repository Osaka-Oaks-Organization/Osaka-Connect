import type {
  CarrierAdapter,
  CarrierType,
  NormalizedStatus,
  TrackingResult,
} from '@/ports/carrier';

interface UspsEvent {
  eventTimestamp?: string;
  eventType?: string;
  eventCity?: string;
  eventState?: string;
  eventZIP?: string;
  eventCode?: string;
}

interface UspsTrackingResponse {
  trackingNumber?: string;
  statusCategory?: string;
  statusSummary?: string;
  trackingEvents?: UspsEvent[];
}

function mapUspsStatus(category?: string, summary?: string): NormalizedStatus {
  const s = (summary ?? '').toLowerCase();
  const c = (category ?? '').toLowerCase();

  if (s.includes('delivered') || c.includes('delivered')) return 'delivered';
  if (s.includes('out for delivery') || c.includes('out for delivery')) return 'out_for_delivery';
  if (s.includes('alert') || s.includes('exception') || s.includes('delayed')) return 'exception';
  if (s.includes('pre-shipment') || s.includes('label created')) return 'label_created';
  return 'in_transit';
}

export class UspsCarrierAdapter implements CarrierAdapter {
  readonly carrier: CarrierType = 'usps';
  private cachedToken: { token: string; expiresAt: number } | null = null;

  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAt > now) {
      return this.cachedToken.token;
    }

    const clientId = process.env.USPS_CLIENT_ID ?? 'mock_usps_client';
    const clientSecret = process.env.USPS_CLIENT_SECRET ?? 'mock_usps_secret';
    const isMock = !process.env.USPS_CLIENT_ID;

    if (isMock) {
      return 'mock_usps_bearer_token';
    }

    const res = await fetch('https://apis.usps.com/oauth2/v3/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
      }),
    });

    if (!res.ok) {
      throw new Error(`USPS OAuth Token failed: ${res.statusText}`);
    }

    const data = (await res.json()) as { access_token: string; expires_in?: number };
    const ttlMs = (data.expires_in ?? 28800) * 0.8 * 1000;
    this.cachedToken = { token: data.access_token, expiresAt: now + ttlMs };
    return data.access_token;
  }

  async track(trackingNumber: string): Promise<TrackingResult> {
    const token = await this.getAccessToken();
    const isMock = token === 'mock_usps_bearer_token';

    if (isMock) {
      return {
        trackingNumber,
        carrier: 'usps',
        status: 'in_transit',
        statusSummary: 'In Transit to Next Facility',
        events: [
          {
            timestamp: new Date().toISOString(),
            status: 'in_transit',
            statusSummary: 'Departed USPS Regional Facility',
            location: 'AUSTIN TX 78701',
            rawEventCode: '04',
          },
          {
            timestamp: new Date(Date.now() - 86400000).toISOString(),
            status: 'label_created',
            statusSummary: 'Shipping Label Created, USPS Awaiting Item',
            location: 'DALLAS TX 75201',
            rawEventCode: 'GX',
          },
        ],
        fetchedAt: new Date().toISOString(),
      };
    }

    const res = await fetch(
      `https://apis.usps.com/tracking/v3/tracking/${encodeURIComponent(trackingNumber)}?expand=DETAIL`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!res.ok) {
      throw new Error(`USPS Tracking API error (${res.status}): ${res.statusText}`);
    }

    const data = (await res.json()) as UspsTrackingResponse;
    const status = mapUspsStatus(data.statusCategory, data.statusSummary);

    const events = (data.trackingEvents ?? []).map((e) => ({
      timestamp: e.eventTimestamp ?? new Date().toISOString(),
      status: mapUspsStatus(undefined, e.eventType),
      statusSummary: e.eventType ?? 'Scan Event',
      location: [e.eventCity, e.eventState, e.eventZIP].filter(Boolean).join(' '),
      rawEventCode: e.eventCode,
    }));

    return {
      trackingNumber,
      carrier: 'usps',
      status,
      statusSummary: data.statusSummary ?? 'Status Information Available',
      events,
      fetchedAt: new Date().toISOString(),
    };
  }
}
