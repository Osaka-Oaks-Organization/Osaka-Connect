/**
 * Letter gate: refuse legal conclusions / CRO-style guarantees.
 * Observations + user-asserted facts only.
 */

export const BANNED_LETTER_PHRASES = [
  'violated',
  'violation of',
  'is illegal',
  'must be deleted',
  'you are required by law to delete',
  'guarantee',
  'will increase your score',
  'willful noncompliance',
  'i demand',
  'you broke the law',
  'illegal under',
] as const;

export type LetterGateResult = { ok: true } | { ok: false; matches: string[] };

/** Scan user-authored + computed blobs before rendering a dispute letter. */
export function scanBannedPhrases(...blobs: Array<string | null | undefined>): LetterGateResult {
  const hay = blobs.filter(Boolean).join(' ').toLowerCase();
  const matches = BANNED_LETTER_PHRASES.filter((p) => hay.includes(p));
  return matches.length ? { ok: false, matches: [...matches] } : { ok: true };
}

export class LetterGateError extends Error {
  readonly matches: string[];
  constructor(matches: string[]) {
    super(
      `Letter blocked: contains a legal conclusion ("${matches[0]}"). ` +
        'State the facts; let the reader draw conclusions.',
    );
    this.name = 'LetterGateError';
    this.matches = matches;
  }
}
