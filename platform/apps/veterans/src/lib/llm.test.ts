import { describe, expect, it } from 'vitest';
import { AutofillSnippetSchema, sha256Hex } from './llm';

describe('llm helpers', () => {
  it('sha256Hex is stable', () => {
    expect(sha256Hex('hello')).toBe(sha256Hex('hello'));
    expect(sha256Hex('hello')).not.toBe(sha256Hex('world'));
  });

  it('Zod gate accepts shaped autofill JSON', () => {
    const obj = AutofillSnippetSchema.parse({
      summary: 'Cloud migration support',
      naics_guess: '541512',
      action_items: ['Confirm SAM UEI'],
    });
    expect(obj.naics_guess).toBe('541512');
  });

  it('Zod gate rejects invented shape', () => {
    expect(() =>
      AutofillSnippetSchema.parse({
        summary: 123,
        action_items: 'nope',
      })
    ).toThrow();
  });
});
