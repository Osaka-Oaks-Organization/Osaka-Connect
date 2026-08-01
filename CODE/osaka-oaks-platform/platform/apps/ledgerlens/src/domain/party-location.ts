import {
  extractDescriptorCandidates,
  parseDescriptors,
  type DescriptorRecord,
} from './descriptor-parser';

export type MerchantPlace = {
  name: string;
  key: string | null;
  location: string | null;
  city: string | null;
  state: string | null;
  storeNumber: string | null;
  locationIsMerchantHq: boolean;
  count: number;
  confidence: number;
};

export type PartyLocationInfo = {
  /** Issuing institution or company on the statement header */
  company: string | null;
  companyConfidence: number;
  /** Mailing / service address block from the document */
  addressRaw: string | null;
  city: string | null;
  state: string | null;
  postal: string | null;
  /** Distinct merchants found in transaction descriptors */
  merchants: MerchantPlace[];
};

const COMPANY_PATTERNS: Array<{ re: RegExp; name: string; confidence: number }> = [
  { re: /\bNavy\s+Federal(?:\s+Credit\s+Union)?\b/i, name: 'Navy Federal Credit Union', confidence: 0.95 },
  { re: /\bNFCU\b/i, name: 'Navy Federal Credit Union', confidence: 0.9 },
  { re: /\bChase\b(?:\s+Bank)?/i, name: 'Chase', confidence: 0.9 },
  { re: /\bBank\s+of\s+America\b/i, name: 'Bank of America', confidence: 0.9 },
  { re: /\bWells\s+Fargo\b/i, name: 'Wells Fargo', confidence: 0.9 },
  { re: /\bCapital\s+One\b/i, name: 'Capital One', confidence: 0.9 },
  { re: /\bAmerican\s+Express\b|\bAmex\b/i, name: 'American Express', confidence: 0.9 },
  { re: /\bCiti(?:bank)?\b/i, name: 'Citi', confidence: 0.88 },
  { re: /\bUSAA\b/, name: 'USAA', confidence: 0.9 },
  { re: /\bSoFi\b/, name: 'SoFi', confidence: 0.88 },
  { re: /\bPedernales\s+Electric\b/i, name: 'Pedernales Electric', confidence: 0.9 },
  { re: /\bState\s+Farm\b/i, name: 'State Farm', confidence: 0.9 },
  { re: /\bH-?E-?B\b/i, name: 'H-E-B', confidence: 0.85 },
];

const US_STATES =
  'AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC';

/** City ST 12345 or City, ST 12345 */
const CITY_STATE_ZIP = new RegExp(
  `\\b([A-Za-z][A-Za-z.\\s'-]{1,28}?)[,\\s]+(${US_STATES})\\s+(\\d{5}(?:-\\d{4})?)\\b`,
  'i',
);

const PO_BOX = /\bP\.?\s*O\.?\s*BOX\s+\d+\b/i;

export function extractCompany(
  text: string,
  filename?: string,
): { company: string | null; confidence: number } {
  const blob = `${filename ?? ''}\n${text.slice(0, 3500)}`;
  for (const p of COMPANY_PATTERNS) {
    if (p.re.test(blob)) return { company: p.name, confidence: p.confidence };
  }
  // Header-ish ALL CAPS org line near top
  const firstLines = text.split(/\r?\n/).slice(0, 12);
  for (const line of firstLines) {
    const t = line.trim();
    if (
      t.length >= 8 &&
      t.length <= 60 &&
      /^(?:[A-Z][A-Z0-9&'.,\s-]{6,})$/.test(t) &&
      !/STATEMENT|ACCOUNT|PAGE|MEMBER|DATE/.test(t)
    ) {
      return { company: t.replace(/\s+/g, ' '), confidence: 0.55 };
    }
  }
  return { company: null, confidence: 0 };
}

export function extractMailingLocation(text: string): {
  addressRaw: string | null;
  city: string | null;
  state: string | null;
  postal: string | null;
} {
  const head = text.slice(0, 4500);
  const m = head.match(CITY_STATE_ZIP);
  if (m) {
    const city = m[1].replace(/\s+/g, ' ').trim();
    const state = m[2].toUpperCase();
    const postal = m[3];
    // Prefer a nearby PO BOX line for addressRaw
    const before = head.slice(Math.max(0, (m.index ?? 0) - 120), m.index ?? 0);
    const po = before.match(PO_BOX)?.[0] ?? null;
    return {
      addressRaw: [po, `${city}, ${state} ${postal}`].filter(Boolean).join(' · '),
      city,
      state,
      postal,
    };
  }
  const poOnly = head.match(PO_BOX)?.[0] ?? null;
  return {
    addressRaw: poOnly,
    city: null,
    state: null,
    postal: null,
  };
}

function rollupMerchants(records: DescriptorRecord[]): MerchantPlace[] {
  const map = new Map<string, MerchantPlace>();
  for (const r of records) {
    if (!r.merchantName && !r.merchantBlob) continue;
    const key = r.merchantKey || r.merchantName || r.merchantBlob || 'unknown';
    const loc = r.locationIsMerchantHq
      ? r.locationRaw
        ? `${r.locationRaw} (merchant HQ)`
        : 'Merchant HQ'
      : r.locationRaw;
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      existing.confidence = Math.max(existing.confidence, r.confidence);
      if (!existing.storeNumber && r.storeNumber) existing.storeNumber = r.storeNumber;
      if (!existing.location && loc) existing.location = loc;
      continue;
    }
    map.set(key, {
      name: r.merchantName || r.merchantBlob || 'Unresolved',
      key: r.merchantKey,
      location: loc,
      city: r.locationIsMerchantHq ? null : r.city,
      state: r.state,
      storeNumber: r.storeNumber,
      locationIsMerchantHq: r.locationIsMerchantHq,
      count: 1,
      confidence: r.confidence,
    });
  }
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 40);
}

/**
 * Company/institution + mailing location + merchants from transaction lines.
 * Call on every upload so Review can show who/where without opening Processing.
 */
export function extractPartyLocation(
  text: string,
  filename?: string,
  institutionHint?: string | null,
): PartyLocationInfo {
  const { company, confidence } = extractCompany(text, filename);
  const mail = extractMailingLocation(text);
  const descriptors = parseDescriptors(extractDescriptorCandidates(text));
  const merchants = rollupMerchants(descriptors.records);
  // Prefer the canonical company match over a short classifier hint such as
  // "NFCU" or "Navy Federal" so aggregation does not split one institution.
  const resolvedCompany = company ?? institutionHint?.trim() ?? null;

  return {
    company: resolvedCompany,
    companyConfidence: company
      ? confidence
      : institutionHint?.trim()
        ? 0.85
        : 0,
    addressRaw: mail.addressRaw,
    city: mail.city,
    state: mail.state,
    postal: mail.postal,
    merchants,
  };
}

export function formatPartyLocationLine(info: PartyLocationInfo): string {
  const parts = [
    info.company,
    info.addressRaw ||
      [info.city, info.state, info.postal].filter(Boolean).join(', ') ||
      null,
  ].filter(Boolean);
  return parts.join(' · ') || 'Company / location not detected';
}
