export type CategoryKind =
  | 'income'
  | 'debt_payment'
  | 'expense'
  | 'transfer'
  | 'fee'
  | 'unknown';

export type AccountType =
  | 'checking'
  | 'savings'
  | 'credit_card'
  | 'loan'
  | 'unknown';

export type Cadence =
  | 'weekly'
  | 'biweekly'
  | 'semimonthly'
  | 'monthly'
  | 'quarterly'
  | 'irregular';

export type ExtractionTier = 'native' | 'local_ocr' | 'cloud_ocr' | 'manual';

export type StatementTxn = {
  index: number;
  page: number;
  postDate: string;
  descriptionRaw: string;
  descriptionNorm: string;
  amountCents: number;
  balanceCents: number | null;
  categoryCode?: string;
  categoryKind?: CategoryKind;
  ruleLayer?: string;
  confidence?: number;
  bbox?: { x0: number; top: number; x1: number; bottom: number };
  tier?: ExtractionTier;
};

export type RecurringStream = {
  name: string;
  cadence: Cadence;
  regularity: number;
  medianCents: number;
  monthlyEquivCents: number;
  observations: number;
  stability: number;
  firstSeen: string;
  lastSeen: string;
};

export type CardSnapshot = {
  name: string;
  last4?: string;
  balanceCents: number;
  creditLimitCents: number;
  aprBps?: number;
  monthlyPaymentCents?: number;
};
