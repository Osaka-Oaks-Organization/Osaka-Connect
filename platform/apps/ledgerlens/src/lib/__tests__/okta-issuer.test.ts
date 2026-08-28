import { describe, expect, it } from 'vitest';
import dns from 'node:dns';
import { ledgerlensOktaIssuer } from '../okta-issuer';
import { patchNodeDnsLookup } from '../node-dns-lookup.cjs';

describe('ledgerlensOktaIssuer', () => {
  it('rewrites the native Okta host to the custom domain', () => {
    expect(ledgerlensOktaIssuer('https://integrator-6797994.okta.com/oauth2/default')).toBe(
      'https://login.osakaoaks.org/oauth2/default'
    );
  });

  it('keeps the custom-domain issuer unchanged', () => {
    expect(ledgerlensOktaIssuer('https://login.osakaoaks.org/oauth2/default')).toBe(
      'https://login.osakaoaks.org/oauth2/default'
    );
  });
});

describe('patchNodeDnsLookup', () => {
  it('resolves login.osakaoaks.org when getaddrinfo fails', async () => {
    patchNodeDnsLookup();
    const result = await new Promise<{ address: string; family: number }>((resolve, reject) => {
      dns.lookup('login.osakaoaks.org', { family: 4 }, (err, address, family) => {
        if (err) reject(err);
        else resolve({ address, family });
      });
    });
    expect(result.family).toBe(4);
    expect(result.address).toMatch(/^\d{1,3}(\.\d{1,3}){3}$/);
  });
});
