'use client';

import { useCallback, useEffect, useState } from 'react';
import type { DebtAccount } from '@/domain/debt';

const KEY = 'ledgerlens.debts.v1';

export function useDebtStore() {
  const [debts, setDebts] = useState<DebtAccount[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setDebts(JSON.parse(raw) as DebtAccount[]);
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(KEY, JSON.stringify(debts));
  }, [debts, hydrated]);

  const upsertDebt = useCallback((debt: DebtAccount) => {
    setDebts((prev) => {
      const i = prev.findIndex((d) => d.id === debt.id);
      if (i >= 0) {
        const next = [...prev];
        next[i] = debt;
        return next;
      }
      return [...prev, debt];
    });
  }, []);

  const removeDebt = useCallback((id: string) => {
    setDebts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const clearDebts = useCallback(() => setDebts([]), []);

  return { debts, hydrated, upsertDebt, removeDebt, clearDebts };
}
