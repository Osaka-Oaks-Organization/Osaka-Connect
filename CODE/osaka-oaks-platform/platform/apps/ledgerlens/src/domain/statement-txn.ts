/**
 * Normalized bank-statement transactions + country dispatch (US / JP).
 * Statement format is a property of the institution — same entity can hold both.
 */

export type StatementCountry = 'US' | 'JP' | 'UNKNOWN';

export type StatementCurrency = 'USD' | 'JPY' | 'EUR' | 'OTHER';

export type NormalizedStatementTxn = {
  id: string;
  country: StatementCountry;
  currency: StatementCurrency;

  postedDate: string | null;
  transactionDate: string | null;

  kind: string;
  cardLast4: string | null;

  descriptorRaw: string;
  merchantRaw: string | null;
  merchantClean: string | null;
  aggregator: string | null;
  storeNumber: string | null;

  city: string | null;
  /** US state or JP prefecture code */
  region: string | null;
  website: string | null;
  phone: string | null;

  counterparty: string | null;
  reference: string | null;

  /** Minor units: USD cents-aware values stay as decimal dollars; JPY is whole yen. */
  amount: number | null;
  /** Running balance printed on the transaction row. */
  balance: number | null;
  direction: 'credit' | 'debit' | null;

  confidence: number;
  needsLlm: boolean;
  notes: string[];
};

export function detectStatementCountry(
  text: string,
  hint?: StatementCountry | null,
): StatementCountry {
  if (hint === 'US' || hint === 'JP') return hint;
  const head = text.slice(0, 4000);
  if (/[\u3040-\u30ff\u4e00-\u9faf]|令和|平成|㈱|株式会社|ｶ\)|ﾊﾝｶｸ|円/.test(head)) {
    return 'JP';
  }
  if (/\b(POS Debit|ACH|Zelle|Debit Card|Checking|Credit Union)\b/i.test(head)) {
    return 'US';
  }
  return 'UNKNOWN';
}

export function currencyForCountry(country: StatementCountry): StatementCurrency {
  if (country === 'JP') return 'JPY';
  if (country === 'US') return 'USD';
  return 'OTHER';
}

/** Never divide JPY by 100 — drive off currency_code. */
export function parseAmountForCurrency(raw: string, currency: StatementCurrency): number | null {
  const cleaned = raw.replace(/[¥￥$,\s円]/g, '').replace(/^\((.*)\)$/, '-$1');
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  // JPY and similar have zero minor units in statement printing.
  if (currency === 'JPY') return Math.round(n);
  return n;
}
