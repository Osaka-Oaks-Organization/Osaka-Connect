import { describe, expect, it } from 'vitest';
import { customVendor, matchVendor, searchVendors, vendorSlug } from './vendors';

describe('vendor catalog', () => {
  it('matches POS garbage to a common vendor', () => {
    expect(matchVendor('SQ *BLUE BOTTLE 8829 OAKLAND CA')?.name).toBe('Blue Bottle Coffee');
    expect(matchVendor('NETFLIX.COM 866-579-7172 CA')?.slug).toBe('netflix');
    expect(matchVendor('STARBUCKS STORE 1234')?.name).toBe('Starbucks');
  });

  it('prefers the longer alias so Uber Eats is not Uber', () => {
    expect(matchVendor('UBER EATS SAN FRANCISCO')?.slug).toBe('uber-eats');
    expect(matchVendor("TRADER JOE'S #447")?.slug).toBe('trader-joes');
  });

  it('matches short tokens like VA without grabbing BATTLE', () => {
    expect(matchVendor('VA disability compensation')?.slug).toBe('va');
    expect(matchVendor('AT&T WIRELESS')?.slug).toBe('att');
    expect(matchVendor('BATTLE CREEK')).toBeNull();
  });

  it('builds a custom vendor when the name is unknown', () => {
    const vendor = customVendor('Oakland Credit Union');
    expect(vendor?.slug).toBe('oakland-credit-union');
    expect(vendor?.domain).toBeNull();
    expect(vendorSlug('AT&T Wireless')).toBe('atandt-wireless');
  });

  it('searches the catalog by fragment', () => {
    const hits = searchVendors('netf');
    expect(hits.some((v) => v.slug === 'netflix')).toBe(true);
  });
});
