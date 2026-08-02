/**
 * Bank descriptor cascade: channel → structural strip → dictionary → optional LLM.
 * User overrides always outrank automation. raw is never overwritten.
 */

export type DescriptorChannel =
  | 'pos_debit'
  | 'pos_credit'
  | 'atm'
  | 'ach_debit'
  | 'ach_credit'
  | 'loc_advance'
  | 'transfer'
  | 'check'
  | 'fee'
  | 'interest'
  | 'unknown';

export type MerchantDictEntry = {
  name: string;
  category: string;
  remote: boolean;
  userSet?: boolean;
};

export type DescriptorRecord = {
  raw: string;
  channel: DescriptorChannel;
  cardLast4: string | null;
  postedDate: string | null;
  isRefund: boolean;
  isCredit: boolean;
  checkNumber: string | null;
  counterAccount: string | null;
  merchantBlob: string | null;
  merchantName: string | null;
  merchantKey: string | null;
  category: string | null;
  storeNumber: string | null;
  city: string | null;
  state: string | null;
  locationRaw: string | null;
  locationIsMerchantHq: boolean;
  resolvedBy: 'rule' | 'dictionary' | 'dictionary_prefix' | 'llm' | 'user' | null;
  confidence: number;
  needsReview: boolean;
  needsLlm: boolean;
};

type ChannelDef = {
  id: DescriptorChannel;
  internal: boolean;
  re: RegExp;
  map: (m: RegExpMatchArray) => Partial<DescriptorRecord> & { blob?: string | null };
};

const CHANNELS: ChannelDef[] = [
  {
    id: 'pos_debit',
    internal: false,
    // Optional "Transaction" between card and date (NFCU / credit-union forms)
    re: /^POS\s*Debit\s*-?\s*Debit\s*Card\s*(\d{4})(?:\s+Transaction)?\s+(\d{2}-\d{2}-\d{2})\s+(.+)$/i,
    map: (m) => ({ cardLast4: m[1], postedDate: m[2], blob: m[3] }),
  },
  {
    id: 'pos_credit',
    internal: false,
    re: /^POS\s*Credit\s*-?\s*Debit\s*Card\s*(\d{4})(?:\s+Transaction)?\s+(\d{2}-\d{2}-\d{2})\s+(.+)$/i,
    map: (m) => ({ cardLast4: m[1], postedDate: m[2], blob: m[3], isRefund: true }),
  },
  {
    id: 'atm',
    internal: false,
    re: /^ATM\s+(?:Fee\s*-?\s*)?Withdrawal\s+(\d{2}-\d{2}-\d{2})\s+(.+)$/i,
    map: (m) => ({ postedDate: m[1], blob: m[2] }),
  },
  {
    id: 'atm',
    internal: false,
    re: /^ATM\s+(?:Withdrawal|Cash)\s*-?\s*(?:Debit\s*Card\s*(\d{4})\s+)?(\d{2}-\d{2}-\d{2})?\s*(.*)$/i,
    map: (m) => ({ cardLast4: m[1] ?? null, postedDate: m[2] ?? null, blob: m[3] }),
  },
  {
    id: 'ach_debit',
    internal: false,
    re: /^(?:ACH\s+Debit|Preauthorized\s+Debit|Electronic\s+Payment)\s*-?\s*(.+)$/i,
    map: (m) => ({ blob: m[1] }),
  },
  {
    id: 'ach_credit',
    internal: false,
    re: /^(?:ACH\s+Credit|Direct\s+Deposit|Deposit\s*-\s*ACH(?:\s+Paid\s+From)?)\s*-?\s*(.+)$/i,
    map: (m) => ({ blob: m[1], isCredit: true }),
  },
  {
    id: 'ach_credit',
    internal: false,
    re: /^Zelle\s+(CR)\s+(.+?)(?:\s+[A-Z]{2})?$/i,
    map: (m) => ({ blob: m[2], isCredit: true, counterAccount: m[2] }),
  },
  {
    id: 'ach_debit',
    internal: false,
    re: /^Zelle\s+(DB)\s+(.+?)(?:\s+[A-Z]{2})?$/i,
    map: (m) => ({ blob: m[2], counterAccount: m[2] }),
  },
  {
    id: 'loc_advance',
    internal: true,
    re: /Line\s+Of\s+Credit\s+Advance/i,
    map: () => ({ blob: null, counterAccount: 'Line of credit advance' }),
  },
  {
    id: 'transfer',
    internal: true,
    re: /^Transfer\s+(To|From)\s+(.+)$/i,
    map: (m) => ({ blob: null, counterAccount: m[2] }),
  },
  {
    id: 'check',
    internal: true,
    re: /^Check\s*#?\s*(\d+)/i,
    map: (m) => ({ blob: null, checkNumber: m[1] }),
  },
  {
    id: 'fee',
    internal: true,
    re: /\b(Service\s+Charge|Overdraft\s+Fee|NSF\s+Fee|Monthly\s+Fee)\b/i,
    map: (m) => ({ blob: null, counterAccount: m[1] }),
  },
  {
    id: 'interest',
    internal: true,
    re: /\b(Interest\s+(?:Paid|Charged)|Dividend)\b/i,
    map: () => ({ blob: null }),
  },
];

const US_STATES = new Set(
  (
    'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS ' +
    'MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR'
  ).split(' '),
);

const REMOTE_MERCHANTS =
  /^(apple|amazon|google|paypal|netflix|spotify|microsoft|uber|lyft|doordash|stripe|squareup)/i;

export const SEED_DICTIONARY: Record<string, MerchantDictEntry> = {
  heb: { name: 'H-E-B', category: 'Groceries', remote: false },
  applecashbalance: { name: 'Apple', category: 'Subscriptions', remote: true },
  apple: { name: 'Apple', category: 'Subscriptions', remote: true },
  amazon: { name: 'Amazon', category: 'Shopping', remote: true },
  amznmktp: { name: 'Amazon', category: 'Shopping', remote: true },
  walmart: { name: 'Walmart', category: 'Groceries', remote: false },
  target: { name: 'Target', category: 'Shopping', remote: false },
  shell: { name: 'Shell', category: 'Transport', remote: false },
  chevron: { name: 'Chevron', category: 'Transport', remote: false },
  netflixcom: { name: 'Netflix', category: 'Subscriptions', remote: true },
  spotify: { name: 'Spotify', category: 'Subscriptions', remote: true },
  pedernaleselectric: { name: 'Pedernales Electric', category: 'Utilities', remote: true },
  statefarm: { name: 'State Farm', category: 'Insurance', remote: true },
  cvspharmacy: { name: 'CVS Pharmacy', category: 'Healthcare', remote: false },
};

export function dictKey(blob: string | null | undefined): string {
  return String(blob || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]/g, '')
    .replace(/^(sq|tst|pp|paypal|sp|ci)/, '')
    .slice(0, 40);
}

/** Strip posted date + trailing amount/balance columns from a statement line. */
export function normalizeDescriptorLine(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^\d{2}-\d{2}(?:-\d{2})?\s+/, '')
    .replace(/\s+[\d,]+\.\d{2}-?(?:\s+[\d,]+\.\d{2})?\s*$/, '')
    .trim();
}

export function detectChannel(raw: string) {
  const s = normalizeDescriptorLine(raw);
  for (const c of CHANNELS) {
    const m = s.match(c.re);
    if (m) return { channel: c.id, internal: c.internal, ...c.map(m) };
  }
  return { channel: 'unknown' as const, internal: false, blob: s };
}

/** Longest-suffix city gazetteer (seed). Production: Overture / GeoNames. */
const CITY_GAZETTEER: Record<string, Set<string>> = {
  TX: new Set([
    'austin',
    'georgetown',
    'jarrell',
    'round rock',
    'dallas',
    'houston',
    'san antonio',
    'cedar park',
    'pflugerville',
  ]),
  CA: new Set(['los angeles', 'san francisco', 'cupertino', 'san jose']),
  MN: new Set(['minneapolis', 'saint paul', 'chanhassen']),
  OH: new Set(['columbus', 'cleveland', 'cincinnati']),
  AZ: new Set(['phoenix', 'tempe', 'scottsdale']),
};

const AGGREGATORS: Record<string, string> = {
  SQ: 'Square',
  TST: 'Toast',
  PP: 'PayPal',
  PAYPAL: 'PayPal',
  LTF: 'Life Time',
  KLARNA: 'Klarna',
  SP: 'Shopify',
  WPY: 'WePay',
  IC: 'Instacart',
};

const PHONE_CITY = /^\d{3}-\d{3}-\d{4}$/;
const WEB_CITY =
  /^(?:Www\.[A-Za-z0-9-]+|[A-Za-z0-9-]+\.(?:Com|Net|Org|Io|Co|Life))$/i;

export function stripStructure(blob: string | null | undefined) {
  if (!blob) {
    return {
      merchantBlob: null as string | null,
      storeNumber: null as string | null,
      city: null as string | null,
      cityConfidence: 0,
      state: null as string | null,
      locationRaw: null as string | null,
      aggregator: null as string | null,
      phone: null as string | null,
      website: null as string | null,
      needsLlm: false,
    };
  }

  let work = blob
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s+[\d,]+\.\d{2}-?(?:\s+[\d,]+\.\d{2})?\s*$/, '');
  let storeNumber: string | null = null;
  let state: string | null = null;
  let city: null | string = null;
  let cityConfidence = 0;
  let aggregator: string | null = null;
  let phone: string | null = null;
  let website: string | null = null;
  let needsLlm = false;

  const tokens = work.split(/\s+/).filter(Boolean);

  if (tokens.length && US_STATES.has(tokens[tokens.length - 1]!.toUpperCase())) {
    state = tokens.pop()!.toUpperCase();
  }

  if (tokens.length && PHONE_CITY.test(tokens[tokens.length - 1]!)) {
    phone = tokens.pop()!;
  } else if (tokens.length && WEB_CITY.test(tokens[tokens.length - 1]!)) {
    website = tokens.pop()!;
  } else if (state) {
    const pool = CITY_GAZETTEER[state] ?? new Set<string>();
    for (const n of [3, 2, 1]) {
      if (tokens.length < n) continue;
      const cand = tokens.slice(-n).join(' ').toLowerCase();
      if (pool.has(cand)) {
        city = tokens.slice(-n).join(' ');
        cityConfidence = 0.92;
        tokens.splice(-n, n);
        break;
      }
    }
    if (!city) {
      // Fallback heuristic only when gazetteer misses
      for (let n = Math.min(3, tokens.length - 1); n >= 1; n--) {
        const candidate = tokens.slice(-n).join(' ');
        if (/^[A-Za-z][A-Za-z\s.'-]+$/.test(candidate) && candidate.length <= 20) {
          city = candidate;
          cityConfidence = 0.45;
          needsLlm = true;
          tokens.splice(-n, n);
          break;
        }
      }
    }
  }

  work = tokens.join(' ').trim();

  const store = work.match(/\s*#\s*(\d{2,6})\b|\bSTORE\s+(\d{2,6})\b/i);
  if (store) {
    storeNumber = store[1] || store[2];
    work = work.replace(store[0], ' ').replace(/\s+/g, ' ').trim();
  }

  const agg = work.match(/^([A-Za-z][A-Za-z0-9.-]*)\s*\*\s*(.*)$/);
  if (agg) {
    const key = agg[1].toUpperCase().replace(/\.$/, '');
    if (AGGREGATORS[key]) {
      aggregator = AGGREGATORS[key];
      work = (agg[2] || agg[1]).trim();
    }
  }

  return {
    merchantBlob: work || null,
    storeNumber,
    city,
    cityConfidence,
    state,
    locationRaw: [city, state].filter(Boolean).join(' ') || phone || website || null,
    aggregator,
    phone,
    website,
    needsLlm,
  };
}

export function lookupMerchant(
  merchantBlob: string | null | undefined,
  dictionary: Record<string, MerchantDictEntry> = SEED_DICTIONARY,
) {
  const key = dictKey(merchantBlob);
  if (!key) return null;
  if (dictionary[key]) {
    return { ...dictionary[key], key, source: 'dictionary' as const, confidence: 0.98 };
  }
  for (const k of Object.keys(dictionary)) {
    if (k.length >= 4 && key.startsWith(k)) {
      return {
        ...dictionary[k],
        key,
        source: 'dictionary_prefix' as const,
        confidence: 0.88,
      };
    }
  }
  return null;
}

export function parseDescriptor(
  raw: string,
  dictionary: Record<string, MerchantDictEntry> = SEED_DICTIONARY,
): DescriptorRecord {
  const ch = detectChannel(raw);
  const base: DescriptorRecord = {
    raw,
    channel: ch.channel,
    cardLast4: ch.cardLast4 ?? null,
    postedDate: ch.postedDate ?? null,
    isRefund: Boolean(ch.isRefund),
    isCredit: Boolean(ch.isCredit),
    checkNumber: ch.checkNumber ?? null,
    counterAccount: ch.counterAccount ?? null,
    merchantBlob: null,
    merchantName: null,
    merchantKey: null,
    category: null,
    storeNumber: null,
    city: null,
    state: null,
    locationRaw: null,
    locationIsMerchantHq: false,
    resolvedBy: null,
    confidence: 0,
    needsReview: false,
    needsLlm: false,
  };

  if (ch.internal) {
    return {
      ...base,
      category: ch.channel === 'fee' ? 'Fees' : 'Transfer',
      resolvedBy: 'rule',
      confidence: 0.97,
      merchantName: ch.counterAccount ?? null,
    };
  }

  const st = stripStructure(ch.blob ?? null);
  const hit = lookupMerchant(st.merchantBlob, dictionary);
  const record: DescriptorRecord = {
    ...base,
    merchantBlob: st.merchantBlob,
    storeNumber: st.storeNumber,
    city: st.city,
    state: st.state,
    locationRaw: st.locationRaw,
  };

  if (!hit) {
    return {
      ...record,
      needsLlm: true,
      needsReview: true,
      confidence: st.cityConfidence >= 0.9 ? 0.55 : 0.2,
    };
  }

  const remote =
    hit.remote ||
    REMOTE_MERCHANTS.test(st.merchantBlob || '') ||
    Boolean(st.website || st.phone);
  return {
    ...record,
    merchantName: hit.name,
    merchantKey: hit.key,
    category: hit.category,
    locationIsMerchantHq: remote,
    city: remote ? null : st.city,
    resolvedBy: hit.source,
    confidence: remote
      ? hit.confidence
      : Math.min(hit.confidence, 0.55 + st.cityConfidence * 0.4),
    needsReview: hit.confidence < 0.9 || st.needsLlm,
    needsLlm: st.needsLlm && !remote,
  };
}

export function applyOverride(
  dictionary: Record<string, MerchantDictEntry>,
  opts: { merchantBlob: string; name: string; category: string; remote?: boolean },
) {
  const key = dictKey(opts.merchantBlob);
  return {
    dictionary: {
      ...dictionary,
      [key]: {
        name: opts.name,
        category: opts.category,
        remote: opts.remote ?? false,
        userSet: true,
      },
    },
    key,
    patch: {
      merchantName: opts.name,
      category: opts.category,
      merchantKey: key,
      resolvedBy: 'user' as const,
      confidence: 1,
      needsReview: false,
    },
  };
}

export function parseDescriptors(
  rawDescriptors: string[],
  dictionary: Record<string, MerchantDictEntry> = SEED_DICTIONARY,
) {
  const records = rawDescriptors.map((d) => parseDescriptor(d, dictionary));
  return {
    records,
    dictionary,
    reviewCount: records.filter((r) => r.needsReview).length,
  };
}

const DESCRIPTOR_HINT =
  /\b(POS\s*Debit|POS\s*Credit|ATM\s|ACH\s|Transfer\s|Zelle\s|Deposit\s*-\s*ACH|Direct\s+Deposit|Preauthorized|Check\s*#|Government\s+Shutdown)/i;

/** Pull likely transaction descriptor lines from statement text. */
export function extractDescriptorCandidates(text: string): string[] {
  // Lazy import avoided circular deps — inline chrome check mirrors statement-noise.
  const chrome =
    /\b(?:MARK\s*["']?X["']?\s*TO\s*CHANGE|DEPOSIT\s+VOUCHER|FOR\s+MAIL\s+USE|PAPERLESS\s+STATEMENTS|ITEMS\s+ON\s+REVERSE)\b/i;
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.length < 12 || !DESCRIPTOR_HINT.test(line) || chrome.test(line)) continue;
    // Keep posted date on the line when present — parsers strip it.
    const key = normalizeDescriptorLine(line).toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(line.replace(/\s+/g, ' '));
    if (out.length >= 120) break;
  }
  return out;
}
