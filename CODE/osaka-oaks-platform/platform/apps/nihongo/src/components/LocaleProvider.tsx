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
import { t, type Locale, type MessageKey } from '@/lib/i18n';

type LocaleContextValue = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  toggle: () => void;
  tr: (key: MessageKey) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

const STORAGE_KEY = 'ncq-locale';

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'ja') {
      setLocaleState(saved);
      document.documentElement.lang = saved === 'ja' ? 'ja' : 'en';
    }
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    localStorage.setItem(STORAGE_KEY, l);
    document.documentElement.lang = l === 'ja' ? 'ja' : 'en';
  }, []);

  const toggle = useCallback(() => {
    setLocale(locale === 'en' ? 'ja' : 'en');
  }, [locale, setLocale]);

  const tr = useCallback((key: MessageKey) => t(locale, key), [locale]);

  const value = useMemo(
    () => ({ locale, setLocale, toggle, tr }),
    [locale, setLocale, toggle, tr],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale requires LocaleProvider');
  return ctx;
}
