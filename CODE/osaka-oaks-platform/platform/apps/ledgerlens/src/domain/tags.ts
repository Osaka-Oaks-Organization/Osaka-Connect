/**
 * Colored hashtag routing for LedgerLens.
 * Tags are the cross-page link: Documents → Workspace → Transactions → Dashboard → Forecast.
 */

import type { FinanceLine, MoneyFlow } from './finance';

/** Stable palette — avoids purple/glow defaults; distinct per semantic role. */
const PALETTE = [
  { bg: '#d1fae5', fg: '#065f46' }, // emerald
  { bg: '#ffe4e6', fg: '#9f1239' }, // rose
  { bg: '#fef3c7', fg: '#92400e' }, // amber
  { bg: '#e0f2fe', fg: '#075985' }, // sky
  { bg: '#ffedd5', fg: '#9a3412' }, // orange
  { bg: '#ccfbf1', fg: '#115e59' }, // teal
  { bg: '#fce7f3', fg: '#9d174d' }, // pink
  { bg: '#ecfccb', fg: '#3f6212' }, // lime
] as const;

const SEMANTIC: Record<string, { bg: string; fg: string }> = {
  income: { bg: '#d1fae5', fg: '#065f46' },
  expense: { bg: '#ffe4e6', fg: '#9f1239' },
  debt: { bg: '#fef3c7', fg: '#92400e' },
  document: { bg: '#e0e7ff', fg: '#3730a3' },
  ocr: { bg: '#ede9fe', fg: '#5b21b6' },
  manual: { bg: '#e0f2fe', fg: '#075985' },
  import: { bg: '#cffafe', fg: '#155e75' },
  credit_card: { bg: '#ffedd5', fg: '#9a3412' },
  share_statement: { bg: '#ccfbf1', fg: '#115e59' },
  loan_statement: { bg: '#fce7f3', fg: '#9d174d' },
  workspace: { bg: '#ecfccb', fg: '#3f6212' },
  transactions: { bg: '#e0f2fe', fg: '#075985' },
  dashboard: { bg: '#fef3c7', fg: '#92400e' },
  forecast: { bg: '#d1fae5', fg: '#065f46' },
};

/** Normalize to a URL-safe hashtag slug without the leading #. */
export function slugifyTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '') // drop .pdf
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function formatHashtag(slug: string): string {
  const s = slugifyTag(slug);
  return s ? `#${s}` : '';
}

export function colorForTag(tag: string): { bg: string; fg: string } {
  const slug = slugifyTag(tag);
  if (SEMANTIC[slug]) return SEMANTIC[slug];
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

/** Build canonical routing tags for a new ledger line. */
export function buildRouteTags(input: {
  flow: MoneyFlow;
  category?: string;
  source?: string;
  sourceDoc?: string;
  tags?: string[];
  docKind?: string;
}): string[] {
  const out = new Set<string>();
  out.add(slugifyTag(input.flow));
  if (input.category) out.add(slugifyTag(input.category));
  if (input.source) out.add(slugifyTag(input.source));
  if (input.sourceDoc) {
    out.add('document');
    out.add(slugifyTag(input.sourceDoc));
  }
  if (input.docKind) out.add(slugifyTag(input.docKind));
  for (const t of input.tags ?? []) {
    const s = slugifyTag(t);
    if (s) out.add(s);
  }
  return [...out].filter(Boolean);
}

/** All unique tags across lines, sorted by frequency then name. */
export function collectTags(lines: FinanceLine[]): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const line of lines) {
    for (const t of lineTags(line)) {
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function lineTags(line: FinanceLine): string[] {
  return buildRouteTags({
    flow: line.flow,
    category: line.category,
    source: line.source,
    sourceDoc: line.sourceDoc,
    tags: line.tags,
  });
}

export function filterLinesByTag(lines: FinanceLine[], tag: string | null | undefined): FinanceLine[] {
  if (!tag) return lines;
  const slug = slugifyTag(tag);
  if (!slug) return lines;
  return lines.filter((line) => lineTags(line).includes(slug));
}

/** Paths that should stay in sync when a tagged line is added. */
export const ROUTED_SURFACES = [
  { href: '/workspace', label: 'Workspace', tag: 'workspace' },
  { href: '/workspace/hub', label: 'Hub', tag: 'entity' },
  { href: '/dashboard', label: 'Dashboard', tag: 'dashboard' },
  { href: '/calendar', label: 'Calendar', tag: 'calendar' },
  { href: '/transactions', label: 'Transactions', tag: 'transactions' },
  { href: '/forecast', label: 'Forecast', tag: 'forecast' },
  { href: '/workspace/documents', label: 'Documents', tag: 'document' },
  { href: '/workspace/credit', label: 'Credit', tag: 'credit' },
  { href: '/workspace/tax', label: 'Tax', tag: 'tax' },
  { href: '/workspace/debt', label: 'Debt', tag: 'debt' },
  { href: '/workspace/plaid', label: 'Banks', tag: 'plaid' },
] as const;

export function tagHref(tag: string, base = '/transactions'): string {
  return `${base}?tag=${encodeURIComponent(slugifyTag(tag))}`;
}
