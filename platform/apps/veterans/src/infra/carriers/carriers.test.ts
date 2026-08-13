import { describe, expect, it } from 'vitest';
import { detectCarrier, normalizeStatusText, sanitizeTrackingNumber } from './detect';
import { trackShipment } from './index';

describe('carrier detect + normalize', () => {
  it('detects UPS 1Z numbers', () => {
    expect(detectCarrier('1Z999AA10123456784')).toBe('ups');
  });

  it('detects FedEx 12-digit', () => {
    expect(detectCarrier('123456789012')).toBe('fedex');
  });

  it('defaults long digit strings to USPS', () => {
    expect(detectCarrier('9400111899562555123456')).toBe('usps');
  });

  it('normalizes status vocabulary', () => {
    expect(normalizeStatusText('Out for Delivery')).toBe('out_for_delivery');
    expect(normalizeStatusText('Delivered')).toBe('delivered');
    expect(normalizeStatusText('Delivery Exception')).toBe('exception');
    expect(normalizeStatusText('Shipping Label Created')).toBe('label_created');
  });

  it('sanitizes spaces and dashes', () => {
    expect(sanitizeTrackingNumber(' 1z-999 aa ')).toBe('1Z999AA');
  });
});

describe('trackShipment demo fallback', () => {
  it('returns demo when credentials unset', async () => {
    const res = await trackShipment({ trackingNumber: '9400111899562555123456' });
    expect(res.demo || res.source === 'demo' || res.source === 'cache').toBeTruthy();
    expect(res.events.length).toBeGreaterThan(0);
    expect(res.carrier).toBe('usps');
  });
});
