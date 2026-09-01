import type { FinanceLine, MoneyFlow, PayCadence } from '@/domain/finance';
import { normalizeCadence } from '@/domain/finance';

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
  Pick<FinanceLine, 'flow' | 'label' | 'amount' | 'category' | 'date' | 'cadence'>
>;

function cadenceFromEntry(entry: ApiEntry): PayCadence {
  return normalizeCadence(entry.metadata?.cadence);
}

export function entryToLine(entry: ApiEntry): FinanceLine {
  const src = entry.source;
  const source: FinanceLine['source'] =
    src === 'ocr' || src === 'manual' || src === 'import'
      ? src
      : src === 'api'
        ? 'import'
        : 'manual';
  return {
    id: entry.id,
    flow: entry.flow,
    label: entry.label,
    amount: Number(entry.amount),
    category: entry.category,
    date: String(entry.date).slice(0, 10),
    cadence: cadenceFromEntry(entry),
    source,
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
        metadata: { cadence },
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
    const cadence = patch.cadence !== undefined ? normalizeCadence(patch.cadence) : undefined;
    const body =
      cadence !== undefined ? { ...patch, cadence, metadata: { cadence } } : patch;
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

export async function deleteLedgerLine(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/ledger/${id}`, { method: 'DELETE' });
    const data = await readJson(res);
    return Boolean(data?.ok);
  } catch {
    return false;
  }
}
