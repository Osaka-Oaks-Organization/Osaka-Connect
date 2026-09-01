import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { LedgerActivity, LedgerEntry } from '@/lib/db';

type StoreShape = {
  entries: LedgerEntry[];
  activity: LedgerActivity[];
};

const FILE = path.join('/tmp', 'ledgerlens-ledger.json');

async function load(): Promise<Record<string, StoreShape>> {
  try {
    const raw = await readFile(FILE, 'utf8');
    return JSON.parse(raw) as Record<string, StoreShape>;
  } catch {
    return {};
  }
}

async function save(all: Record<string, StoreShape>): Promise<void> {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(all), 'utf8');
}

function bucket(all: Record<string, StoreShape>, personId: string): StoreShape {
  if (!all[personId]) all[personId] = { entries: [], activity: [] };
  return all[personId];
}

function nowIso(): string {
  return new Date().toISOString();
}

export async function fileListEntries(personId: string): Promise<LedgerEntry[]> {
  const all = await load();
  return bucket(all, personId).entries;
}

export async function fileCreateEntry(
  personId: string,
  input: Omit<LedgerEntry, 'id' | 'person_id' | 'created_at' | 'updated_at'>,
): Promise<LedgerEntry> {
  const all = await load();
  const store = bucket(all, personId);
  const ts = nowIso();
  const entry: LedgerEntry = {
    id: crypto.randomUUID(),
    person_id: personId,
    flow: input.flow,
    label: input.label,
    category: input.category,
    amount: String(input.amount),
    date: input.date,
    source: input.source,
    metadata: input.metadata ?? {},
    created_at: ts,
    updated_at: ts,
  };
  store.entries.unshift(entry);
  await save(all);
  return entry;
}

export async function fileUpdateEntry(
  personId: string,
  entryId: string,
  updates: Partial<Omit<LedgerEntry, 'id' | 'person_id' | 'created_at' | 'updated_at'>>,
): Promise<LedgerEntry | null> {
  const all = await load();
  const store = bucket(all, personId);
  const idx = store.entries.findIndex((e) => e.id === entryId);
  if (idx < 0) return null;
  const current = store.entries[idx];
  const next: LedgerEntry = {
    ...current,
    ...updates,
    metadata: updates.metadata
      ? { ...current.metadata, ...updates.metadata }
      : current.metadata,
    updated_at: nowIso(),
  };
  store.entries[idx] = next;
  await save(all);
  return next;
}

export async function fileDeleteEntry(personId: string, entryId: string): Promise<boolean> {
  const all = await load();
  const store = bucket(all, personId);
  const before = store.entries.length;
  store.entries = store.entries.filter((e) => e.id !== entryId);
  if (store.entries.length === before) return false;
  await save(all);
  return true;
}

export async function fileListActivity(personId: string, limit = 200): Promise<LedgerActivity[]> {
  const all = await load();
  return bucket(all, personId).activity.slice(0, limit);
}

export async function fileLogActivity(
  personId: string,
  kind: string,
  summary: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  const all = await load();
  const store = bucket(all, personId);
  store.activity.unshift({
    id: crypto.randomUUID(),
    person_id: personId,
    kind,
    summary,
    metadata,
    created_at: nowIso(),
  });
  store.activity = store.activity.slice(0, 200);
  await save(all);
}
