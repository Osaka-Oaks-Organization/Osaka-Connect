import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

interface MerchantResolutionRequest {
  rawDescriptor: string;
  amount?: number;
  transactionDate?: string;
  
  lastKnownCity?: string;
  cardLast4?: string;
  deviceLocation?: {
    latitude: number;
    longitude: number;
  };
}

interface MerchantCandidate {
  id: string;
  name: string;
  brand?: string;
  category: string;
  
  address: {
    street?: string;
    city: string;
    state?: string;
    postalCode?: string;
    country: string;
  };
  
  location: {
    latitude: number;
    longitude: number;
  };
  
  storeNumber?: string;
  phone?: string;
  website?: string;
  
  matchScore: number;
  matchReasons: string[];
}

interface MerchantResolutionResult {
  status: 'verified' | 'probable' | 'multiple_candidates' | 'not_found' | 'online_only';
  
  selectedCandidate?: MerchantCandidate;
  candidates: MerchantCandidate[];
  
  verificationSignals: {
    storeNumberMatch: boolean;
    brandMatch: number;
    locationProximity?: number;
    addressMatch: number;
    postalCodeMatch: boolean;
    userHistoryMatch: boolean;
  };
  
  confidence: number;
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: MerchantResolutionRequest = await request.json();
    const { rawDescriptor, amount, transactionDate, lastKnownCity, deviceLocation } = body;

    if (!rawDescriptor?.trim()) {
      return NextResponse.json(
        { error: 'rawDescriptor is required' },
        { status: 400 }
      );
    }

    // Extract clues from descriptor
    const clues = extractMerchantClues(rawDescriptor);
    
    // Query merchant gazetteer
    const candidates = await queryMerchantGazetteer({
      ...clues,
      amount,
      transactionDate,
      lastKnownCity,
      deviceLocation,
      userId: session.user.id
    });

    // Score and rank candidates
    const scoredCandidates = candidates.map(candidate => ({
      ...candidate,
      matchScore: calculateMatchScore(candidate, clues, deviceLocation),
      matchReasons: generateMatchReasons(candidate, clues, deviceLocation)
    }));

    scoredCandidates.sort((a, b) => b.matchScore - a.matchScore);

    // Determine status
    let status: MerchantResolutionResult['status'] = 'not_found';
    if (scoredCandidates.length === 0) {
      // Check for online-only keywords
      if (/\b(online|web|digital|download|subscription)\b/i.test(rawDescriptor)) {
        status = 'online_only';
      }
    } else if (scoredCandidates[0].matchScore >= 0.9) {
      status = 'verified';
    } else if (scoredCandidates[0].matchScore >= 0.7) {
      status = 'probable';
    } else {
      status = 'multiple_candidates';
    }

    const result: MerchantResolutionResult = {
      status,
      selectedCandidate: scoredCandidates[0],
      candidates: scoredCandidates.slice(0, 5), // Top 5
      verificationSignals: {
        storeNumberMatch: !!clues.storeNumber && scoredCandidates[0]?.storeNumber === clues.storeNumber,
        brandMatch: calculateBrandSimilarity(clues.merchantName || '', scoredCandidates[0]?.brand || ''),
        locationProximity: deviceLocation && scoredCandidates[0]
          ? calculateDistance(
              deviceLocation.latitude,
              deviceLocation.longitude,
              scoredCandidates[0].location.latitude,
              scoredCandidates[0].location.longitude
            )
          : undefined,
        addressMatch: calculateAddressSimilarity(clues.city || '', scoredCandidates[0]?.address.city || ''),
        postalCodeMatch: !!clues.postalCode && scoredCandidants[0]?.address.postalCode === clues.postalCode,
        userHistoryMatch: await checkUserHistory(session.user.id, rawDescriptor)
      },
      confidence: scoredCandidates[0]?.matchScore || 0
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Merchant verification error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

interface MerchantClues {
  merchantName?: string;
  brand?: string;
  storeNumber?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

function extractMerchantClues(descriptor: string): MerchantClues {
  const clues: MerchantClues = {};
  
  // Extract store number patterns
  const storeNumberPatterns = [
    /#(\d{3,5})/,           // #1303
    /\bSTORE\s*(\d{3,5})/i, // STORE 1303
    /\b(\d{4,5})\b(?=\s|$)/ // Trailing 4-5 digit number
  ];
  
  for (const pattern of storeNumberPatterns) {
    const match = descriptor.match(pattern);
    if (match) {
      clues.storeNumber = match[1];
      break;
    }
  }

  // Extract city/state patterns
  const cityStateMatch = descriptor.match(/\b([A-Z][A-Za-z\s]{2,}),?\s*([A-Z]{2})\b/);
  if (cityStateMatch) {
    clues.city = cityStateMatch[1].trim();
    clues.state = cityStateMatch[2];
  }

  // Extract ZIP code
  const zipMatch = descriptor.match(/\b(\d{5})(?:-\d{4})?\b/);
  if (zipMatch) {
    clues.postalCode = zipMatch[1];
  }

  // Extract merchant name (first significant word sequence)
  const nameMatch = descriptor.match(/^([A-Z][A-Z\s&]{2,}?)(?:\s+#|\s+\d{4}|\s+[A-Z]{2}\b)/);
  if (nameMatch) {
    clues.merchantName = nameMatch[1].trim();
  } else {
    // Fallback: take first 2-4 words
    const words = descriptor.split(/\s+/).filter(w => w.length > 2);
    if (words.length > 0) {
      clues.merchantName = words.slice(0, Math.min(3, words.length)).join(' ');
    }
  }

  return clues;
}

async function queryMerchantGazetteer(params: MerchantClues & {
  amount?: number;
  transactionDate?: string;
  lastKnownCity?: string;
  deviceLocation?: { latitude: number; longitude: number };
  userId: string;
}): Promise<MerchantCandidate[]> {
  // This would query your PostgreSQL merchant_gazetteer table
  // Using pg_trgm for fuzzy name matching and PostGIS for spatial queries
  
  // Placeholder implementation
  const mockCandidates: MerchantCandidate[] = [
    {
      id: '1',
      name: 'Walmart Supercenter',
      brand: 'Walmart',
      category: 'retail',
      address: {
        street: '620 S Interstate 35',
        city: 'Georgetown',
        state: 'TX',
        postalCode: '78628',
        country: 'US'
      },
      location: {
        latitude: 30.6333,
        longitude: -97.6778
      },
      storeNumber: params.storeNumber || '1303',
      matchScore: 0,
      matchReasons: []
    }
  ];

  return mockCandidates;
}

function calculateMatchScore(
  candidate: MerchantCandidate,
  clues: MerchantClues,
  deviceLocation?: { latitude: number; longitude: number }
): number {
  let score = 0;
  let maxScore = 0;

  // Store number match (30 points)
  maxScore += 30;
  if (clues.storeNumber && candidate.storeNumber === clues.storeNumber) {
    score += 30;
  }

  // Merchant name similarity (25 points)
  maxScore += 25;
  if (clues.merchantName) {
    const nameSimilarity = calculateBrandSimilarity(
      clues.merchantName,
      candidate.brand || candidate.name
    );
    score += nameSimilarity * 25;
  }

  // Address match (20 points)
  maxScore += 20;
  if (clues.city) {
    const citySimilarity = calculateAddressSimilarity(clues.city, candidate.address.city);
    score += citySimilarity * 20;
  }

  // Postal code match (10 points)
  maxScore += 10;
  if (clues.postalCode && candidate.address.postalCode === clues.postalCode) {
    score += 10;
  }

  // State match (10 points)
  maxScore += 10;
  if (clues.state && candidate.address.state === clues.state) {
    score += 10;
  }

  // Device proximity (5 points) - only if within 50km
  if (deviceLocation) {
    maxScore += 5;
    const distance = calculateDistance(
      deviceLocation.latitude,
      deviceLocation.longitude,
      candidate.location.latitude,
      candidate.location.longitude
    );
    
    if (distance <= 50000) { // 50km
      score += Math.max(0, 5 * (1 - distance / 50000));
    }
  }

  return maxScore > 0 ? score / maxScore : 0;
}

function calculateBrandSimilarity(a: string, b: string): number {
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  const aNorm = normalize(a);
  const bNorm = normalize(b);
  
  if (aNorm === bNorm) return 1.0;
  if (bNorm.includes(aNorm) || aNorm.includes(bNorm)) return 0.9;
  
  // Simple Levenshtein-style similarity
  const maxLen = Math.max(aNorm.length, bNorm.length);
  if (maxLen === 0) return 0;
  
  let matches = 0;
  for (let i = 0; i < Math.min(aNorm.length, bNorm.length); i++) {
    if (aNorm[i] === bNorm[i]) matches++;
  }
  
  return matches / maxLen;
}

function calculateAddressSimilarity(a: string, b: string): number {
  return calculateBrandSimilarity(a, b);
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  // Haversine formula
  const R = 6371000; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

function generateMatchReasons(
  candidate: MerchantCandidate,
  clues: MerchantClues,
  deviceLocation?: { latitude: number; longitude: number }
): string[] {
  const reasons: string[] = [];

  if (clues.storeNumber && candidate.storeNumber === clues.storeNumber) {
    reasons.push(`Store number match: #${clues.storeNumber}`);
  }

  if (clues.merchantName) {
    const similarity = calculateBrandSimilarity(clues.merchantName, candidate.brand || candidate.name);
    if (similarity >= 0.8) {
      reasons.push('Strong brand name match');
    }
  }

  if (clues.city && calculateAddressSimilarity(clues.city, candidate.address.city) >= 0.8) {
    reasons.push(`City match: ${candidate.address.city}`);
  }

  if (clues.state && candidate.address.state === clues.state) {
    reasons.push(`State match: ${clues.state}`);
  }

  if (deviceLocation) {
    const distance = calculateDistance(
      deviceLocation.latitude,
      deviceLocation.longitude,
      candidate.location.latitude,
      candidate.location.longitude
    );
    
    if (distance <= 5000) {
      reasons.push('Within 5km of device location');
    } else if (distance <= 25000) {
      reasons.push('Within 25km of device location');
    }
  }

  return reasons;
}

async function checkUserHistory(userId: string, descriptor: string): Promise<boolean> {
  // Query merchant_resolution_cache table
  // Placeholder: return false
  return false;
}
