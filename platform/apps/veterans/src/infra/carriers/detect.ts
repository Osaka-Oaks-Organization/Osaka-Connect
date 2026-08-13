import type { CarrierId, NormalizedStatus } from '@/domain/shipping/types';

/** Best-effort carrier guess from tracking number shape. */
export function detectCarrier(trackingNumber: string): CarrierId {
  const t = trackingNumber.trim().toUpperCase().replace(/\s+/g, '');
  if (/^1Z[0-9A-Z]{16}$/i.test(t)) return 'ups';
  if (/^\d{12}$|^\d{15}$|^\d{20}$|^\d{22}$/.test(t) && t.length === 12) return 'fedex';
  if (/^\d{12,14}$/.test(t)) return 'fedex';
  // USPS: 20–22 digit, 13 char international, etc.
  return 'usps';
}

export function normalizeStatusText(text: string): NormalizedStatus {
  const s = text.toLowerCase();
  if (s.includes('out for delivery') || s.includes('out_for_delivery')) return 'out_for_delivery';
  if (
    s.includes('exception') ||
    s.includes('undeliverable') ||
    s.includes('return') ||
    s.includes('alert') ||
    s.includes('delay')
  ) {
    return 'exception';
  }
  if (s.includes('deliver') && !s.includes('out for')) return 'delivered';
  if (s.includes('label') || s.includes('pre-shipment') || s.includes('accepted')) {
    return 'label_created';
  }
  if (
    s.includes('transit') ||
    s.includes('departed') ||
    s.includes('arrived') ||
    s.includes('origin')
  ) {
    return 'in_transit';
  }
  return 'unknown';
}

export function sanitizeTrackingNumber(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '');
}
