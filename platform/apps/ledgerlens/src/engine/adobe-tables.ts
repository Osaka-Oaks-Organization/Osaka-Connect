/**
 * Adobe structuredData.json → row/col tables.
 * Complements lib/adobe-pdf.ts (does not replace it).
 * Port of engine/app/pipeline/ocr_adobe.py parse_structured
 */

const PATH_RE = /\/Table(?:\[(\d+)\])?\/TR(?:\[(\d+)\])?\/TD(?:\[(\d+)\])?/;

export type AdobeElement = {
  Path?: string;
  Text?: string;
  Page?: number;
  Bounds?: number[];
};

export function parseAdobeStructuredTables(
  data: { elements?: AdobeElement[] },
  originalPages: number[],
): Record<number, string[][]> {
  const cells = new Map<string, Map<string, string>>();

  for (const el of data.elements ?? []) {
    const path = el.Path ?? '';
    const m = PATH_RE.exec(path);
    if (!m) continue;
    const page = el.Page ?? 0;
    const t = m[1] ? Number(m[1]) : 1;
    const r = m[2] ? Number(m[2]) : 1;
    const c = m[3] ? Number(m[3]) : 1;
    const text = (el.Text ?? '').trim();
    if (!text) continue;
    const key = `${page}:${t}`;
    const grid = cells.get(key) ?? new Map<string, string>();
    const rc = `${r}:${c}`;
    const prev = grid.get(rc) ?? '';
    grid.set(rc, prev ? `${prev} ${text}` : text);
    cells.set(key, grid);
  }

  const out: Record<number, string[][]> = {};
  for (const [key, grid] of [...cells.entries()].sort()) {
    const page = Number(key.split(':')[0]);
    if (!grid.size) continue;
    const coords = [...grid.keys()].map((k) => k.split(':').map(Number));
    const rows = Math.max(...coords.map(([r]) => r));
    const cols = Math.max(...coords.map(([, c]) => c));
    const table: string[][] = [];
    for (let r = 1; r <= rows; r++) {
      const row: string[] = [];
      for (let c = 1; c <= cols; c++) row.push(grid.get(`${r}:${c}`) ?? '');
      table.push(row);
    }
    const original = originalPages[page] ?? page + 1;
    out[original] = [...(out[original] ?? []), ...table];
  }
  return out;
}

export function statementHeaderFields(data: { elements?: AdobeElement[] }): Record<string, string> {
  const wanted: Record<string, RegExp> = {
    credit_limit: /credit\s*(line|limit)/i,
    min_payment: /minimum\s*payment/i,
    past_due: /past\s*due/i,
    apr: /\bAPR\b|annual\s*percentage/i,
    closing_balance: /new\s*balance|statement\s*balance/i,
    due_date: /payment\s*due\s*date/i,
  };
  const els = (data.elements ?? []).filter((e) => (e.Text ?? '').trim());
  const found: Record<string, string> = {};

  for (let i = 0; i < els.length; i++) {
    const text = els[i].Text!.trim();
    for (const [field, pattern] of Object.entries(wanted)) {
      if (found[field] || !pattern.test(text)) continue;
      const parts = text.split(pattern);
      const tail = (parts[parts.length - 1] ?? '').replace(/^[\s:$]+/, '');
      found[field] =
        /\d/.test(tail) ? tail : (els[i + 1]?.Text ?? '').trim();
    }
  }
  return found;
}

/** First-page letterhead: top band and left column, or first text blocks if no Bounds. */
export function firstPageHeaderTexts(data: { elements?: AdobeElement[] }): string[] {
  const els = (data.elements ?? []).filter(
    (el) => (el.Page ?? 0) === 0 && (el.Text ?? '').trim(),
  );
  if (!els.length) return [];
  const rows = els.map((el) => {
    const bounds = el.Bounds;
    const left = Array.isArray(bounds) ? Number(bounds[0] ?? 0) : 0;
    const top = Array.isArray(bounds) ? Number(bounds[3] ?? bounds[1] ?? 0) : 0;
    return { text: (el.Text ?? '').trim(), left, top };
  });
  const hasBounds = rows.some((row) => row.top > 1 || row.left > 1);
  const maxTop = Math.max(...rows.map((row) => row.top), 0);
  const maxLeft = Math.max(...rows.map((row) => row.left), 1);
  const picked = hasBounds
    ? rows.filter(
        (row) => row.top >= maxTop * 0.72 || row.left <= maxLeft * 0.34,
      )
    : rows.slice(0, 20);
  if (hasBounds) picked.sort((a, b) => b.top - a.top || a.left - b.left);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const row of picked) {
    if (seen.has(row.text)) continue;
    seen.add(row.text);
    out.push(row.text);
    if (out.length >= 24) break;
  }
  return out;
}
