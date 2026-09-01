export function money(n: number, opts?: { signed?: boolean }): string {
  const abs = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (opts?.signed) {
    if (n > 0) return `+$${abs}`;
    if (n < 0) return `−$${abs}`;
  }
  return `$${abs}`;
}

/**
 * Turn bare decimals in OCR/statement text into USD, without doubling `$`.
 * `2943.20` and `$2943.20` both become `$2,943.20`.
 */
export function formatDecimalsAsUsd(text: string): string {
  return text.replace(
    /(\$|USD\s*)?(-?\d{1,3}(?:,\d{3})+\.\d{2}|-?\d+\.\d{2})\b/gi,
    (_full, _prefix: string | undefined, raw: string) => {
      const n = Number(raw.replace(/,/g, ''));
      if (!Number.isFinite(n)) return _full;
      return n < 0 ? money(n, { signed: true }) : money(n);
    },
  );
}

export type UsdPhrasePart = { text: string; bold: boolean };

const WORD = '[A-Za-z][A-Za-z0-9&./+-]{0,32}';
const USD = '[+\\-−]?\\$\\d{1,3}(?:,\\d{3})*\\.\\d{2}|[+\\-−]?\\$\\d+\\.\\d{2}';
const USD_PHRASE_RE = new RegExp(`(?:(${WORD})\\s+)?(${USD})`, 'g');

function escapeRe(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Split OCR text so the label word + `$` + digits render as one bold phrase. */
export function splitUsdPhrases(text: string): UsdPhrasePart[] {
  const formatted = formatDecimalsAsUsd(text.replace(/\s+/g, ' ').trim());
  const parts: UsdPhrasePart[] = [];
  let last = 0;
  USD_PHRASE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = USD_PHRASE_RE.exec(formatted)) !== null) {
    if (match.index > last) {
      parts.push({ text: formatted.slice(last, match.index), bold: false });
    }
    parts.push({ text: match[0], bold: true });
    last = match.index + match[0].length;
  }
  if (last < formatted.length) {
    parts.push({ text: formatted.slice(last), bold: false });
  }
  return parts.length ? parts : [{ text: formatted, bold: false }];
}

/** `PAY $2,943.20` — the word immediately before this amount, plus `$` and digits. */
export function labelAmountPhrase(context: string, amount: number): string {
  const formatted = formatDecimalsAsUsd(context.replace(/\s+/g, ' ').trim());
  const usd = money(Math.abs(amount));
  const re = new RegExp(`(?:${WORD}\\s+)?${escapeRe(usd)}`);
  const match = formatted.match(re);
  return match?.[0]?.trim() || usd;
}

const LABEL_ALIAS: Record<string, string> = {
  'net pay': 'Net pay',
  'regular pay': 'Regular pay',
  'gross pay': 'Gross pay',
  'overtime': 'Overtime',
  'federal': 'Federal tax',
  'federal tax': 'Federal tax',
  'state tax': 'State tax',
  'taxable wages': 'Taxable wages',
  'nontaxable wages': 'Nontaxable wages',
  'medicare': 'Medicare',
  'social security': 'Social Security',
  'deferred': 'Deferred wages',
  'tsp': 'TSP',
  'fers': 'FERS retirement',
};

const LABEL_STOP = new Set([
  'current',
  'year',
  'date',
  'to',
  'of',
  'the',
  'and',
  'ytd',
  'a',
  'for',
  'in',
  'on',
  'at',
  'by',
  'from',
  'type',
  'hours',
  'day',
  'page',
]);

function titleCaseWords(value: string): string {
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Short ledger name from OCR context, e.g. `AEIC NET PAY $2,097.22` → `Net pay`. */
export function suggestLedgerLabel(context: string, amount: number): string {
  const formatted = formatDecimalsAsUsd(context.replace(/\s+/g, ' ').trim());
  const usd = money(Math.abs(amount));
  const idx = formatted.indexOf(usd);
  const before = (idx >= 0 ? formatted.slice(0, idx) : formatted)
    .replace(/[+−\-]?\$[\d,]+\.\d{2}/g, ' ')
    .replace(/\b\d+(\.\d+)?\b/g, ' ')
    .replace(/[^A-Za-z\s&./-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = before.split(/\s+/).filter((w) => w.length > 1 && !LABEL_STOP.has(w.toLowerCase()));
  const candidates = [
    words.slice(-3).join(' ').toLowerCase(),
    words.slice(-2).join(' ').toLowerCase(),
    words[words.length - 1]?.toLowerCase() ?? '',
  ];
  for (const key of candidates) {
    if (key && LABEL_ALIAS[key]) return LABEL_ALIAS[key];
  }
  const picked = words.slice(-2).join(' ') || words[words.length - 1] || '';
  return picked ? titleCaseWords(picked) : 'Paystub amount';
}

export function monthKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
