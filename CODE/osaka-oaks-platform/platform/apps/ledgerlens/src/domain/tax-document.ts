export type TaxFormType =
  | 'w2'
  | '1099_nec'
  | '1099_int'
  | '1099_div'
  | '1040'
  | 'schedule_c'
  | 'receipt'
  | 'invoice'
  | 'irs_notice'
  | 'unknown';

export type TaxFieldCategory =
  'identity' | 'income' | 'withholding' | 'expense' | 'tax' | 'date' | 'reference';
export type TaxReviewStatus = 'unreviewed' | 'confirmed' | 'edited' | 'ignored';

export type TaxField = {
  id: string;
  key: string;
  label: string;
  boxNumber: string | null;
  lineNumber: string | null;
  category: TaxFieldCategory;
  valueType: 'money' | 'date' | 'text' | 'code';
  rawValue: string;
  normalizedValue: string | number | null;
  confidence: number;
  reviewStatus: TaxReviewStatus;
  sourceText: string;
};

export const TAX_LABEL_OPTIONS = [
  { key: 'wages', label: 'Wages, tips, other compensation', category: 'income', boxNumber: '1' },
  {
    key: 'federal_withholding',
    label: 'Federal income tax withheld',
    category: 'withholding',
    boxNumber: '2',
  },
  {
    key: 'social_security_wages',
    label: 'Social Security wages',
    category: 'income',
    boxNumber: '3',
  },
  {
    key: 'social_security_tax',
    label: 'Social Security tax withheld',
    category: 'withholding',
    boxNumber: '4',
  },
  { key: 'medicare_wages', label: 'Medicare wages and tips', category: 'income', boxNumber: '5' },
  { key: 'medicare_tax', label: 'Medicare tax withheld', category: 'withholding', boxNumber: '6' },
  {
    key: 'nonemployee_compensation',
    label: 'Nonemployee compensation',
    category: 'income',
    boxNumber: '1',
  },
  { key: 'interest_income', label: 'Interest income', category: 'income', boxNumber: '1' },
  {
    key: 'ordinary_dividends',
    label: 'Total ordinary dividends',
    category: 'income',
    boxNumber: '1a',
  },
  { key: 'qualified_dividends', label: 'Qualified dividends', category: 'income', boxNumber: '1b' },
  { key: 'business_income', label: 'Gross receipts or sales', category: 'income', boxNumber: null },
  { key: 'business_expense', label: 'Business expense', category: 'expense', boxNumber: null },
] as const;

export type TaxAnalysis = {
  formType: TaxFormType;
  formLabel: string;
  taxYear: number | null;
  fields: TaxField[];
  warnings: string[];
  systemLinks: Array<{ label: string; href: string }>;
  disclaimer: string;
};

function uid() {
  return crypto.randomUUID();
}
function money(raw: string): number | null {
  const n = Number(raw.replace(/[$,()\s]/g, ''));
  return Number.isFinite(n) ? (/\(.*\)/.test(raw) ? -n : n) : null;
}

export function detectTaxForm(text: string): TaxFormType {
  const t = text.toLowerCase();
  if (/form\s*w-?2|wage and tax statement/.test(t)) return 'w2';
  if (/1099-nec|nonemployee compensation/.test(t)) return '1099_nec';
  if (/1099-int|interest income/.test(t)) return '1099_int';
  if (/1099-div|dividends and distributions/.test(t)) return '1099_div';
  if (/schedule c|profit or loss from business/.test(t)) return 'schedule_c';
  if (/form\s*1040|u\.s\. individual income tax return/.test(t)) return '1040';
  if (/internal revenue service|notice number|cp\s*\d{2,4}/.test(t)) return 'irs_notice';
  if (/invoice|amount due/.test(t)) return 'invoice';
  if (/receipt|subtotal|sales tax/.test(t)) return 'receipt';
  return 'unknown';
}

const FORM_LABELS: Record<TaxFormType, string> = {
  w2: 'Form W-2',
  '1099_nec': 'Form 1099-NEC',
  '1099_int': 'Form 1099-INT',
  '1099_div': 'Form 1099-DIV',
  '1040': 'Form 1040',
  schedule_c: 'Schedule C',
  receipt: 'Receipt',
  invoice: 'Invoice',
  irs_notice: 'IRS notice',
  unknown: 'Tax document',
};

function extractField(text: string, def: (typeof TAX_LABEL_OPTIONS)[number]): TaxField | null {
  const escaped = def.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  const aliases: Record<string, string> = {
    wages: '(?:Wages,? tips,? other compensation|Wages)',
    federal_withholding: '(?:Federal income tax withheld|Federal tax withheld)',
    nonemployee_compensation: '(?:Nonemployee compensation|NEC)',
    business_income: '(?:Gross receipts or sales|Gross receipts)',
    business_expense: '(?:Total expenses|Business expense)',
  };
  const label = aliases[def.key] ?? escaped;
  const patterns = [
    new RegExp(`${label}[^\\d$]{0,30}([$]?[\\d,]+(?:\\.\\d{2})?)`, 'i'),
    new RegExp(`([$]?[\\d,]+(?:\\.\\d{2})?)\\s+${label}`, 'i'),
  ];
  const match = patterns.map((p) => text.match(p)).find(Boolean);
  if (!match) return null;
  const rawValue = match[1];
  return {
    id: uid(),
    key: def.key,
    label: def.label,
    boxNumber: def.boxNumber,
    lineNumber: null,
    category: def.category as TaxFieldCategory,
    valueType: 'money',
    rawValue,
    normalizedValue: money(rawValue),
    confidence: 0.82,
    reviewStatus: 'unreviewed',
    sourceText: match[0].slice(0, 220),
  };
}

export function analyzeTaxDocument(text: string): TaxAnalysis {
  const formType = detectTaxForm(text);
  const yearMatches = [...text.matchAll(/\b(20\d{2})\b/g)].map((m) => Number(m[1]));
  const taxYear = yearMatches.find((y) => y >= 2000 && y <= new Date().getFullYear() + 1) ?? null;
  const allowed =
    formType === 'w2'
      ? TAX_LABEL_OPTIONS.slice(0, 6)
      : formType === '1099_nec'
        ? TAX_LABEL_OPTIONS.filter(
            (f) => f.key === 'nonemployee_compensation' || f.key === 'federal_withholding',
          )
        : formType === '1099_int'
          ? TAX_LABEL_OPTIONS.filter(
              (f) => f.key === 'interest_income' || f.key === 'federal_withholding',
            )
          : formType === '1099_div'
            ? TAX_LABEL_OPTIONS.filter((f) =>
                ['ordinary_dividends', 'qualified_dividends', 'federal_withholding'].includes(
                  f.key,
                ),
              )
            : formType === 'schedule_c'
              ? TAX_LABEL_OPTIONS.filter((f) =>
                  ['business_income', 'business_expense'].includes(f.key),
                )
              : TAX_LABEL_OPTIONS;
  const fields = allowed.map((d) => extractField(text, d)).filter((v): v is TaxField => Boolean(v));
  const warnings: string[] = [];
  if (formType === 'unknown') warnings.push('Form type needs confirmation.');
  if (!taxYear) warnings.push('Tax year was not confidently detected.');
  if (!fields.length)
    warnings.push('No labeled tax boxes were confidently extracted; review the source.');
  return {
    formType,
    formLabel: FORM_LABELS[formType],
    taxYear,
    fields,
    warnings,
    systemLinks: [
      { label: 'IRS forms and instructions', href: 'https://www.irs.gov/forms-instructions' },
      {
        label: 'IRS transcript information',
        href: 'https://www.irs.gov/individuals/get-transcript',
      },
      {
        label: 'IRS Modernized e-File schemas',
        href: 'https://www.irs.gov/e-file-providers/modernized-e-file-mef-schemas-and-business-rules',
      },
    ],
    disclaimer:
      'Extraction and reconciliation aid only. Confirm every value against the source and applicable tax-year instructions; this is not tax advice or e-filing software.',
  };
}
