/**
 * Money and description normalization. Integer cents only — no floats in storage.
 * Port of engine/app/pipeline/normalize.py
 */

const AMOUNT_RE =
  /^\(?\s*[-+]?\s*[$€£]?\s*(?<num>\d{1,3}(?:[,.\s]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*\)?\s*(?<trail>[-+]|CR|DR)?\s*$/i;

const DATE_FORMATS: Array<{
  re: RegExp;
  parse: (m: RegExpMatchArray, periodEnd?: Date) => Date | null;
}> = [
  {
    re: /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
    parse: (m) => new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2])),
  },
  {
    re: /^(\d{1,2})\/(\d{1,2})\/(\d{2})$/,
    parse: (m) => {
      const yy = Number(m[3]);
      const year = yy >= 70 ? 1900 + yy : 2000 + yy;
      return new Date(year, Number(m[1]) - 1, Number(m[2]));
    },
  },
  {
    re: /^(\d{1,2})-(\d{1,2})-(\d{4})$/,
    parse: (m) => new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2])),
  },
  {
    re: /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
    parse: (m) => new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])),
  },
  {
    re: /^(\d{1,2})\/(\d{1,2})$/,
    parse: (m, periodEnd) => {
      if (!periodEnd) return null;
      let year = periodEnd.getFullYear();
      const month = Number(m[1]);
      const day = Number(m[2]);
      if (month === 12 && periodEnd.getMonth() === 0) year -= 1;
      return new Date(year, month - 1, day);
    },
  },
];

function isValidDate(d: Date): boolean {
  return !Number.isNaN(d.getTime());
}

/** Parse money into signed integer cents. Never returns a float. */
export function toCents(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s || s === '-' || s === '--') return null;

  const negativeParens = s.startsWith('(') && s.endsWith(')');
  const m = AMOUNT_RE.exec(s);
  if (!m?.groups?.num) return null;

  let num = m.groups.num;
  const trail = (m.groups.trail || '').toUpperCase();

  if (num.includes(',') && num.includes('.')) {
    num =
      num.lastIndexOf(',') > num.lastIndexOf('.')
        ? num.replace(/\./g, '').replace(',', '.')
        : num.replace(/,/g, '');
  } else if (num.includes(',')) {
    num = /,\d{1,2}$/.test(num) ? num.replace(',', '.') : num.replace(/,/g, '');
  }
  num = num.replace(/ /g, '');

  const value = Number(num);
  if (!Number.isFinite(value)) return null;

  let signed = value;
  const prefix = s.split(m.groups.num)[0] ?? '';
  if (negativeParens || prefix.includes('-') || trail === '-' || trail === 'DR') {
    signed = -Math.abs(value);
  }

  return Math.round(signed * 100);
}

export function toDate(
  raw: string | null | undefined,
  periodEnd?: Date | null,
): Date | null {
  if (!raw) return null;
  const s = String(raw).replace(/\s+/g, ' ').trim();
  for (const fmt of DATE_FORMATS) {
    const m = fmt.re.exec(s);
    if (!m) continue;
    const d = fmt.parse(m, periodEnd ?? undefined);
    if (d && isValidDate(d)) return d;
  }
  return null;
}

const NOISE: Array<[RegExp, string]> = [
  [/\b\d{6,}\b/g, ' '],
  [/\bX{2,}\d{2,4}\b/gi, ' '],
  [/\b\d{2}\/\d{2}(\/\d{2,4})?\b/g, ' '],
  [/\b(POS|ACH|DEBIT|CREDIT|PURCHASE|PMT|TRANSACTION)\b/gi, ' '],
  [/[\#*]+/g, ' '],
  [/\s{2,}/g, ' '],
];

export function normalizeDescription(raw: string): string {
  let s = (raw || '').toUpperCase();
  for (const [pattern, repl] of NOISE) {
    s = s.replace(pattern, repl);
  }
  return s.trim();
}

function portableHash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const hex = (h >>> 0).toString(16).padStart(8, '0');
  return `${hex}${hex}${hex}${hex}`;
}

export function dedupeKey(
  accountLast4: string | null | undefined,
  postDate: Date,
  amountCents: number,
  descriptionNorm: string,
): string {
  const blob = `${accountLast4 ?? ''}|${postDate.toISOString().slice(0, 10)}|${amountCents}|${descriptionNorm}`;
  return portableHash(blob);
}

export function centsToUsd(cents: number): string {
  const sign = cents < 0 ? '−' : '';
  return `${sign}$${(Math.abs(cents) / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
