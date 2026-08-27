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
