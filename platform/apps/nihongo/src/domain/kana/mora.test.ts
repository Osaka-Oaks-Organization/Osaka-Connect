import { describe, it, expect } from 'vitest';
import { getLastMora, getFirstMora } from './mora';

describe('getLastMora', () => {
  it('extracts last mora from コーヒー', () => {
    expect(getLastMora('コーヒー')).toBe('い');
  });
});

describe('getFirstMora', () => {
  it('extracts first mora from word', () => {
    expect(getFirstMora('いぬ')).toBe('い');
  });
});
