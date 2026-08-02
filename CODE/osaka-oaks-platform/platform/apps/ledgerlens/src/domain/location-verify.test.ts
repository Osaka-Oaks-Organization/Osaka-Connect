import { describe, expect, it } from 'vitest';
import { tokenSetRatio, verifyLocation } from './location-verify';

describe('location verify (local seed)', () => {
  it('fuzzy-matches truncated merchant + city', () => {
    const r = verifyLocation({
      query: 'WMT SUPERCENTER 01303 Georgetown TX',
      merchantName: 'WMT SUPERCENTER',
      city: 'Georgetown',
      region: 'TX',
      storeNumber: '1303',
      country: 'US',
    });
    expect(r.status).toMatch(/verified|probable|multiple/);
    expect(r.candidates[0]?.brand ?? r.candidates[0]?.name).toMatch(/Walmart/i);
    expect(r.verificationSignals.storeNumberMatch).toBe(true);
  });

  it('flags online / CNP descriptors', () => {
    const r = verifyLocation({
      query: 'ANTHROPIC*CLAUDE Anthropic.Com CA',
      country: 'US',
    });
    expect(r.status).toBe('online_only');
  });

  it('ranks by device GPS proximity', () => {
    const r = verifyLocation({
      query: 'H-E-B Austin TX',
      merchantName: 'H-E-B',
      city: 'Austin',
      region: 'TX',
      country: 'US',
      deviceLocation: {
        latitude: 30.267,
        longitude: -97.743,
        accuracyMeters: 50,
      },
    });
    expect(r.verificationSignals.deviceProximity).toBe(true);
    expect(r.candidates[0]?.signals.withinDeviceAccuracy).toBe(true);
  });

  it('tokenSetRatio handles shared tokens', () => {
    expect(tokenSetRatio('Wells Fargo Ban', 'Wells Fargo Bank')).toBeGreaterThanOrEqual(0.5);
  });
});
