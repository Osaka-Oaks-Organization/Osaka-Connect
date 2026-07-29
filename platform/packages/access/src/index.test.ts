import { describe, it, expect } from 'vitest';
import { createAccessPolicy } from './index';

describe('AccessPolicy', () => {
  it('denies by default', () => {
    const policy = createAccessPolicy();
    expect(policy.canRead('user1', 'resource1')).toBe(false);
  });
});
