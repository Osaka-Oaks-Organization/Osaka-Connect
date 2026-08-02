/**
 * Regex patterns + parsers for statement review inputs.
 * Used for HTML pattern attrs, blur validation, and normalizing user edits.
 */

import { toIsoDate } from './military-date';

export const REVIEW_FIELD_PATTERNS = {
  /** 12.34 or 1234 */
  amount: String.raw`^\d{1,12}(?:\.\d{1,2})?$`,
  /** card / account last 4 */
  last4: String.raw`^\d{4}$`,
  /** account number digits */
  accountNumber: String.raw`^\d{4,17}$`,
  /** US state */
  state: String.raw`^[A-Za-z]{2}$`,
  /** city / place */
  city: String.raw`^[A-Za-z][A-Za-z0-9 .'/\-]{0,63}$`,
  /** merchant / company */
  merchant: String.raw`^[\w &.'*\-/#,()]{1,80}$`,
  /** store number */
  storeNumber: String.raw`^[A-Za-z0-9\-]{1,12}$`,
  /**
   * Military / bank dates:
   * 14 NOV 2025 | 14NOV2025 | 2025-11-14 | 11/14/2025 | 2025 12 13
   */
  date: String.raw`^(?:\d{2}\s?[A-Za-z]{3}\s?\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}\s+\d{1,2}\s+\d{1,2})$`,
} as const;

export type ReviewFieldKey = keyof typeof REVIEW_FIELD_PATTERNS;

export function reviewFieldRegex(key: ReviewFieldKey): RegExp {
  return new RegExp(REVIEW_FIELD_PATTERNS[key]);
}

export function isValidReviewField(key: ReviewFieldKey, value: string): boolean {
  if (!value.trim()) return true; // empty allowed; required checked separately
  return reviewFieldRegex(key).test(value.trim());
}

/** Normalize last4 — digits only, max 4. */
export function parseLast4(raw: string): string | null {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  return digits.length === 4 ? digits : digits.length ? digits : null;
}

/** Parse money string → absolute number or null if invalid. */
export function parseAmountInput(raw: string): number | null {
  const s = raw.trim().replace(/[$,\s]/g, '');
  if (!s) return null;
  if (!reviewFieldRegex('amount').test(s.replace(/^-/, ''))) return null;
  const n = Math.abs(Number(s));
  return Number.isFinite(n) ? n : null;
}

/** Parse date field (military / ISO / spaced YYYY MM DD) → ISO. */
export function parseDateInput(raw: string): string | null {
  return toIsoDate(raw.trim()) ?? parseSpacedYmd(raw.trim());
}

function parseSpacedYmd(s: string): string | null {
  const m = s.match(/^(\d{4})\s+(\d{1,2})\s+(\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Pull date + merchant from OCR junk like "2025 12 13 STMSSCM".
 */
export function splitDatedDescriptor(raw: string): {
  dateIso: string | null;
  merchant: string | null;
} {
  const s = raw.trim();
  const spaced = s.match(/^(\d{4}\s+\d{1,2}\s+\d{1,2})\s+(.+)$/);
  if (spaced) {
    return {
      dateIso: parseSpacedYmd(spaced[1]),
      merchant: spaced[2].trim() || null,
    };
  }
  const iso = s.match(/^(\d{4}-\d{2}-\d{2})\s+(.+)$/);
  if (iso) {
    return { dateIso: toIsoDate(iso[1]), merchant: iso[2].trim() || null };
  }
  return { dateIso: null, merchant: null };
}

/** Institution HQ mail cities that are not purchase locations. */
export function isInstitutionMailCity(city: string | null | undefined): boolean {
  if (!city) return false;
  return /^(merrifield|wilmington|sioux falls|phoenix|columbus)$/i.test(city.trim());
}
