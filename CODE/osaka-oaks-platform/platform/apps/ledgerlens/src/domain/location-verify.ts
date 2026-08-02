/**
 * Local merchant/place verification — no geocoding API in the hot path.
 * Seed places stand in for Overture (US) / Geolonia+法人番号 (JP).
 * Device GPS is an optional ranking signal, not proof of purchase.
 */

import { z } from 'zod';

export const deviceLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracyMeters: z.number().positive().optional(),
  capturedAt: z.string().datetime().optional(),
});

export const locationVerifyRequestSchema = z.object({
  query: z.string().min(1).max(400),
  merchantName: z.string().max(200).optional(),
  city: z.string().max(80).optional(),
  region: z.string().max(80).optional(),
  postalCode: z.string().max(20).optional(),
  country: z.enum(['US', 'JP', 'UNKNOWN']).optional(),
  storeNumber: z.string().max(40).optional(),
  deviceLocation: deviceLocationSchema.optional(),
  limit: z.number().int().min(1).max(10).optional(),
});

export type DeviceLocation = z.infer<typeof deviceLocationSchema>;
export type LocationVerifyRequest = z.infer<typeof locationVerifyRequestSchema>;

export type PlaceCandidate = {
  id: string;
  name: string;
  brand?: string;
  /** Truncated card-descriptor aliases (WMT, WAL-MART, …) */
  aliases?: string[];
  category?: string;
  formattedAddress: string;
  houseNumber?: string;
  street?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country: 'US' | 'JP';
  latitude: number;
  longitude: number;
  storeNumber?: string;
  source: 'seed' | 'overture' | 'geolonia' | 'nta' | 'user';
  /** ODbL/CDLA note for UI attribution */
  licenseNote?: string;
};

export type LocationMatchSignals = {
  nameSimilarity: number;
  storeNumberMatch: boolean;
  cityMatch: boolean;
  regionMatch: boolean;
  postalCodeMatch: boolean;
  distanceMeters: number | null;
  withinDeviceAccuracy: boolean;
};

export type RankedPlaceCandidate = PlaceCandidate & {
  score: number;
  signals: LocationMatchSignals;
};

export type LocationVerificationResult = {
  originalInput: string;
  normalizedName: string | null;
  status:
    | 'verified'
    | 'probable'
    | 'multiple_candidates'
    | 'not_found'
    | 'online_only';
  selectedCandidate: RankedPlaceCandidate | null;
  candidates: RankedPlaceCandidate[];
  confidence: number;
  verificationSignals: {
    localPlaceMatch: boolean;
    storeNumberMatch: boolean;
    cityMatch: boolean;
    deviceProximity: boolean;
  };
  notes: string[];
};

/** Seed POIs — replace with Overture Parquet / Geolonia offline index in production. */
export const PLACE_SEED: PlaceCandidate[] = [
  {
    id: 'seed:walmart-1303-georgetown-tx',
    name: 'Walmart Supercenter',
    brand: 'Walmart',
    category: 'retail',
    formattedAddress: '620 S Interstate 35, Georgetown, TX 78628',
    street: 'S Interstate 35',
    city: 'Georgetown',
    region: 'TX',
    postalCode: '78628',
    country: 'US',
    latitude: 30.633,
    longitude: -97.678,
    storeNumber: '1303',
    aliases: ['wmt', 'wal-mart', 'walmart supercenter', 'wm supercen'],
    source: 'seed',
    licenseNote: 'Seed data for local verify; swap for Overture places (CDLA-Permissive).',
  },
  {
    id: 'seed:heb-austin-tx',
    name: "H-E-B",
    brand: 'H-E-B',
    aliases: ['heb', 'h-e-b'],
    category: 'grocery',
    formattedAddress: 'Austin, TX',
    city: 'Austin',
    region: 'TX',
    country: 'US',
    latitude: 30.2672,
    longitude: -97.7431,
    source: 'seed',
  },
  {
    id: 'seed:raising-canes-austin-tx',
    name: "Raising Cane's",
    brand: "Raising Cane's",
    category: 'restaurant',
    formattedAddress: 'Austin, TX',
    city: 'Austin',
    region: 'TX',
    country: 'US',
    latitude: 30.29,
    longitude: -97.74,
    storeNumber: '0136',
    source: 'seed',
  },
  {
    id: 'seed:wells-fargo-austin-tx',
    name: 'Wells Fargo Bank',
    brand: 'Wells Fargo',
    category: 'bank',
    formattedAddress: 'Austin, TX',
    city: 'Austin',
    region: 'TX',
    country: 'US',
    latitude: 30.271,
    longitude: -97.743,
    source: 'seed',
  },
  {
    id: 'seed:joes-coffee-austin-tx',
    name: "Joe's Coffee",
    brand: "Joe's Coffee",
    category: 'cafe',
    formattedAddress: 'Austin, TX',
    city: 'Austin',
    region: 'TX',
    country: 'US',
    latitude: 30.2849,
    longitude: -97.7341,
    source: 'seed',
  },
  {
    id: 'seed:round-rock-tx',
    name: 'Round Rock',
    category: 'locality',
    formattedAddress: 'Round Rock, TX',
    city: 'Round Rock',
    region: 'TX',
    country: 'US',
    latitude: 30.5083,
    longitude: -97.6789,
    source: 'seed',
  },
  {
    id: 'seed:seven-eleven-tokyo',
    name: 'セブンイレブン',
    brand: '7-Eleven',
    category: 'convenience',
    formattedAddress: '東京都',
    city: '東京',
    region: '東京都',
    country: 'JP',
    latitude: 35.6812,
    longitude: 139.7671,
    source: 'seed',
    licenseNote: 'Seed; production: Geolonia ABR + 法人番号.',
  },
  {
    id: 'seed:lawson-osaka',
    name: 'ローソン',
    brand: 'Lawson',
    category: 'convenience',
    formattedAddress: '大阪府大阪市',
    city: '大阪',
    region: '大阪府',
    country: 'JP',
    latitude: 34.6937,
    longitude: 135.5023,
    source: 'seed',
  },
];

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/** Simple token-set similarity 0–1 (RapidFuzz stand-in until Python stage). */
export function tokenSetRatio(a: string, b: string): number {
  const A = new Set(tokenize(a));
  const B = new Set(tokenize(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  const union = A.size + B.size - inter;
  return union ? inter / union : 0;
}

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

function detectOnline(query: string): boolean {
  return (
    /\b(www\.|\.com|\.net|\.io|anthropic|openai|spotify|netflix)\b/i.test(query) ||
    /\d{3}-\d{3}-\d{4}/.test(query)
  );
}

function normalizeName(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/\b(SQ|TST|PP|SP|WPY|IC)\s*\*/i, '')
    .replace(/[#*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreCandidate(
  place: PlaceCandidate,
  req: LocationVerifyRequest,
  name: string,
): RankedPlaceCandidate {
  const nameTarget = `${place.brand ?? ''} ${place.name}`.trim();
  const aliasHit = (place.aliases ?? []).some((a) => {
    const q = name.toLowerCase();
    const m = (req.merchantName ?? '').toLowerCase();
    return q.includes(a) || m.includes(a) || tokenSetRatio(name, a) >= 0.5;
  });
  const nameSimilarity = Math.max(
    tokenSetRatio(name, nameTarget),
    tokenSetRatio(name, place.name),
    tokenSetRatio(req.merchantName ?? '', nameTarget),
    aliasHit ? 0.85 : 0,
  );

  const storeNumberMatch = Boolean(
    req.storeNumber &&
      place.storeNumber &&
      req.storeNumber.replace(/^0+/, '') === place.storeNumber.replace(/^0+/, ''),
  );
  const cityMatch = Boolean(
    req.city &&
      place.city &&
      tokenize(req.city).some((t) => tokenize(place.city!).includes(t)),
  );
  const regionMatch = Boolean(
    req.region &&
      place.region &&
      place.region.toUpperCase().includes(req.region.toUpperCase()),
  );
  const postalCodeMatch = Boolean(
    req.postalCode && place.postalCode && place.postalCode.startsWith(req.postalCode.slice(0, 5)),
  );

  let distanceMeters: number | null = null;
  let withinDeviceAccuracy = false;
  if (req.deviceLocation) {
    distanceMeters = haversineMeters(
      req.deviceLocation.latitude,
      req.deviceLocation.longitude,
      place.latitude,
      place.longitude,
    );
    const acc = req.deviceLocation.accuracyMeters ?? 150;
    withinDeviceAccuracy = distanceMeters <= Math.max(acc, 250);
  }

  // Weights from the architecture note (store # heavy, GPS modest).
  let score = 0;
  score += nameSimilarity * 25;
  if (storeNumberMatch) score += 30;
  if (cityMatch) score += 10;
  if (regionMatch) score += 10;
  if (postalCodeMatch) score += 10;
  if (withinDeviceAccuracy) score += 8;
  else if (distanceMeters != null && distanceMeters < 2000) score += 4;
  if (req.country && req.country !== 'UNKNOWN' && place.country === req.country) {
    score += 3;
  }

  // Cap to 0–100
  score = Math.min(100, Math.round(score * 100) / 100);

  return {
    ...place,
    score,
    signals: {
      nameSimilarity: Math.round(nameSimilarity * 1000) / 1000,
      storeNumberMatch,
      cityMatch,
      regionMatch,
      postalCodeMatch,
      distanceMeters: distanceMeters != null ? Math.round(distanceMeters) : null,
      withinDeviceAccuracy,
    },
  };
}

export function verifyLocation(
  req: LocationVerifyRequest,
  catalog: PlaceCandidate[] = PLACE_SEED,
): LocationVerificationResult {
  const notes: string[] = [];
  const name = normalizeName(req.merchantName || req.query);
  if (detectOnline(req.query) || detectOnline(name)) {
    return {
      originalInput: req.query,
      normalizedName: name || null,
      status: 'online_only',
      selectedCandidate: null,
      candidates: [],
      confidence: 0.85,
      verificationSignals: {
        localPlaceMatch: false,
        storeNumberMatch: false,
        cityMatch: false,
        deviceProximity: false,
      },
      notes: ['Descriptor looks card-not-present / online — skip place geocode.'],
    };
  }

  const country = req.country ?? 'UNKNOWN';
  const pool =
    country === 'UNKNOWN'
      ? catalog
      : catalog.filter((p) => p.country === country);

  const limit = req.limit ?? 5;
  const ranked = pool
    .map((p) => scoreCandidate(p, req, name))
    .filter((p) => p.score >= 12 || p.signals.storeNumberMatch)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (!ranked.length) {
    notes.push(
      'No local place match. Load Overture (US) or Geolonia/法人番号 (JP) for broader coverage.',
    );
    return {
      originalInput: req.query,
      normalizedName: name || null,
      status: 'not_found',
      selectedCandidate: null,
      candidates: [],
      confidence: 0.1,
      verificationSignals: {
        localPlaceMatch: false,
        storeNumberMatch: false,
        cityMatch: false,
        deviceProximity: false,
      },
      notes,
    };
  }

  const top = ranked[0];
  const closeSecond = ranked[1] && top.score - ranked[1].score < 8;
  let status: LocationVerificationResult['status'] = 'probable';
  if (top.score >= 70 && (top.signals.storeNumberMatch || top.signals.cityMatch)) {
    status = 'verified';
  } else if (closeSecond || ranked.length > 1) {
    status = 'multiple_candidates';
  }

  if (req.deviceLocation) {
    notes.push(
      'Device GPS ranks nearby stores; it does not prove the card was used there.',
    );
  }

  const confidence = Math.min(0.98, top.score / 100);

  return {
    originalInput: req.query,
    normalizedName: name || null,
    status,
    selectedCandidate: status === 'multiple_candidates' ? null : top,
    candidates: ranked,
    confidence,
    verificationSignals: {
      localPlaceMatch: true,
      storeNumberMatch: ranked.some((c) => c.signals.storeNumberMatch),
      cityMatch: ranked.some((c) => c.signals.cityMatch),
      deviceProximity: ranked.some((c) => c.signals.withinDeviceAccuracy),
    },
    notes,
  };
}
