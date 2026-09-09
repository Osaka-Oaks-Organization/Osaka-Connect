/** Hashtags and vendor labels that ride on ledger lines. */

const TAG_RE = /#([a-zA-Z][\w-]{0,31})/g;

export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32);
}

export function formatHashtag(tag: string): string {
  const clean = normalizeTag(tag);
  return clean ? `#${clean}` : '';
}

export function uniqueTags(tags: Iterable<string>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const tag = normalizeTag(raw);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    out.push(tag);
  }
  return out;
}

export function mergeTags(...lists: Array<Iterable<string> | undefined>): string[] {
  return uniqueTags(lists.flatMap((list) => (list ? [...list] : [])));
}

export function parseHashtags(text: string): { label: string; tags: string[] } {
  const source = text ?? '';
  const tags = uniqueTags([...source.matchAll(TAG_RE)].map((match) => match[1]));
  const label = source.replace(TAG_RE, ' ').replace(/\s+/g, ' ').trim() || source.trim();
  return { label, tags };
}

export function vendorTag(vendor: string | null | undefined): string | null {
  if (!vendor) return null;
  const tag = normalizeTag(vendor.replace(/['’]/g, '').replace(/\s+/g, '-'));
  return tag.length >= 2 ? tag : null;
}

export function composeLineMarks(input: {
  label: string;
  vendor?: string | null;
  extraTags?: string[];
}): { label: string; vendor?: string; tags: string[] } {
  const parsed = parseHashtags(input.label);
  const vendor = input.vendor?.trim() || undefined;
  const auto = vendorTag(vendor);
  const tags = mergeTags(parsed.tags, input.extraTags, auto ? [auto] : []);
  return {
    label: parsed.label || input.label.trim(),
    vendor,
    tags,
  };
}

export function lineMatchesQuery(
  line: {
    label: string;
    category: string;
    vendor?: string | null;
    tags?: string[];
  },
  query: string,
): boolean {
  const q = query.trim().toLowerCase().replace(/^#/, '');
  if (!q) return true;
  if (line.label.toLowerCase().includes(q)) return true;
  if (line.category.toLowerCase().includes(q)) return true;
  if (line.vendor?.toLowerCase().includes(q)) return true;
  return (line.tags ?? []).some((tag) => tag.includes(q));
}
