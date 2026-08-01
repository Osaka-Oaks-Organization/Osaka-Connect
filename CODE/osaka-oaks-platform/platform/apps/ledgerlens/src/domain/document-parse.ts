/**
 * Hybrid document parse contracts for LedgerLens.
 * Every extracted value keeps provenance so the owner can retain and audit it.
 */

export type DocumentType =
  | 'bank_statement'
  | 'credit_card_statement'
  | 'loan_statement'
  | 'pay_stub'
  | 'credit_report'
  | 'tax_form'
  | 'invoice'
  | 'receipt'
  | 'utility_bill'
  | 'insurance_document'
  | 'investment_statement'
  | 'share_statement'
  | 'unknown';

export type FinancialRecordType =
  | 'income'
  | 'expense'
  | 'debt_balance'
  | 'account_balance'
  | 'payment'
  | 'interest_rate'
  | 'credit_limit'
  | 'minimum_payment'
  | 'fee'
  | 'tax'
  | 'asset_value'
  | 'unknown';

export type ReviewStatus = 'unreviewed' | 'confirmed' | 'edited' | 'ignored';

export type ParserId =
  | 'native_pdf'
  | 'ocr'
  | 'regex'
  | 'key_value'
  | 'table'
  | 'classifier'
  | 'financial'
  | 'descriptor'
  | 'dictionary'
  | 'llm'
  | 'user'
  | 'generic';

export type BoundingBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/** Owner-retained envelope — never discard; re-parse from source when needed. */
export type DocumentOwnerMeta = {
  personId: string;
  documentId: string;
  filename: string;
  uploadedAt: string;
  retained: true;
  mimeType: string;
  byteLength: number;
  pageCount: number | null;
  documentType: DocumentType;
  documentTypeConfidence: number;
  institution: string | null;
  /** Company / merchant issuer on the document */
  company: string | null;
  companyConfidence: number;
  /** Mailing or service location */
  location: {
    addressRaw: string | null;
    city: string | null;
    state: string | null;
    postal: string | null;
  };
  /** Merchants found in transaction descriptors */
  merchants: Array<{
    name: string;
    location: string | null;
    storeNumber: string | null;
    count: number;
    locationIsMerchantHq: boolean;
  }>;
  parsersUsed: ParserId[];
  pipeline: string[];
};

export type ExtractedField = {
  id: string;
  key: string;
  label: string;
  rawText: string;
  normalizedValue: string | number | null;
  recordType: FinancialRecordType;
  confidence: number;
  reviewStatus: ReviewStatus;
  parser: ParserId;
  source: {
    page: number | null;
    context: string;
    boundingBox?: BoundingBox;
  };
};

export type FinancialRecord = {
  id: string;
  recordType: FinancialRecordType;
  description: string;
  amount: number | null;
  ratePct: number | null;
  frequency: string | null;
  accountHint: string | null;
  fieldIds: string[];
  confidence: number;
  reviewStatus: ReviewStatus;
};

export type ParserWarning = {
  code: string;
  message: string;
  severity: 'info' | 'warn' | 'error';
};

export type ParserResult = {
  documentType: DocumentType;
  confidence: number;
  institution: string | null;
  fields: ExtractedField[];
  records: FinancialRecord[];
  warnings: ParserWarning[];
  /** Pretty-printable aggregate for review / export */
  aggregate: {
    fieldCount: number;
    recordCount: number;
    needsReview: number;
    byRecordType: Record<string, number>;
    totals: {
      income: number;
      expense: number;
      debt: number;
    };
  };
};

/** Stable pretty JSON for owner export / Processing tab. */
export function toPrettyJson(value: unknown, space = 2): string {
  return JSON.stringify(value, null, space);
}

export function uid(): string {
  return crypto.randomUUID();
}
