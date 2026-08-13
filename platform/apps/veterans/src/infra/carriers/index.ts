import type { CarrierId, NormalizedTrackingResult } from '@/domain/shipping/types';
import { getCachedResult, setCachedResult } from './cache';
import { detectCarrier, sanitizeTrackingNumber } from './detect';
import { demoTracking } from './demo';
import { fedexConfigured, trackFedex } from './fedex';
import { upsConfigured, trackUps } from './ups';
import { trackUsps, uspsConfigured } from './usps';

function configured(carrier: CarrierId): boolean {
  if (carrier === 'usps') return uspsConfigured();
  if (carrier === 'fedex') return fedexConfigured();
  return upsConfigured();
}

/**
 * Track a shipment via the appropriate carrier adapter.
 * Secrets stay server-side. Falls back to demo when credentials unset.
 */
export async function trackShipment(input: {
  trackingNumber: string;
  carrier?: CarrierId;
}): Promise<NormalizedTrackingResult> {
  const trackingNumber = sanitizeTrackingNumber(input.trackingNumber);
  if (!trackingNumber || trackingNumber.length < 8) {
    throw new Error('tracking_number_invalid');
  }

  const carrier = input.carrier ?? detectCarrier(trackingNumber);
  const cacheKey = `${carrier}:${trackingNumber}`;
  const cached = getCachedResult<NormalizedTrackingResult>(cacheKey);
  if (cached) return { ...cached, source: 'cache' };

  if (!configured(carrier)) {
    const demo = demoTracking(trackingNumber, carrier);
    setCachedResult(cacheKey, demo, 120);
    return demo;
  }

  let live: NormalizedTrackingResult;
  if (carrier === 'usps') live = await trackUsps(trackingNumber);
  else if (carrier === 'fedex') live = await trackFedex(trackingNumber);
  else live = await trackUps(trackingNumber);

  setCachedResult(cacheKey, live, Number(process.env.TRACK_CACHE_TTL_SEC ?? 600));
  return live;
}

export function carrierConfigStatus() {
  return {
    usps: uspsConfigured(),
    fedex: fedexConfigured(),
    ups: upsConfigured(),
  };
}
