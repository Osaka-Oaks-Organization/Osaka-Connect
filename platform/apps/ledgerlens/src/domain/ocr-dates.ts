/**
 * Pull calendar dates out of OCR / statement text (US-first).
 */

export type OcrDateHit = {
  iso: string;
  raw: string;
  index: number;
};

const MONTH_INDEX: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function isoDateParts(year: number, month: number, day: number): string | null {
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return `${year}-${pad(month)}-${pad(day)}`;
}

function yearFromTwoDigit(yy: number): number {
  return yy >= 70 ? 1900 + yy : 2000 + yy;
}

function pushDate(out: OcrDateHit[], seen: Set<string>, iso: string | null, raw: string, index: number) {
  if (!iso) return;
  const key = `${iso}|${index}`;
  if (seen.has(key)) return;
  seen.add(key);
  out.push({ iso, raw, index });
}

export function extractOcrDates(text: string): OcrDateHit[] {
  const out: OcrDateHit[] = [];
  const seen = new Set<string>();

  const isoRe = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g;
  let match: RegExpExecArray | null;
  while ((match = isoRe.exec(text)) !== null) {
    pushDate(
      out,
      seen,
      isoDateParts(Number(match[1]), Number(match[2]), Number(match[3])),
      match[0],
      match.index,
    );
  }

  const slashRe = /\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})\b/g;
  while ((match = slashRe.exec(text)) !== null) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    let year = Number(match[3]);
    if (year < 100) year = yearFromTwoDigit(year);
    // US: month/day/year. If first part > 12, treat as day/month.
    const month = a > 12 ? b : a;
    const day = a > 12 ? a : b;
    pushDate(out, seen, isoDateParts(year, month, day), match[0], match.index);
  }

  const monthFirst =
    /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi;
  while ((match = monthFirst.exec(text)) !== null) {
    const month = MONTH_INDEX[match[1].toLowerCase().replace('.', '')];
    pushDate(
      out,
      seen,
      isoDateParts(Number(match[3]), month, Number(match[2])),
      match[0],
      match.index,
    );
  }

  const dayFirst =
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?,?\s+(\d{4})\b/gi;
  while ((match = dayFirst.exec(text)) !== null) {
    const month = MONTH_INDEX[match[2].toLowerCase().replace('.', '')];
    pushDate(
      out,
      seen,
      isoDateParts(Number(match[3]), month, Number(match[1])),
      match[0],
      match.index,
    );
  }

  return out.sort((a, b) => a.index - b.index);
}

const LABELED_DATE =
  /(?:statement\s+date|stmt\s+date|pay\s+date|payment\s+date|period\s+ending|pay\s+period\s+end(?:ing)?|as\s+of|invoice\s+date|bill\s+date|due\s+date|date\s+paid|post(?:ing)?\s+date)[:\s]+([^\n]{6,32})/gi;

export function documentDateFromText(text: string): string | null {
  let match: RegExpExecArray | null;
  LABELED_DATE.lastIndex = 0;
  while ((match = LABELED_DATE.exec(text)) !== null) {
    const hits = extractOcrDates(match[1]);
    if (hits[0]) return hits[0].iso;
  }
  const headerHits = extractOcrDates(text.slice(0, 2800));
  return headerHits[0]?.iso ?? null;
}

export function nearestOcrDate(
  text: string,
  aroundIndex: number,
  fallback?: string | null,
): string | null {
  const dates = extractOcrDates(text);
  if (!dates.length) return fallback ?? null;
  let best = dates[0];
  let bestDist = Math.abs(dates[0].index - aroundIndex);
  for (const hit of dates) {
    const dist = Math.abs(hit.index - aroundIndex);
    if (dist < bestDist) {
      best = hit;
      bestDist = dist;
    }
  }
  if (bestDist > 220 && fallback) return fallback;
  return best.iso;
}

export function dateSearchText(iso: string | null | undefined): string {
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  const monthNum = Number(month);
  const monthName = MONTH_NAMES[monthNum - 1] ?? '';
  return [
    iso,
    `${month}/${day}/${year}`,
    `${Number(month)}/${Number(day)}/${year}`,
    `${month}-${day}-${year}`,
    `${monthName} ${Number(day)} ${year}`,
    `${monthName} ${day}`,
  ].join(' ');
}

export function uniqueIsoDates(dates: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const iso of dates) {
    if (!iso || seen.has(iso)) continue;
    seen.add(iso);
    out.push(iso);
  }
  return out.sort();
}
