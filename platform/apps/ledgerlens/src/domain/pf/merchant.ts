import { normalizeDescription } from '../../engine/money';

const POS_PREFIX =
  /^(SQ|TST|SP|PY|PAYPAL|AMZN|AMAZON|GOOGLE|UBER\s*EATS|DOORDASH|WMT|WM)\s*\*?\s*/i;

const TRAILING_LOCATION = /\s+[A-Z]{2}\s*$/;
const STORE_NUM = /\s+#?\d{3,6}\s*$/;

const KNOWN: Record<string, string> = {
  STARBUCKS: 'Starbucks',
  'BLUE BOTTLE': 'Blue Bottle Coffee',
  'BLUE BOTTLE COFFEE': 'Blue Bottle Coffee',
  'WHOLE FOODS': 'Whole Foods',
  TRADER: 'Trader Joe’s',
  "TRADER JOE'S": 'Trader Joe’s',
  'TRADER JOES': 'Trader Joe’s',
  NETFLIX: 'Netflix',
  SPOTIFY: 'Spotify',
  HULU: 'Hulu',
  COMCAST: 'Comcast',
  XFINITY: 'Xfinity',
  VERIZON: 'Verizon',
  TMOBILE: 'T-Mobile',
  'T-MOBILE': 'T-Mobile',
  ATT: 'AT&T',
  'AT&T': 'AT&T',
  COSTCO: 'Costco',
  TARGET: 'Target',
  WALMART: 'Walmart',
  AMAZON: 'Amazon',
  SHELL: 'Shell',
  CHEVRON: 'Chevron',
  UBER: 'Uber',
  LYFT: 'Lyft',
};

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Banks send garbage ("SQ *BLUE BOTTLE 8829 OAKLAND CA").
 * Cleaning this string is the biggest perceived-quality win.
 */
export function cleanMerchant(raw: string): string {
  let s = (raw || '').replace(/\s+/g, ' ').trim();
  s = s.replace(POS_PREFIX, '');
  s = s.replace(/[*#]+/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(TRAILING_LOCATION, '').trim();
  s = s.replace(STORE_NUM, '').trim();

  const norm = normalizeDescription(s);
  for (const [key, name] of Object.entries(KNOWN)) {
    if (norm.includes(key)) return name;
  }
  return titleCase(s) || 'Unknown merchant';
}

export function merchantMatchKey(rawOrClean: string): string {
  return normalizeDescription(cleanMerchant(rawOrClean) || rawOrClean);
}

const PHONE = /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g;
const DATE_FRAG = /\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g;

/**
 * Stable grouping key stored on pf_transactions.merchant_norm.
 * Strip phones, dates, store numbers — don't re-normalize at query time.
 */
export function merchantNorm(raw: string): string {
  let s = (raw || '').replace(PHONE, ' ').replace(DATE_FRAG, ' ');
  return merchantMatchKey(s);
}
