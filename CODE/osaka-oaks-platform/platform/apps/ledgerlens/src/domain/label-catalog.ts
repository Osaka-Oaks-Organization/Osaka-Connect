/**
 * Colored label catalog with system links and autofill aliases.
 * Labels route across Documents → Hub → Transactions → Tax, and can
 * point at a canonical merchant/place id once verified.
 */

import { colorForTag, slugifyTag, tagHref } from './tags';

export type LabelKind =
  | 'routing'
  | 'merchant'
  | 'place'
  | 'tax'
  | 'evidence'
  | 'custom';

export type SystemLink = {
  /** In-app route or absolute URL */
  href: string;
  /** Human label for the link chip */
  label: string;
  /** Canonical id, e.g. overture:place:…, nta:corp:…, entity:IND-0001 */
  canonicalId?: string;
  /** Where the link comes from */
  source: 'app' | 'overture' | 'nta' | 'census' | 'user' | 'entity';
};

export type LabelDefinition = {
  id: string;
  slug: string;
  displayName: string;
  kind: LabelKind;
  /** Autofill aliases (case-insensitive substring / fuzzy) */
  aliases: string[];
  color: { bg: string; fg: string };
  systemLink: SystemLink;
  /** Suggested when parsing these document/evidence types */
  suggestFor?: string[];
};

const routing = (
  slug: string,
  displayName: string,
  href: string,
  aliases: string[] = [],
  suggestFor?: string[],
): LabelDefinition => ({
  id: `label:${slug}`,
  slug,
  displayName,
  kind: 'routing',
  aliases: [displayName, slug, ...aliases],
  color: colorForTag(slug),
  systemLink: {
    href,
    label: displayName,
    canonicalId: `tag:${slug}`,
    source: 'app',
  },
  suggestFor,
});

/** Seed catalog — extend with user-confirmed merchant/place labels. */
export const LABEL_CATALOG: LabelDefinition[] = [
  routing('income', 'Income', tagHref('income'), ['salary', 'deposit', 'wages']),
  routing('expense', 'Expense', tagHref('expense'), ['spend', 'purchase']),
  routing('debt', 'Debt', '/workspace/debt', ['loan', 'credit card']),
  routing('document', 'Document', '/workspace/documents', ['pdf', 'statement']),
  routing('tax', 'Tax', '/workspace/tax', ['w2', '1099', 'irs'], ['w2', '1099', 'tax_return']),
  routing('credit', 'Credit', '/workspace/credit', ['fico', 'bureau'], ['credit_report']),
  routing('plaid', 'Banks', '/workspace/plaid', ['bank', 'ach']),
  routing('entity', 'Hub', '/workspace/hub', ['entity', 'joint', 'business']),
  routing('workspace', 'Workspace', '/workspace', []),
  routing('transactions', 'Transactions', '/transactions', ['txn', 'ledger']),
  routing('forecast', 'Forecast', '/forecast', ['projection']),
  routing('calendar', 'Calendar', '/calendar', ['due date']),
  {
    id: 'label:w2',
    slug: 'w2',
    displayName: 'W-2',
    kind: 'tax',
    aliases: ['w2', 'wage and tax statement', 'form w-2'],
    color: { bg: '#e0f2fe', fg: '#075985' },
    systemLink: {
      href: '/workspace/tax?form=W-2',
      label: 'Tax · W-2',
      canonicalId: 'mef:W2',
      source: 'app',
    },
    suggestFor: ['w2', 'tax_return'],
  },
  {
    id: 'label:1099-nec',
    slug: '1099-nec',
    displayName: '1099-NEC',
    kind: 'tax',
    aliases: ['1099', '1099-nec', 'nonemployee compensation'],
    color: { bg: '#fef3c7', fg: '#92400e' },
    systemLink: {
      href: '/workspace/tax?form=1099-NEC',
      label: 'Tax · 1099-NEC',
      canonicalId: 'mef:1099NEC',
      source: 'app',
    },
    suggestFor: ['1099', 'tax_return'],
  },
  {
    id: 'label:receipt',
    slug: 'receipt',
    displayName: 'Receipt',
    kind: 'evidence',
    aliases: ['receipt', 'invoice', 'payment confirmation'],
    color: { bg: '#ffedd5', fg: '#9a3412' },
    systemLink: {
      href: '/workspace/documents?type=receipt',
      label: 'Evidence · Receipt',
      canonicalId: 'evidence:receipt',
      source: 'app',
    },
    suggestFor: ['receipt', 'invoice'],
  },
  {
    id: 'label:merchant-verified',
    slug: 'merchant-verified',
    displayName: 'Merchant verified',
    kind: 'merchant',
    aliases: ['verified merchant', 'place confirmed'],
    color: { bg: '#d1fae5', fg: '#065f46' },
    systemLink: {
      href: '/workspace/documents?label=merchant-verified',
      label: 'Verified place',
      canonicalId: 'status:merchant-verified',
      source: 'user',
    },
  },
  {
    id: 'label:online',
    slug: 'online',
    displayName: 'Online / CNP',
    kind: 'place',
    aliases: ['online', 'card not present', 'cnp', 'website'],
    color: { bg: '#ede9fe', fg: '#5b21b6' },
    systemLink: {
      href: tagHref('online'),
      label: 'Online',
      canonicalId: 'place:online',
      source: 'app',
    },
  },
];

const bySlug = new Map(LABEL_CATALOG.map((l) => [l.slug, l]));

export function getLabel(slugOrId: string): LabelDefinition | undefined {
  const slug = slugifyTag(slugOrId.replace(/^label:/, ''));
  return bySlug.get(slug);
}

export function labelColor(slug: string): { bg: string; fg: string } {
  return getLabel(slug)?.color ?? colorForTag(slug);
}

/** Autofill: catalog + custom history, ranked by prefix/substring. */
export function suggestLabels(
  query: string,
  opts?: {
    selected?: string[];
    extra?: LabelDefinition[];
    limit?: number;
    documentType?: string | null;
  },
): LabelDefinition[] {
  const q = query.trim().toLowerCase().replace(/^#/, '');
  const selected = new Set((opts?.selected ?? []).map(slugifyTag));
  const pool = [...LABEL_CATALOG, ...(opts?.extra ?? [])];
  const scored = pool
    .filter((l) => !selected.has(l.slug))
    .map((l) => {
      let score = 0;
      if (!q) {
        score = opts?.documentType && l.suggestFor?.includes(opts.documentType) ? 10 : 1;
      } else {
        if (l.slug.startsWith(q) || l.displayName.toLowerCase().startsWith(q)) score += 50;
        if (l.slug.includes(q) || l.displayName.toLowerCase().includes(q)) score += 30;
        for (const a of l.aliases) {
          if (a.toLowerCase().startsWith(q)) score += 40;
          else if (a.toLowerCase().includes(q)) score += 20;
        }
      }
      return { l, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.l.displayName.localeCompare(b.l.displayName));

  return scored.slice(0, opts?.limit ?? 12).map((x) => x.l);
}

export function resolveLabelSlugs(raw: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const r of raw) {
    const slug = slugifyTag(r);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
  }
  return out;
}

/** Build a merchant/place label after user confirms a location candidate. */
export function merchantPlaceLabel(input: {
  name: string;
  placeId?: string;
  city?: string | null;
  region?: string | null;
  href?: string;
}): LabelDefinition {
  const slug = slugifyTag(input.name);
  const loc = [input.city, input.region].filter(Boolean).join(', ');
  return {
    id: `label:merchant:${slug}`,
    slug,
    displayName: input.name,
    kind: 'merchant',
    aliases: [input.name, loc].filter(Boolean) as string[],
    color: colorForTag(slug),
    systemLink: {
      href: input.href ?? tagHref(slug),
      label: loc ? `${input.name} · ${loc}` : input.name,
      canonicalId: input.placeId ?? `merchant:${slug}`,
      source: input.placeId?.startsWith('overture:') ? 'overture' : 'user',
    },
  };
}
