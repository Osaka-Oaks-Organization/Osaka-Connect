/**
 * Military / DoD-style dates for statement review UI.
 * Storage: ISO YYYY-MM-DD. Display: DD MMM YYYY (e.g. 14 NOV 2025).
 */

const MONTHS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

const MONTH_INDEX: Record<string, number> = Object.fromEntries(
  MONTHS.map((m, i) => [m, i]),
);

/** Format ISO or parseable date → `14 NOV 2025`. */
export function toMilitaryDate(raw: string | null | undefined): string {
  const iso = toIsoDate(raw);
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return '—';
  return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}`;
}

/** Compact form `14NOV2025`. */
export function toMilitaryDateCompact(raw: string | null | undefined): string {
  return toMilitaryDate(raw).replace(/\s+/g, '');
}

/**
 * Normalize many bank formats → ISO YYYY-MM-DD.
 * Accepts MM-DD-YY, MM/DD/YYYY, YYYY-MM-DD, DD MMM YYYY, DDMMMYYYY.
 */
export function toIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (!s) return null;

  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return validIso(+m[1], +m[2], +m[3]);

  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) {
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return validIso(year, Number(m[1]), Number(m[2]));
  }

  m = s.match(/^(\d{1,2})\s*([A-Za-z]{3})\s*(\d{4})$/);
  if (m) {
    const mi = MONTH_INDEX[m[2].toUpperCase()];
    if (mi != null) return validIso(Number(m[3]), mi + 1, Number(m[1]));
  }

  m = s.match(/^(\d{2})([A-Za-z]{3})(\d{4})$/);
  if (m) {
    const mi = MONTH_INDEX[m[2].toUpperCase()];
    if (mi != null) return validIso(Number(m[3]), mi + 1, Number(m[1]));
  }

  // Spaced YMD from OCR: "2025 12 13"
  m = s.match(/^(\d{4})\s+(\d{1,2})\s+(\d{1,2})$/);
  if (m) return validIso(Number(m[1]), Number(m[2]), Number(m[3]));

  // MM-DD with implied year not allowed here — callers pass full year.
  return null;
}

function validIso(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Parse military or ISO for `<input type="date">` value. */
export function toDateInputValue(raw: string | null | undefined): string {
  return toIsoDate(raw) ?? '';
}
