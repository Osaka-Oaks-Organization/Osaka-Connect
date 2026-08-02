export type StatementCountry = 'US' | 'JP';

export type StatementTransaction = {
  itemType: string;
  transactionDate: string | null;
  postedDate: string | null;
  effectiveDate: string | null;
  description: string;
  amount: number | null;
  currencyCode: 'USD' | 'JPY';
};

export type StatementDetails = {
  country: StatementCountry;
  currencyCode: 'USD' | 'JPY';
  balanceType: string | null;
  rateEffectiveDates: string[];
  apr: number | null;
  dailyPeriodicRate: number | null;
  interestCharges: number[];
  interestRate: number | null;
  creditLimit: number | null;
  outstandingPrincipalBalance: number | null;
  outstandingInterestCharge: number | null;
  outstandingFees: number | null;
  totalOutstandingBalance: number | null;
  availableCredit: number | null;
  allDates: string[];
  transactions: StatementTransaction[];
};

export function normalizeJapaneseText(value: string): string {
  return value.normalize('NFKC').replace(/\u3000/g, ' ');
}

export function parseJapaneseDate(raw: string): string | null {
  const value = normalizeJapaneseText(raw).trim();
  let m = value.match(/^(令和|平成|昭和)(元|\d{1,2})年(\d{1,2})月(\d{1,2})日$/);
  if (m) {
    const base = m[1] === '令和' ? 2018 : m[1] === '平成' ? 1988 : 1925;
    return iso(base + (m[2] === '元' ? 1 : Number(m[2])), Number(m[3]), Number(m[4]));
  }
  m = value.match(/^([RHS])(\d{1,2})[./-](\d{1,2})[./-](\d{1,2})$/i);
  if (m) {
    const base = m[1].toUpperCase() === 'R' ? 2018 : m[1].toUpperCase() === 'H' ? 1988 : 1925;
    return iso(base + Number(m[2]), Number(m[3]), Number(m[4]));
  }
  m = value.match(/^(\d{4})[年./-](\d{1,2})[月./-](\d{1,2})日?$/);
  return m ? iso(Number(m[1]), Number(m[2]), Number(m[3])) : null;
}

function iso(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day
    ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    : null;
}

function money(text: string, labels: string[]): number | null {
  for (const label of labels) {
    const m = text.match(
      new RegExp(
        `${label}\\s*[:：]?\\s*(?:USD|JPY|[$¥￥])?\\s*([()\\-]?[\\d,]+(?:\\.\\d{1,2})?[)]?)`,
        'i',
      ),
    );
    if (!m) continue;
    const negative = m[1].includes('(') || m[1].startsWith('-');
    const n = Number(m[1].replace(/[(),-]/g, ''));
    if (Number.isFinite(n)) return negative ? -n : n;
  }
  return null;
}

function percent(text: string, labels: string[]): number | null {
  for (const label of labels) {
    const m = text.match(new RegExp(`${label}\\s*[:：]?\\s*([\\d.]+)\\s*%`, 'i'));
    if (m && Number.isFinite(Number(m[1]))) return Number(m[1]);
  }
  return null;
}

function detectCountry(text: string): StatementCountry {
  return /[\u3040-\u30ff\u3400-\u9fff]|令和|平成|昭和|円|振込|残高/.test(text) ? 'JP' : 'US';
}

export function parseStatementDetails(raw: string): StatementDetails {
  const text = normalizeJapaneseText(raw);
  const country = detectCountry(text);
  const currencyCode = country === 'JP' ? 'JPY' : 'USD';
  const dateTokens =
    text.match(
      /(?:令和|平成|昭和)(?:元|\d{1,2})年\d{1,2}月\d{1,2}日|[RHS]\d{1,2}[./-]\d{1,2}[./-]\d{1,2}|\d{4}[年./-]\d{1,2}[月./-]\d{1,2}日?|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/gi,
    ) ?? [];
  const allDates = [...new Set(dateTokens.map((d) => parseJapaneseDate(d) ?? d))];
  const effective = [
    ...text.matchAll(/(?:Rate\s+Effective\s+Date(?:\(s\))?|適用(?:開始)?日)\s*[:：]?\s*([^\n]+)/gi),
  ].flatMap((m) => (m[1].match(/\S+/g) ?? []).map((d) => parseJapaneseDate(d) ?? d));
  const balanceType = text.match(/Type\s+of\s+Balance\s*[:：]?\s*([^\n]+)/i)?.[1]?.trim() ?? null;

  return {
    country,
    currencyCode,
    balanceType,
    rateEffectiveDates: [...new Set(effective)],
    apr: percent(text, ['APR', 'Annual Percentage Rate', '年率']),
    dailyPeriodicRate: percent(text, ['Daily Periodic Rate', '日歩', '日次利率']),
    interestCharges: [
      ...text.matchAll(/Interest Charge(?:\(s\))?\s*[:：]?\s*[$¥￥]?\s*([\d,.]+)/gi),
    ].map((m) => Number(m[1].replace(/,/g, ''))),
    interestRate: percent(text, ['Interest Rate', '利率']),
    creditLimit: money(text, ['Credit Limit', '利用限度額', '極度額']),
    outstandingPrincipalBalance: money(text, ['Outstanding Principal Balance', '元金残高']),
    outstandingInterestCharge: money(text, ['Outstanding Interest Charge', '未払利息', '利息残高']),
    outstandingFees: money(text, ['Outstanding Fees', '未払手数料', '手数料残高']),
    totalOutstandingBalance: money(text, ['Total Outstanding Balance', '合計残高', '総残高']),
    availableCredit: money(text, ['Available Credit', '利用可能額']),
    allDates,
    transactions: parseTransactionLines(text, currencyCode),
  };
}

function parseTransactionLines(text: string, currencyCode: 'USD' | 'JPY'): StatementTransaction[] {
  const out: StatementTransaction[] = [];
  for (const line of text
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    const date = line.match(/^(\S+)\s+/)?.[1];
    const normalizedDate = date
      ? (parseJapaneseDate(date) ?? (/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(date) ? date : null))
      : null;
    if (!normalizedDate) continue;
    const amountMatch = line.match(/(?:USD|JPY|[$¥￥])?\s*([\-]?\d[\d,]*(?:\.\d{1,2})?)\s*$/);
    const amount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : null;
    const itemType = /振込|ACH|deposit/i.test(line)
      ? 'deposit'
      : /ATM|引出|withdraw/i.test(line)
        ? 'withdrawal'
        : /手数料|fee/i.test(line)
          ? 'fee'
          : /利息|interest/i.test(line)
            ? 'interest'
            : /振替|transfer/i.test(line)
              ? 'transfer'
              : /POS|購入|card/i.test(line)
                ? 'card_purchase'
                : 'transaction';
    out.push({
      itemType,
      transactionDate: normalizedDate,
      postedDate: normalizedDate,
      effectiveDate: null,
      description: line,
      amount,
      currencyCode,
    });
  }
  return out.slice(0, 500);
}
