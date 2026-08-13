/**
 * Osaka Oaks LLC — public company facts for GovCon pages (from SAM.gov entity record).
 * Only claim certifications with held: true. Counsel should review credentials before
 * external distribution. UEI/CAGE are public SAM identifiers.
 */

export type CertStatus = {
  id: string;
  label: string;
  held: boolean;
  note?: string;
};

function env(key: string): string | undefined {
  const v = process.env[key];
  return v && v.trim() ? v.trim() : undefined;
}

/** Prefer env override; otherwise use confirmed SAM defaults. */
function id(envKeys: string[], samDefault: string): string {
  for (const k of envKeys) {
    const v = env(k);
    if (v) return v;
  }
  return samDefault;
}

export const COMPANY = {
  legalName: 'OSAKA OAKS LLC',
  brandName: 'Osaka Oaks',
  productName: 'VeteransConnect',
  /** Marketing shorthand — see socioEconomic + certifications for precise claims. */
  entityType: 'Service-Disabled Veteran-Owned Small Business (SDVOSB)',
  location: 'Austin / Georgetown, TX',
  yearEstablished: env('NEXT_PUBLIC_YEAR_ESTABLISHED') ?? '2024',
  entityStartDate: 'Jul 2, 2024',
  fiscalYearEnd: 'Dec 31',
  /** VA market-research / capture reference (not a SAM field) */
  submissionId: env('NEXT_PUBLIC_SUBMISSION_ID') ?? 'S-6964',

  // SAM.gov Active Registration — Unique Entity ID / CAGE
  uei: id(['NEXT_PUBLIC_UEI', 'NEXT_PUBLIC_COMPANY_UEI'], 'MUGPMK51DFB4'),
  cage: id(['NEXT_PUBLIC_CAGE', 'NEXT_PUBLIC_COMPANY_CAGE'], '11WZ2'),
  samStatus: env('NEXT_PUBLIC_SAM_STATUS') ?? 'Active Registration',
  samPurpose: 'All Awards',
  samUrl: env('NEXT_PUBLIC_SAM_URL') ?? 'https://sam.gov/',
  samExpires: env('NEXT_PUBLIC_SAM_EXPIRES') ?? 'Apr 2, 2027',
  samActivationDate: 'Apr 6, 2026',
  samSubmissionDate: 'Apr 2, 2026',
  samInitialDate: 'Apr 24, 2025',
  samPublicSearchAuthorized: true,

  physicalAddress: '6212 Belgrave DR, Austin, Texas 78747-1721, United States',
  mailingAddress: '700 Crescent View Drive, Georgetown, Texas 78628, United States',
  url: 'https://osakaoaks.org',
  congressionalDistrict: 'Texas 35 (TX-35)',
  stateOfIncorporation: 'Texas, United States',
  entityStructure: 'Sole Proprietorship',
  organizationFactor: 'Limited Liability Company',
  profitStructure: 'For Profit Organization',
  entityTypeSam: 'Business or Organization',

  socioEconomic: [
    'Service-Disabled Veteran-Owned Business (SDVOSB)',
    'Veteran-Owned Business (VOB)',
    'Service-Disabled Veteran-Owned Business Joint Venture (SDVOSB JV)',
  ],

  primaryNaics: {
    code: '541512',
    title: 'Computer Systems Design Services',
  },
  secondaryNaics: [
    { code: '541519', title: 'Other Computer Related Services' },
    { code: '541511', title: 'Custom Computer Programming Services' },
    { code: '541513', title: 'Computer Facilities Management Services' },
  ],
  psc: [
    { code: 'DA01', title: 'IT and Telecom — Business Application / Application Development' },
    { code: 'DJ01', title: 'IT and Telecom — Security and Compliance' },
    { code: 'D302', title: 'IT and Telecom — Systems Development' },
  ],

  certifications: [
    {
      id: 'sdvosb',
      label: 'SDVOSB',
      // SAM socio-economic type listed. Confirm SBA VetCert before set-aside proposals.
      held: env('NEXT_PUBLIC_SDVOSB_HELD') !== 'false',
      note: 'SAM.gov socio-economic: SDVOSB / VOB / SDVOSB JV — verify VetCert for set-asides',
    },
    {
      id: 'vob',
      label: 'Veteran-Owned Business',
      held: env('NEXT_PUBLIC_VOB_HELD') !== 'false',
      note: 'SAM.gov socio-economic type',
    },
    {
      id: '8a',
      label: '8(a)',
      held: env('NEXT_PUBLIC_8A_HELD') === 'true',
      note: 'Do not display unless formally certified.',
    },
    {
      id: 'hubzone',
      label: 'HUBZone',
      held: env('NEXT_PUBLIC_HUBZONE_HELD') === 'true',
      note: 'Check Reps & Certs / SBA DSBS if applicable.',
    },
  ] satisfies CertStatus[],

  vehiclesNote:
    'Open Market / Available via teaming. Contract vehicle awards will be listed here when available.',

  businessSize:
    env('NEXT_PUBLIC_BUSINESS_SIZE') ??
    'Small-business intent under NAICS 541512 — confirm size standard before proposals',

  geographicService: 'United States — remote and on-site (Georgetown / Austin, TX base)',

  capabilityStatementPdf: '/capability-statement',

  serves: ['Federal civilian', 'Defense', 'State & local', 'Healthcare', 'Commercial'],

  differentiators: [
    'Veteran-founded, mission-aligned engineering',
    'Active DoD Secret clearance (founder)',
    'Partnership with Shaun Coombs (disabled veteran) and his organization',
    'Product + services: VeteransConnect and productized DevSecOps',
    'NIST-aligned evidence packages, SBOM / attestation on request',
    'Section 508 / accessibility designed in',
  ],

  contact: {
    contractsName: env('NEXT_PUBLIC_CONTRACTS_POC_NAME') ?? 'Melvin Jarrel Spiller',
    contractsTitle: 'Founder & Principal Engineer / Capture',
    contractsEmail: env('NEXT_PUBLIC_CONTRACTS_EMAIL') ?? null,
    contractsPhone: env('NEXT_PUBLIC_CONTRACTS_PHONE') ?? null,
    technicalName: env('NEXT_PUBLIC_TECH_POC_NAME') ?? 'Melvin Jarrel Spiller',
    technicalTitle: 'Principal Engineer',
    technicalEmail: env('NEXT_PUBLIC_TECH_EMAIL') ?? null,
  },

  leadership: {
    founder: {
      name: 'Melvin Jarrel Spiller',
      title: 'Founder & Principal Engineer',
      summary:
        'U.S. Marine Corps veteran — Field Radio Operator (MOS 0621); served in Japan. Active DoD Secret clearance. 10+ years engineering across federal, public-sector, and enterprise environments with a platform / DevSecOps focus.',
      certifications: [
        'CISSP',
        'PMP',
        'CKA — Certified Kubernetes Administrator',
        'CKAD — Kubernetes Application Developer',
        'AWS Certified Security – Specialty',
      ],
    },
    partner: {
      name: 'Shaun Coombs',
      title: 'Disabled Veteran Partner',
      organization: env('NEXT_PUBLIC_PARTNER_ORG_NAME') ?? null,
      organizationUrl: env('NEXT_PUBLIC_PARTNER_ORG_URL') ?? null,
      summary:
        'Partnering with Shaun Coombs, a fellow disabled veteran, and his organization to expand delivery capacity for federal IT and veteran-mission work.',
    },
  },

  clearance: {
    facility: env('NEXT_PUBLIC_FACILITY_CLEARANCE') ?? null,
    personnel: 'DoD Secret (founder) — ready for federal engagements',
  },
} as const;

export function heldCerts(): CertStatus[] {
  return COMPANY.certifications.filter((c) => c.held);
}

export function displayId(value: string | null | undefined, label: string): string {
  if (value && value.trim()) return value.trim();
  return `Pending — add ${label} from SAM.gov`;
}

/** Short SAM status line for the credentials strip. */
export function samStatusLine(): string {
  return `${COMPANY.samStatus} · ${COMPANY.samPurpose} (exp. ${COMPANY.samExpires})`;
}
