'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import type { DebtAccount } from '@/domain/debt';
import { isAuthenticatedStatus } from '@/lib/client-persist';

const KEY = 'ledgerlens.debts.v1';

export function useDebtStore() {
  const { status } = useSession();
  const canPersist = isAuthenticatedStatus(status);
  const [debts, setDebts] = useState<DebtAccount[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (status === 'loading') return;
    if (!canPersist) {
      localStorage.removeItem(KEY);
      setDebts([]);
      setHydrated(true);
      return;
    }
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setDebts(JSON.parse(raw) as DebtAccount[]);
      else setDebts([]);
    } catch {
      setDebts([]);
    }
    setHydrated(true);
  }, [status, canPersist]);

  useEffect(() => {
    if (!hydrated || !canPersist) return;
    localStorage.setItem(KEY, JSON.stringify(debts));
  }, [debts, hydrated, canPersist]);

  const upsertDebt = useCallback(
    (debt: DebtAccount) => {
      if (!canPersist) return;
      setDebts((prev) => {
        const i = prev.findIndex((d) => d.id === debt.id);
        if (i >= 0) {
          const next = [...prev];
          next[i] = debt;
          return next;
        }
        return [...prev, debt];
      });
    },
    [canPersist],
  );

  const removeDebt = useCallback(
    (id: string) => {
      if (!canPersist) return;
      setDebts((prev) => prev.filter((d) => d.id !== id));
    },
    [canPersist],
  );

  const clearDebts = useCallback(() => {
    if (!canPersist) return;
    setDebts([]);
  }, [canPersist]);

  return { debts, hydrated, canPersist, upsertDebt, removeDebt, clearDebts };
}
