import { describe, expect, it } from 'vitest';
import {
  composeLineMarks,
  formatHashtag,
  mergeTags,
  parseHashtags,
  vendorTag,
} from './labels';

describe('hashtags', () => {
  it('pulls tags out of a name and leaves the words', () => {
    expect(parseHashtags('Netflix #streaming #monthly')).toEqual({
      label: 'Netflix',
      tags: ['streaming', 'monthly'],
    });
  });

  it('dedupes and lowercases tags', () => {
    expect(mergeTags(['#Rent', 'rent'], ['housing'])).toEqual(['rent', 'housing']);
    expect(formatHashtag('Rent')).toBe('#rent');
  });

  it('turns a vendor into a stable tag', () => {
    expect(vendorTag("Trader Joe's")).toBe('trader-joes');
  });

  it('routes a name, vendor, and extra tags onto a saved line', () => {
    expect(
      composeLineMarks({
        label: 'Net pay #payroll',
        vendor: 'VA',
        extraTags: ['#va'],
      }),
    ).toEqual({
      label: 'Net pay',
      vendor: 'VA',
      tags: ['payroll', 'va'],
    });
  });
});
