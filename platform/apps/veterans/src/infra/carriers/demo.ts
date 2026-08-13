import type { NormalizedTrackingResult } from '@/domain/shipping/types';
import type { CarrierId } from '@/domain/shipping/types';
import { normalizeStatusText } from './detect';

/** Deterministic demo payload when carrier credentials are unset. */
export function demoTracking(trackingNumber: string, carrier: CarrierId): NormalizedTrackingResult {
  const now = Date.now();
  const events = [
    {
      timestamp: new Date(now - 3 * 86400000).toISOString(),
      status: 'label_created' as const,
      statusSummary: 'Shipping label created',
      location: 'Origin facility',
      rawEventCode: 'DEMO-LABEL',
    },
    {
      timestamp: new Date(now - 2 * 86400000).toISOString(),
      status: 'in_transit' as const,
      statusSummary: 'In transit to next facility',
      location: 'Regional hub',
      rawEventCode: 'DEMO-TRANSIT',
    },
    {
      timestamp: new Date(now - 4 * 3600000).toISOString(),
      status: 'out_for_delivery' as const,
      statusSummary: 'Out for delivery',
      location: 'Local delivery unit',
      rawEventCode: 'DEMO-OFD',
    },
  ];
  const last = events[events.length - 1];
  return {
    trackingNumber,
    carrier,
    status: last.status,
    statusSummary: last.statusSummary,
    estimatedDelivery: new Date(now + 6 * 3600000).toISOString().slice(0, 10),
    events,
    fetchedAt: new Date().toISOString(),
    demo: true,
    source: 'demo',
  };
}

export function mapFromGenericSummary(summary: string, code?: string) {
  return {
    status: normalizeStatusText(summary),
    statusSummary: summary,
    rawEventCode: code,
  };
}
