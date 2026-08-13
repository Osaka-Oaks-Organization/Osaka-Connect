import { describe, expect, it } from 'vitest';
import { UspsCarrierAdapter } from './carrier-usps';

describe('UspsCarrierAdapter', () => {
  it('instantiates and provides usps carrier key', () => {
    const adapter = new UspsCarrierAdapter();
    expect(adapter.carrier).toBe('usps');
  });

  it('tracks mock tracking number and returns normalized events', async () => {
    const adapter = new UspsCarrierAdapter();
    const res = await adapter.track('9400100000000000000000');

    expect(res.trackingNumber).toBe('9400100000000000000000');
    expect(res.carrier).toBe('usps');
    expect(res.status).toBe('in_transit');
    expect(res.events.length).toBeGreaterThan(0);
    expect(res.events[0]).toHaveProperty('timestamp');
    expect(res.events[0]).toHaveProperty('statusSummary');
  });
});
