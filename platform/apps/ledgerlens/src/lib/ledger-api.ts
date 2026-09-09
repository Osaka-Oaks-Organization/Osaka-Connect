import {
  normalizeCadence,
  type FinanceLine,
  type MoneyFlow,
  type PayCadence,
} from '../domain/finance';
import { uniqueTags } from '../domain/labels';

type ApiEntry = {
  id: string;
  flow: MoneyFlow;
  label: string;
  category: string;
  amount: string | number;
  date: string;
  source?: string;
  metadata?: Record<string, unknown> | null;
};

export type LineDraft = Omit<FinanceLine, 'id'>;
export type LinePatch = Partial<
  Pick<FinanceLine, 'flow' | 'label' | 'amount' | 'category' | 'date' | 'cadence' | 'tags' | 'vendor'>
>;

function cadenceFromEntry(entry: ApiEntry): PayCadence {
  return normalizeCadence(entry.metadata?.cadence);
}

function tagsFromMeta(meta: Record<string, unknown> | null | undefined): string[] {
  const raw = meta?.tags;
  if (!Array.isArray(raw)) return [];
  return uniqueTags(raw.filter((item): item is string => typeof item === 'string'));
}

function vendorFromMeta(meta: Record<string, unknown> | null | undefined): string | undefined {
  return typeof meta?.vendor === 'string' && meta.vendor.trim() ? meta.vendor.trim() : undefined;
}

function lineMetadata(line: Pick<FinanceLine, 'cadence' | 'tags' | 'vendor'>): Record<string, unknown> {
  return {
    cadence: normalizeCadence(line.cadence),
    tags: uniqueTags(line.tags ?? []),
    vendor: line.vendor?.trim() || undefined,
  };
}

export function entryToLine(entry: ApiEntry): FinanceLine {
  const src = entry.source;
  const source: FinanceLine['source'] =
    src === 'ocr' || src === 'manual' || src === 'import'
      ? src
      : src === 'api'
        ? 'import'
        : 'manual';
  const meta = entry.metadata ?? {};
  return {
    id: entry.id,
    flow: entry.flow,
    label: entry.label,
    amount: Number(entry.amount),
    category: entry.category,
    date: String(entry.date).slice(0, 10),
    cadence: cadenceFromEntry(entry),
    source,
    tags: tagsFromMeta(meta),
    vendor: vendorFromMeta(meta),
  };
}

async function readJson(res: Response): Promise<Record<string, unknown> | null> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function fetchLedgerLines(): Promise<
  { ok: true; lines: FinanceLine[] } | { ok: false; reason: 'auth' | 'error' }
> {
  try {
    const res = await fetch('/api/ledger', { cache: 'no-store' });
    if (res.status === 401) return { ok: false, reason: 'auth' };
    const data = await readJson(res);
    if (!data?.ok || !Array.isArray(data.entries)) {
      return { ok: false, reason: 'error' };
    }
    return { ok: true, lines: (data.entries as ApiEntry[]).map(entryToLine) };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export async function createLedgerLine(draft: LineDraft): Promise<FinanceLine | null> {
  try {
    const cadence = normalizeCadence(draft.cadence);
    const metadata = lineMetadata(draft);
    const res = await fetch('/api/ledger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        flow: draft.flow,
        label: draft.label,
        amount: draft.amount,
        category: draft.category,
        date: draft.date,
        source: draft.source ?? 'manual',
        cadence,
        metadata,
      }),
    });
    const data = await readJson(res);
    if (!data?.ok || !data.entry) return null;
    return entryToLine(data.entry as ApiEntry);
  } catch {
    return null;
  }
}

export async function patchLedgerLine(
  id: string,
  patch: LinePatch,
): Promise<FinanceLine | null> {
  try {
    const hasMeta =
      patch.cadence !== undefined || patch.tags !== undefined || patch.vendor !== undefined;
    const cadence = patch.cadence !== undefined ? normalizeCadence(patch.cadence) : undefined;
    const body = hasMeta
      ? {
          ...patch,
          cadence,
          metadata: lineMetadata({
            cadence: patch.cadence,
            tags: patch.tags,
            vendor: patch.vendor,
          }),
        }
      : patch;
    const res = await fetch(`/api/ledger/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await readJson(res);
    if (!data?.ok || !data.entry) return null;
    return entryToLine(data.entry as ApiEntry);
  } catch {
    return null;
  }
}

export async function mirrorLineToTransactions(line: FinanceLine): Promise<void> {
  try {
    const signed = line.flow === 'income' ? Math.abs(line.amount) : -Math.abs(line.amount);
    await fetch('/api/pf/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant_raw: line.vendor || line.label,
        amount: signed,
        posted_date: line.date,
        provider_txn_id: `ledger:${line.id}`,
      }),
    });
  } catch {
    // Dashboard/transactions stay on the workspace ledger if PF is offline.
  }
}

export async function deleteLedgerLine(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/ledger/${id}`, { method: 'DELETE' });
    const data = await readJson(res);
    return Boolean(data?.ok);
  } catch {
    return false;
  }
}
