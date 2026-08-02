import { describe, expect, it } from 'vitest';
import { analyzeTaxDocument } from './tax-document';

describe('tax document parser', () => {
  it('extracts W-2 box values and tax year', () => {
    const result = analyzeTaxDocument(
      '2025 Form W-2 Wage and Tax Statement\nWages, tips, other compensation $55,420.10\nFederal income tax withheld $4,821.17',
    );
    expect(result).toMatchObject({ formType: 'w2', taxYear: 2025 });
    expect(result.fields.find((f) => f.key === 'wages')?.normalizedValue).toBe(55420.1);
    expect(result.fields.find((f) => f.key === 'federal_withholding')?.normalizedValue).toBe(
      4821.17,
    );
  });
  it('never presents an unknown document as a confirmed form', () => {
    const result = analyzeTaxDocument('miscellaneous notes');
    expect(result.formType).toBe('unknown');
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});
