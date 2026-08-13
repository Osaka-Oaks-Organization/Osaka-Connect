import { describe, expect, it } from 'vitest';
import { detectCarrier, sanitizeTrackingNumber } from './detect';

describe('carrier detect', () => {
  it('detects UPS 1Z numbers', () => {
    expect(detectCarrier('1Z999AA10123456784')).toBe('ups');
  });

  it('sanitizes whitespace', () => {
    expect(sanitizeTrackingNumber(' 9400 1111 2222 3333 4444 55 ')).toBe('9400111122223333444455');
  });
});
