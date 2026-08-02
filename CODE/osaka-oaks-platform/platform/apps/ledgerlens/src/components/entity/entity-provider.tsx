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
import {
  SEED_ENTITIES,
  type DomainCode,
  type LedgerEntity,
} from '@/domain/entity';

const STORAGE_KEY = 'ledgerlens.entity.v1';

type EntityContextValue = {
  entities: LedgerEntity[];
  entity: LedgerEntity;
  entityId: string;
  setEntityId: (id: string) => void;
  domain: DomainCode | null;
  setDomain: (d: DomainCode | null) => void;
  recordKey: string | null;
  setRecordKey: (k: string | null) => void;
  itemKey: string | null;
  setItemKey: (k: string | null) => void;
  resetDrill: () => void;
};

const EntityContext = createContext<EntityContextValue | null>(null);

export function EntityProvider({ children }: { children: ReactNode }) {
  const [entityId, setEntityIdState] = useState(SEED_ENTITIES[0].id);
  const [domain, setDomain] = useState<DomainCode | null>(null);
  const [recordKey, setRecordKey] = useState<string | null>(null);
  const [itemKey, setItemKey] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { entityId?: string };
        if (parsed.entityId && SEED_ENTITIES.some((e) => e.id === parsed.entityId)) {
          setEntityIdState(parsed.entityId);
        }
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  const setEntityId = useCallback((id: string) => {
    setEntityIdState(id);
    setDomain(null);
    setRecordKey(null);
    setItemKey(null);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ entityId: id }));
    } catch {
      /* ignore */
    }
  }, []);

  const resetDrill = useCallback(() => {
    setDomain(null);
    setRecordKey(null);
    setItemKey(null);
  }, []);

  const entity =
    SEED_ENTITIES.find((e) => e.id === entityId) ?? SEED_ENTITIES[0];

  const value = useMemo(
    () => ({
      entities: SEED_ENTITIES,
      entity,
      entityId: entity.id,
      setEntityId,
      domain,
      setDomain: (d: DomainCode | null) => {
        setDomain(d);
        setRecordKey(null);
        setItemKey(null);
      },
      recordKey,
      setRecordKey: (k: string | null) => {
        setRecordKey(k);
        setItemKey(null);
      },
      itemKey,
      setItemKey,
      resetDrill,
    }),
    [entity, setEntityId, domain, recordKey, itemKey, resetDrill],
  );

  if (!hydrated) {
    return (
      <EntityContext.Provider value={value}>{children}</EntityContext.Provider>
    );
  }

  return (
    <EntityContext.Provider value={value}>{children}</EntityContext.Provider>
  );
}

export function useEntity() {
  const ctx = useContext(EntityContext);
  if (!ctx) {
    throw new Error('useEntity must be used within EntityProvider');
  }
  return ctx;
}
