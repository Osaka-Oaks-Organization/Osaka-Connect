'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ActivityEvent, FinanceLine } from '@/domain/finance';
import { formatUsd } from '@/domain/finance';
import { uniqueTags } from '@/domain/labels';
import { rememberTags, rememberVendor } from '@/lib/label-cache';
import {
  createLedgerLine,
  deleteLedgerLine,
  fetchLedgerLines,
  mirrorLineToTransactions,
  patchLedgerLine,
  type LinePatch,
} from '@/lib/ledger-api';
import { suggestLedgerLabel } from '@/lib/money-format';

const LINES_KEY = 'ledgerlens.lines.v1';
const ACTIVITY_KEY = 'ledgerlens.activity.v1';

function uid(): string {
  return crypto.randomUUID();
}

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function looksLikeOcrDump(label: string): boolean {
  return label.length > 36 || /\$[\d,]+\.\d{2}.+\$/.test(label);
}

function rememberLineMarks(line: Pick<FinanceLine, 'tags' | 'vendor'>) {
  if (line.tags?.length) rememberTags(line.tags);
  if (line.vendor) rememberVendor(line.vendor);
}

function writeLines(lines: FinanceLine[]) {
  localStorage.setItem(LINES_KEY, JSON.stringify(lines));
}

export type LedgerStore = {
  lines: FinanceLine[];
  activity: ActivityEvent[];
  hydrated: boolean;
  syncState: 'local' | 'server';
  addLine: (partial: Omit<FinanceLine, 'id'>) => FinanceLine;
  updateLine: (id: string, patch: LinePatch) => void;
  removeLine: (id: string) => void;
  tidyOcrLabels: () => void;
  clearAll: () => void;
  clearActivity: () => void;
  log: (kind: string, summary: string) => void;
};

const LedgerContext = createContext<LedgerStore | null>(null);

export function LedgerProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<FinanceLine[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [syncState, setSyncState] = useState<'local' | 'server'>('local');

  useEffect(() => {
    const local = loadJson<FinanceLine[]>(LINES_KEY, []);
    setLines(local);
    setActivity(loadJson(ACTIVITY_KEY, []));
    setHydrated(true);
    for (const line of local) rememberLineMarks(line);

    void fetchLedgerLines().then((result) => {
      if (!result.ok) return;
      setSyncState('server');
      if (result.lines.length > 0) {
        setLines(result.lines);
        for (const line of result.lines) rememberLineMarks(line);
      }
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeLines(lines);
  }, [lines, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activity.slice(0, 200)));
  }, [activity, hydrated]);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key && event.key !== LINES_KEY) return;
      setLines(loadJson<FinanceLine[]>(LINES_KEY, []));
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const log = useCallback((kind: string, summary: string) => {
    setActivity((a) => [
      { id: uid(), at: new Date().toISOString(), kind, summary },
      ...a,
    ]);
  }, []);

  const addLine = useCallback(
    (partial: Omit<FinanceLine, 'id'>) => {
      const tags = uniqueTags(partial.tags ?? []);
      const vendor = partial.vendor?.trim() || undefined;
      const line: FinanceLine = { ...partial, id: uid(), tags, vendor };
      rememberLineMarks(line);
      setLines((prev) => [line, ...prev]);
      log('entry', `${partial.flow} ${partial.label} ${formatUsd(partial.amount)}`);
      void createLedgerLine(line).then((saved) => {
        if (!saved) return;
        setSyncState('server');
        setLines((prev) =>
          prev.map((item) =>
            item.id === line.id
              ? {
                  ...saved,
                  label: item.label,
                  category: item.category,
                  flow: item.flow,
                  amount: item.amount,
                  cadence: item.cadence,
                  tags: item.tags,
                  vendor: item.vendor,
                }
              : item,
          ),
        );
      });
      void mirrorLineToTransactions(line);
      return line;
    },
    [log],
  );

  const updateLine = useCallback(
    (id: string, patch: LinePatch) => {
      let snapshot: FinanceLine | undefined;
      setLines((prev) => {
        const next = prev.map((item) => {
          if (item.id !== id) return item;
          const merged: FinanceLine = {
            ...item,
            ...patch,
            tags: patch.tags !== undefined ? uniqueTags(patch.tags) : item.tags,
            vendor: patch.vendor !== undefined ? patch.vendor.trim() || undefined : item.vendor,
          };
          snapshot = merged;
          return merged;
        });
        return next;
      });
      if (snapshot) rememberLineMarks(snapshot);
      const summary = Object.entries(patch)
        .map(([key, value]) => `${key}=${String(value)}`)
        .join(', ');
      log('update', `Edited ${summary}`);
      void (async () => {
        const saved = await patchLedgerLine(id, {
          ...patch,
          tags: snapshot?.tags,
          vendor: snapshot?.vendor,
          cadence: snapshot?.cadence,
        });
        if (saved) {
          setSyncState('server');
          setLines((prev) =>
            prev.map((item) =>
              item.id === id || item.id === saved.id
                ? { ...item, ...saved, ...patch, tags: snapshot?.tags, vendor: snapshot?.vendor }
                : item,
            ),
          );
          return;
        }
        if (!snapshot) return;
        const created = await createLedgerLine({
          flow: snapshot.flow,
          label: snapshot.label,
          amount: snapshot.amount,
          category: snapshot.category,
          date: snapshot.date,
          cadence: snapshot.cadence,
          source: snapshot.source ?? 'manual',
          tags: snapshot.tags,
          vendor: snapshot.vendor,
        });
        if (!created) return;
        setSyncState('server');
        setLines((prev) =>
          prev.map((item) => (item.id === id ? { ...created, ...patch } : item)),
        );
      })();
    },
    [log],
  );

  const removeLine = useCallback(
    (id: string) => {
      setLines((prev) => prev.filter((item) => item.id !== id));
      log('delete', `Removed ${id.slice(0, 8)}`);
      void deleteLedgerLine(id);
    },
    [log],
  );

  const tidyOcrLabels = useCallback(() => {
    setLines((prev) =>
      prev.map((item) => {
        if (!looksLikeOcrDump(item.label)) return item;
        const next = suggestLedgerLabel(item.label, item.amount);
        if (!next || next === item.label) return item;
        void patchLedgerLine(item.id, {
          label: next,
          tags: item.tags,
          vendor: item.vendor,
          cadence: item.cadence,
        });
        return { ...item, label: next };
      }),
    );
    log('update', 'Cleaned OCR labels');
  }, [log]);

  const clearAll = useCallback(() => {
    setLines([]);
    log('clear', 'Cleared all lines');
  }, [log]);

  const clearActivity = useCallback(() => {
    setActivity([]);
  }, []);

  const value = useMemo<LedgerStore>(
    () => ({
      lines,
      activity,
      hydrated,
      syncState,
      addLine,
      updateLine,
      removeLine,
      tidyOcrLabels,
      clearAll,
      clearActivity,
      log,
    }),
    [
      lines,
      activity,
      hydrated,
      syncState,
      addLine,
      updateLine,
      removeLine,
      tidyOcrLabels,
      clearAll,
      clearActivity,
      log,
    ],
  );

  return <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>;
}

export function useLedgerStore(): LedgerStore {
  const ctx = useContext(LedgerContext);
  if (!ctx) {
    throw new Error('useLedgerStore must be used inside LedgerProvider');
  }
  return ctx;
}