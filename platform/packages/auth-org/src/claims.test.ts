import { describe, it, expect } from 'vitest';
import { validateClaims } from './claims';

describe('validateClaims', () => {
  it('validates claims object', () => {
    expect(validateClaims({ role: 'admin' })).toBe(true);
  });
});
