/**
 * Institution & Location Extractor
 * 
 * Extracts company/merchant name and location information from financial documents.
 * This runs early in the pipeline to identify WHO issued the document and WHERE.
 */

export interface InstitutionInfo {
  name: string;
  normalizedName: string;
  confidence: number;
  location?: {
    address?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
    raw?: string;
  };
  contact?: {
    phone?: string;
    website?: string;
    email?: string;
  };
  identifiers?: {
    routingNumber?: string;
    institutionCode?: string;
    swiftCode?: string;
  };
}

/**
 * Known financial institutions with pattern matching
 */
const INSTITUTION_PATTERNS = [
  // Credit Unions
  {
    patterns: [/navy\s*federal\s*credit\s*union/i, /nfcu/i],
    name: 'Navy Federal Credit Union',
    normalized: 'navy_federal',
    type: 'credit_union',
  },
  {
    patterns: [/penfed/i, /pentagon\s*federal/i],
    name: 'Pentagon Federal Credit Union',
    normalized: 'pentagon_federal',
    type: 'credit_union',
  },
  
  // Major Banks
  {
    patterns: [/chase/i, /jpmorgan\s*chase/i, /jp\s*morgan/i],
    name: 'Chase',
    normalized: 'chase',
    type: 'bank',
  },
  {
    patterns: [/bank\s*of\s*america/i, /bofa/i, /boa\b/i],
    name: 'Bank of America',
    normalized: 'bank_of_america',
    type: 'bank',
  },
  {
    patterns: [/wells\s*fargo/i],
    name: 'Wells Fargo',
    normalized: 'wells_fargo',
    type: 'bank',
  },
  {
    patterns: [/citibank/i, /citi\b/i, /citicorp/i],
    name: 'Citibank',
    normalized: 'citibank',
    type: 'bank',
  },
  {
    patterns: [/capital\s*one/i],
    name: 'Capital One',
    normalized: 'capital_one',
    type: 'bank',
  },
  {
    patterns: [/us\s*bank/i, /u\.s\.\s*bank/i],
    name: 'U.S. Bank',
    normalized: 'us_bank',
    type: 'bank',
  },
  {
    patterns: [/pnc\s*bank/i, /pnc\b/i],
    name: 'PNC Bank',
    normalized: 'pnc',
    type: 'bank',
  },
  {
    patterns: [/td\s*bank/i, /toronto\s*dominion/i],
    name: 'TD Bank',
    normalized: 'td_bank',
    type: 'bank',
  },
  {
    patterns: [/ally\s*bank/i, /ally\s*financial/i],
    name: 'Ally Bank',
    normalized: 'ally',
    type: 'bank',
  },
  {
    patterns: [/discover/i, /discover\s*bank/i],
    name: 'Discover',
    normalized: 'discover',
    type: 'bank',
  },
  {
    patterns: [/usaa/i],
    name: 'USAA',
    normalized: 'usaa',
    type: 'bank',
  },
  
  // Credit Card Companies
  {
    patterns: [/american\s*express/i, /amex/i],
    name: 'American Express',
    normalized: 'american_express',
    type: 'credit_card',
  },
  {
    patterns: [/synchrony\s*bank/i, /synchrony/i],
    name: 'Synchrony Bank',
    normalized: 'synchrony',
    type: 'credit_card',
  },
  
  // Lenders
  {
    patterns: [/sofi/i],
    name: 'SoFi',
    normalized: 'sofi',
    type: 'lender',
  },
  {
    patterns: [/marcus\s*by\s*goldman\s*sachs/i, /marcus/i],
    name: 'Marcus by Goldman Sachs',
    normalized: 'marcus',
    type: 'lender',
  },
  {
    patterns: [/lending\s*club/i],
    name: 'LendingClub',
    normalized: 'lending_club',
    type: 'lender',
  },
  
  // Investment/Brokerage
  {
    patterns: [/fidelity/i],
    name: 'Fidelity Investments',
    normalized: 'fidelity',
    type: 'investment',
  },
  {
    patterns: [/vanguard/i],
    name: 'Vanguard',
    normalized: 'vanguard',
    type: 'investment',
  },
  {
    patterns: [/charles\s*schwab/i, /schwab/i],
    name: 'Charles Schwab',
    normalized: 'schwab',
    type: 'investment',
  },
  {
    patterns: [/e\*trade/i, /etrade/i],
    name: 'E*TRADE',
    normalized: 'etrade',
    type: 'investment',
  },
  {
    patterns: [/robinhood/i],
    name: 'Robinhood',
    normalized: 'robinhood',
    type: 'investment',
  },
];

/**
 * Extract institution name from document text
 */
export function extractInstitution(text: string): InstitutionInfo | null {
  const upperText = text.substring(0, 3000); // Check first 3KB
  
  // Try known patterns first
  for (const inst of INSTITUTION_PATTERNS) {
    for (const pattern of inst.patterns) {
      const match = upperText.match(pattern);
      if (match) {
        return {
          name: inst.name,
          normalizedName: inst.normalized,
          confidence: 0.95,
        };
      }
    }
  }
  
  // Try to extract from common statement headers
  const headerPatterns = [
    /(?:from|issued by|statement from)[:\s]+([A-Z][A-Za-z\s&.]+(?:Bank|Credit Union|Financial|Services))/i,
    /^([A-Z][A-Za-z\s&.]+(?:Bank|Credit Union|Financial|Services))/m,
  ];
  
  for (const pattern of headerPatterns) {
    const match = upperText.match(pattern);
    if (match && match[1]) {
      const name = match[1].trim();
      return {
        name,
        normalizedName: normalizeInstitutionName(name),
        confidence: 0.75,
      };
    }
  }
  
  return null;
}

/**
 * Extract location information from document text
 */
export function extractLocation(text: string): InstitutionInfo['location'] | null {
  const upperText = text.substring(0, 3000);
  
  // Pattern 1: Full address with zip
  const fullAddressPattern = /([0-9]+\s+[A-Za-z\s.]+),?\s+([A-Za-z\s]+),?\s+([A-Z]{2})\s+(\d{5}(?:-\d{4})?)/;
  const fullMatch = upperText.match(fullAddressPattern);
  if (fullMatch) {
    return {
      address: fullMatch[1].trim(),
      city: fullMatch[2].trim(),
      state: fullMatch[3],
      zip: fullMatch[4],
      country: 'US',
      raw: fullMatch[0],
    };
  }
  
  // Pattern 2: City, State ZIP
  const cityStatePattern = /([A-Za-z\s]+),?\s+([A-Z]{2})\s+(\d{5}(?:-\d{4})?)/;
  const cityMatch = upperText.match(cityStatePattern);
  if (cityMatch) {
    return {
      city: cityMatch[1].trim(),
      state: cityMatch[2],
      zip: cityMatch[3],
      country: 'US',
      raw: cityMatch[0],
    };
  }
  
  // Pattern 3: Just City, State
  const basicPattern = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*),\s+([A-Z]{2})\b/;
  const basicMatch = upperText.match(basicPattern);
  if (basicMatch) {
    return {
      city: basicMatch[1].trim(),
      state: basicMatch[2],
      country: 'US',
      raw: basicMatch[0],
    };
  }
  
  return null;
}

/**
 * Extract contact information
 */
export function extractContact(text: string): InstitutionInfo['contact'] | null {
  const contact: InstitutionInfo['contact'] = {};
  
  // Phone number
  const phonePattern = /(?:phone|call|contact|customer service)[:\s]+(?:\+?1[-.\s]?)?(\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4})/i;
  const phoneMatch = text.match(phonePattern);
  if (phoneMatch) {
    contact.phone = phoneMatch[1].replace(/\D/g, ''); // Keep only digits
  }
  
  // Website
  const websitePattern = /(?:www\.|https?:\/\/)([a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\.[a-zA-Z]{2,})?)/i;
  const websiteMatch = text.match(websitePattern);
  if (websiteMatch) {
    contact.website = websiteMatch[0];
  }
  
  // Email
  const emailPattern = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
  const emailMatch = text.match(emailPattern);
  if (emailMatch) {
    contact.email = emailMatch[1];
  }
  
  return Object.keys(contact).length > 0 ? contact : null;
}

/**
 * Extract routing number and other identifiers
 */
export function extractIdentifiers(text: string): InstitutionInfo['identifiers'] | null {
  const identifiers: InstitutionInfo['identifiers'] = {};
  
  // Routing number (9 digits)
  const routingPattern = /routing\s*(?:number|#)?[:\s]+(\d{9})/i;
  const routingMatch = text.match(routingPattern);
  if (routingMatch) {
    identifiers.routingNumber = routingMatch[1];
  }
  
  // SWIFT code
  const swiftPattern = /swift\s*(?:code)?[:\s]+([A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?)/i;
  const swiftMatch = text.match(swiftPattern);
  if (swiftMatch) {
    identifiers.swiftCode = swiftMatch[1];
  }
  
  return Object.keys(identifiers).length > 0 ? identifiers : null;
}

/**
 * Normalize institution name for database storage
 */
function normalizeInstitutionName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(bank|credit union|financial|services|inc|llc|corp)\b/gi, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .trim();
}

/**
 * Extract ALL institution information from document
 */
export function extractFullInstitutionInfo(text: string): InstitutionInfo | null {
  const institution = extractInstitution(text);
  if (!institution) return null;
  
  const location = extractLocation(text);
  const contact = extractContact(text);
  const identifiers = extractIdentifiers(text);
  
  return {
    ...institution,
    ...(location && { location }),
    ...(contact && { contact }),
    ...(identifiers && { identifiers }),
  };
}
