/**
 * Extraction ladder as data. Escalation is driven by reconciliation, not page appearance.
 * Port of engine/app/pipeline/providers.py
 */

export type Locality = 'local' | 'cloud';

export type Capability = {
  name: string;
  rung: number;
  locality: Locality;
  tables: boolean;
  bboxes: boolean;
  confidence: boolean;
  license: string;
  costNote: string;
  freePageBudget: number | null;
};

export const REGISTRY: Record<string, Capability> = {
  pdfplumber: {
    name: 'pdfplumber',
    rung: 0,
    locality: 'local',
    tables: true,
    bboxes: true,
    confidence: false,
    license: 'MIT',
    costNote: 'free',
    freePageBudget: null,
  },
  unpdf: {
    name: 'unpdf',
    rung: 0,
    locality: 'local',
    tables: false,
    bboxes: false,
    confidence: false,
    license: 'Apache-2.0',
    costNote: 'free (LedgerLens local first pass)',
    freePageBudget: null,
  },
  ocrmypdf_tesseract: {
    name: 'ocrmypdf_tesseract',
    rung: 1,
    locality: 'local',
    tables: false,
    bboxes: true,
    confidence: true,
    license: 'MPL-2.0 (ocrmypdf) + Apache-2.0 (tesseract)',
    costNote: 'free',
    freePageBudget: null,
  },
  paddle_ppstructure: {
    name: 'paddle_ppstructure',
    rung: 2,
    locality: 'local',
    tables: true,
    bboxes: true,
    confidence: true,
    license: 'Apache-2.0',
    costNote: 'free (CPU ok)',
    freePageBudget: null,
  },
  docling: {
    name: 'docling',
    rung: 3,
    locality: 'local',
    tables: true,
    bboxes: true,
    confidence: false,
    license: 'MIT',
    costNote: 'free',
    freePageBudget: null,
  },
  adobe_extract: {
    name: 'adobe_extract',
    rung: 4,
    locality: 'cloud',
    tables: true,
    bboxes: true,
    confidence: false,
    license: 'commercial API',
    costNote: '500 txn/mo free; Extract = 1 txn per 5 pages',
    freePageBudget: 2500,
  },
  textract: {
    name: 'textract',
    rung: 5,
    locality: 'cloud',
    tables: true,
    bboxes: true,
    confidence: true,
    license: 'commercial API',
    costNote: '$ per page',
    freePageBudget: 0,
  },
};

export const EXCLUDED: Record<string, string> = {
  pymupdf:
    'AGPL-3.0. Network copyleft applies to hosted SaaS. Use pdfplumber + pypdf / unpdf.',
  surya:
    'GPL-3.0 + Rail-M model license; commercial use above $2M revenue requires a paid licence.',
  marker: 'Built on Surya; inherits the same licence constraint.',
  azure_f0:
    'Free tier silently returns only the first 2 pages of a multi-page document with no error.',
  grafana: 'AGPL-3.0. Fine as a separate internal ops tool. Do not embed in-product.',
  metabase: 'AGPL-3.0 OSS edition. Same as Grafana — ops only, never in-product.',
  sentry: 'FSL/BSL — not OSI-approved. Use OpenTelemetry (Apache-2.0) plus Postgres logs.',
  elasticsearch: 'SSPL. Same category as the Redis exclusion. OpenSearch (Apache-2.0) if needed.',
  highcharts: 'Proprietary. Free for non-commercial only. Use a hand-rolled SVG or Recharts (MIT).',
};

export type LadderName = 'airgapped' | 'hybrid_free' | 'hybrid_paid' | 'ledgerlens_hosted';

export const LADDERS: Record<LadderName, { rungs: string[]; allowCloud: boolean }> = {
  airgapped: {
    rungs: ['pdfplumber', 'ocrmypdf_tesseract', 'paddle_ppstructure', 'docling'],
    allowCloud: false,
  },
  hybrid_free: {
    rungs: [
      'pdfplumber',
      'ocrmypdf_tesseract',
      'paddle_ppstructure',
      'docling',
      'adobe_extract',
    ],
    allowCloud: true,
  },
  hybrid_paid: {
    rungs: [
      'pdfplumber',
      'ocrmypdf_tesseract',
      'paddle_ppstructure',
      'docling',
      'adobe_extract',
      'textract',
    ],
    allowCloud: true,
  },
  /** What the Next.js app actually runs today, plus engine sidecar rungs. */
  ledgerlens_hosted: {
    rungs: ['unpdf', 'adobe_extract'],
    allowCloud: true,
  },
};

export function enabledRungs(
  name: LadderName,
  allowCloud = true,
): Capability[] {
  const ladder = LADDERS[name];
  if (!ladder) throw new Error(`unknown ladder ${name}`);
  const out: Capability[] = [];
  for (const n of ladder.rungs) {
    const cap = REGISTRY[n];
    if (!cap) {
      const why = EXCLUDED[n] ? ` — excluded: ${EXCLUDED[n]}` : '';
      throw new Error(`unknown provider '${n}'${why}`);
    }
    if (cap.locality === 'cloud' && (!allowCloud || !ladder.allowCloud)) continue;
    out.push(cap);
  }
  return out.sort((a, b) => a.rung - b.rung);
}

export function adobeTransactionsFor(pageCount: number): number {
  return Math.max(1, Math.ceil(pageCount / 5));
}
