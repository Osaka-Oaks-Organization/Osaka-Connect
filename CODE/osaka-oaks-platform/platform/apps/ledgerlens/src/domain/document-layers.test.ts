import { describe, expect, it } from 'vitest';
import { toNormalizedBox } from './document-layers';
import { maskAccountNumber } from './entity';

describe('document layers helpers', () => {
  it('normalizes bounding boxes to 0–1', () => {
    expect(toNormalizedBox({ x: 80, y: 210, width: 840, height: 40 }, 1000, 1000)).toEqual({
      x: 0.08,
      y: 0.21,
      width: 0.84,
      height: 0.04,
    });
  });

  it('masks account numbers', () => {
    expect(maskAccountNumber('515462001234')).toBe('•••• 1234');
  });
});
