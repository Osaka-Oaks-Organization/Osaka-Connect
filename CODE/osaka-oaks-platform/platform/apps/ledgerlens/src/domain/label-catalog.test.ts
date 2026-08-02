import { describe, expect, it } from 'vitest';
import { suggestLabels, resolveLabelSlugs, getLabel } from './label-catalog';

describe('label catalog', () => {
  it('suggests tax labels for document type', () => {
    const s = suggestLabels('', { documentType: 'w2' });
    expect(s.some((l) => l.slug === 'w2' || l.slug === 'tax')).toBe(true);
  });

  it('autofills by alias prefix', () => {
    const s = suggestLabels('wage');
    expect(s.some((l) => l.slug === 'w2' || l.slug === 'income')).toBe(true);
  });

  it('systemLink present on catalog labels', () => {
    const tax = getLabel('tax');
    expect(tax?.systemLink.href).toContain('/workspace/tax');
  });

  it('dedupes slugs', () => {
    expect(resolveLabelSlugs(['#Tax', 'tax', 'TAX'])).toEqual(['tax']);
  });
});
