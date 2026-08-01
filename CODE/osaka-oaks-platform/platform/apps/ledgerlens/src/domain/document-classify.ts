import type { DocumentType } from './document-parse';
import { classifyStatement } from './statement-pipeline';

type Rule = {
  type: DocumentType;
  confidence: number;
  all?: string[];
  any: string[];
};

const RULES: Rule[] = [
  {
    type: 'pay_stub',
    confidence: 0.9,
    any: ['pay stub', 'earnings statement', 'gross pay', 'net pay', 'ytd'],
  },
  {
    type: 'credit_report',
    confidence: 0.92,
    any: ['credit report', 'equifax', 'experian', 'transunion', 'fico'],
  },
  {
    type: 'loan_statement',
    confidence: 0.88,
    any: ['loan number', 'remaining balance', 'loan statement', 'principal balance'],
  },
  {
    type: 'credit_card_statement',
    confidence: 0.86,
    any: ['new balance', 'minimum payment', 'credit limit', 'trans date', 'post date'],
  },
  {
    type: 'bank_statement',
    confidence: 0.84,
    any: ['beginning balance', 'ending balance', 'deposits', 'withdrawals', 'account summary'],
  },
  {
    type: 'utility_bill',
    confidence: 0.8,
    any: ['kwh', 'therms', 'utility', 'service address', 'amount due'],
  },
  {
    type: 'insurance_document',
    confidence: 0.8,
    any: ['policy number', 'premium', 'coverage', 'deductible'],
  },
  {
    type: 'invoice',
    confidence: 0.78,
    any: ['invoice number', 'bill to', 'amount due', 'subtotal'],
  },
  {
    type: 'receipt',
    confidence: 0.75,
    any: ['subtotal', 'sales tax', 'thank you for shopping', 'receipt'],
  },
  {
    type: 'tax_form',
    confidence: 0.9,
    any: ['form w-2', 'form 1099', 'department of the treasury', 'irs'],
  },
  {
    type: 'investment_statement',
    confidence: 0.82,
    any: ['portfolio', 'market value', 'securities', 'brokerage'],
  },
];

const INSTITUTION_RE =
  /\b(NFCU|Navy Federal|Chase|Amex|American Express|Capital One|Wells Fargo|Bank of America|Citi|USAA|SoFi|H-E-B|Pedernales)\b/i;

export function inferInstitution(text: string, filename?: string): string | null {
  const blob = `${filename ?? ''}\n${text.slice(0, 2000)}`;
  return blob.match(INSTITUTION_RE)?.[1] ?? null;
}

export function classifyDocument(
  text: string,
  filename?: string,
): { documentType: DocumentType; confidence: number } {
  const legacy = classifyStatement(text);
  if (legacy === 'loan_statement') {
    return { documentType: 'loan_statement', confidence: 0.9 };
  }
  if (legacy === 'credit_card') {
    return { documentType: 'credit_card_statement', confidence: 0.9 };
  }
  if (legacy === 'share_statement') {
    return { documentType: 'share_statement', confidence: 0.88 };
  }

  const hay = `${filename ?? ''} ${text.slice(0, 4000)}`.toLowerCase();
  for (const rule of RULES) {
    if (rule.all && !rule.all.every((t) => hay.includes(t))) continue;
    if (rule.any.some((t) => hay.includes(t))) {
      return { documentType: rule.type, confidence: rule.confidence };
    }
  }
  return { documentType: 'unknown', confidence: 0.25 };
}
