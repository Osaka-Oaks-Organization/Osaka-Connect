import { describe, it, expect } from 'vitest';
import { logAudit } from './index';

describe('logAudit', () => {
  it('logs audit event', () => {
    expect(() => logAudit({
      userId: 'user1',
      action: 'read',
      resource: 'document1',
      timestamp: new Date(),
    })).not.toThrow();
  });
});
